-- Triggers make premium write-gating effective even if the remote project has
-- older permissive RLS policies that are not represented in this repository.
create or replace function public.enforce_premium_write()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if auth.role() = 'service_role'
     or public.is_admin() then
    return new;
  end if;
  if auth.uid() is null or not public.has_active_entitlement('premium', auth.uid()) then
    raise exception 'active premium entitlement required'
      using errcode = '42501';
  end if;
  return new;
end;
$$;

revoke all on function public.enforce_premium_write() from public;

do $$
declare
  item record;
begin
  for item in
    select * from (values
      ('public.watches', 'premium_write_watches', 'INSERT OR UPDATE'),
      ('public.wishlist_items', 'premium_write_wishlist_items', 'INSERT OR UPDATE'),
      ('public.messages', 'premium_write_messages', 'INSERT OR UPDATE'),
      ('public.profiles', 'premium_write_profiles', 'UPDATE'),
      ('public.friend_requests', 'premium_write_friend_requests', 'INSERT OR UPDATE'),
      ('public.friendships', 'premium_write_friendships', 'INSERT OR UPDATE'),
      ('public.event_registrations', 'premium_write_event_registrations', 'INSERT OR UPDATE')
    ) as x(table_name, trigger_name, operations)
  loop
    if to_regclass(item.table_name) is not null then
      execute format('alter table %s enable row level security', item.table_name);
      execute format('drop trigger if exists %I on %s', item.trigger_name, item.table_name);
      execute format(
        'create trigger %I before %s on %s for each row execute function public.enforce_premium_write()',
        item.trigger_name, item.operations, item.table_name
      );
    end if;
  end loop;
end $$;

create or replace function public.enforce_feed_write()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if auth.role() = 'service_role'
     or public.is_admin() then
    return new;
  end if;
  if auth.uid() is null or not public.has_active_entitlement('premium', auth.uid()) then
    raise exception 'active premium entitlement required'
      using errcode = '42501';
  end if;
  if tg_table_name = 'posts' and (
    new.author_id is distinct from auth.uid()
    or new.kind is distinct from 'user'
    or coalesce(new.is_automated, false)
  ) then
    raise exception 'users may only write their own social posts'
      using errcode = '42501';
  elsif tg_table_name = 'post_likes' and new.user_id is distinct from auth.uid() then
    raise exception 'invalid like owner' using errcode = '42501';
  elsif tg_table_name = 'post_comments' and new.author_id is distinct from auth.uid() then
    raise exception 'invalid comment author' using errcode = '42501';
  end if;
  return new;
end;
$$;

revoke all on function public.enforce_feed_write() from public;

drop trigger if exists premium_write_posts on public.posts;
create trigger premium_write_posts before insert or update on public.posts
  for each row execute function public.enforce_feed_write();
drop trigger if exists premium_write_post_likes on public.post_likes;
create trigger premium_write_post_likes before insert or update on public.post_likes
  for each row execute function public.enforce_feed_write();
drop trigger if exists premium_write_post_comments on public.post_comments;
create trigger premium_write_post_comments before insert or update on public.post_comments
  for each row execute function public.enforce_feed_write();

create or replace function public.publish_editorial_post(
  p_external_run_id text,
  p_author_id uuid,
  p_payload jsonb
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_run public.editorial_runs%rowtype;
  v_post_id uuid;
  v_hash text;
  v_source_url text;
  v_media jsonb;
  v_confidence numeric;
begin
  if auth.role() is distinct from 'service_role' then
    raise exception 'service_role required' using errcode = '42501';
  end if;
  if p_external_run_id is null or length(p_external_run_id) not between 8 and 200 then
    raise exception 'invalid external_run_id';
  end if;
  if not exists (select 1 from auth.users where id = p_author_id) then
    raise exception 'configured editorial author does not exist';
  end if;

  perform pg_advisory_xact_lock(hashtextextended('editorial:' || p_external_run_id, 0));
  select * into v_run from public.editorial_runs
    where external_run_id = p_external_run_id
    order by created_at desc limit 1 for update;
  if found then
    return jsonb_build_object(
      'duplicate', true, 'run_id', v_run.id, 'post_id', v_run.post_id,
      'status', v_run.status
    );
  end if;

  insert into public.editorial_runs (external_run_id, status, trigger_name, input)
  values (
    p_external_run_id, 'validating',
    nullif(p_payload ->> 'trigger_name', ''), p_payload
  ) returning * into v_run;

  if p_payload ->> 'decision' is distinct from 'publish' then
    update public.editorial_runs set
      status = 'rejected',
      rejection_reason = left(coalesce(p_payload ->> 'rejection_reason', 'decision is not publish'), 2000),
      output = p_payload,
      completed_at = now()
    where id = v_run.id;
    return jsonb_build_object('published', false, 'status', 'rejected', 'run_id', v_run.id);
  end if;

  v_confidence := coalesce(nullif(p_payload ->> 'confidence_score', '')::numeric, 0);
  if length(trim(coalesce(p_payload ->> 'title', ''))) not between 8 and 180
     or length(trim(coalesce(p_payload ->> 'body_markdown', ''))) not between 200 and 30000
     or v_confidence < 0.75
     or jsonb_typeof(p_payload -> 'source_citations') is distinct from 'array'
     or jsonb_array_length(p_payload -> 'source_citations') = 0 then
    update public.editorial_runs set
      status = 'rejected',
      rejection_reason = 'title, body, confidence or citations failed validation',
      output = p_payload, completed_at = now()
    where id = v_run.id;
    return jsonb_build_object('published', false, 'status', 'rejected', 'run_id', v_run.id);
  end if;

  if jsonb_typeof(p_payload -> 'legal_checks') is distinct from 'array'
     or jsonb_array_length(p_payload -> 'legal_checks') = 0
     or jsonb_typeof(p_payload -> 'factual_checks') is distinct from 'array'
     or jsonb_array_length(p_payload -> 'factual_checks') = 0
     or exists (
    select 1 from jsonb_array_elements(p_payload -> 'legal_checks') c
    where c ->> 'passed' is distinct from 'true'
  ) or exists (
    select 1 from jsonb_array_elements(p_payload -> 'factual_checks') c
    where c ->> 'passed' is distinct from 'true'
  ) then
    update public.editorial_runs set
      status = 'rejected',
      rejection_reason = 'legal or factual checks failed validation',
      output = p_payload, completed_at = now()
    where id = v_run.id;
    return jsonb_build_object('published', false, 'status', 'rejected', 'run_id', v_run.id);
  end if;

  v_media := p_payload -> 'hero_image';
  if jsonb_typeof(v_media) = 'object' and (
    v_media ->> 'license_status' is distinct from 'approved'
    or coalesce(v_media ->> 'license_source_url', '') = ''
    or coalesce(v_media ->> 'storage_path', v_media ->> 'public_url', '') = ''
  ) then
    update public.editorial_runs set
      status = 'rejected',
      rejection_reason = 'hero image license or location failed validation',
      output = p_payload, completed_at = now()
    where id = v_run.id;
    return jsonb_build_object('published', false, 'status', 'rejected', 'run_id', v_run.id);
  end if;

  v_source_url := nullif(p_payload ->> 'canonical_url', '');
  v_hash := encode(extensions.digest(
    lower(trim(p_payload ->> 'title')) || E'\n' ||
    lower(trim(p_payload ->> 'body_markdown')), 'sha256'
  ), 'hex');

  select id into v_post_id from public.posts
  where content_hash = v_hash
    or (v_source_url is not null and source_url = v_source_url)
  order by created_at desc limit 1;
  if found then
    update public.editorial_runs set
      status = 'duplicate', post_id = v_post_id, output = p_payload,
      completed_at = now()
    where id = v_run.id;
    return jsonb_build_object(
      'published', false, 'duplicate', true,
      'run_id', v_run.id, 'post_id', v_post_id
    );
  end if;

  insert into public.posts (
    author_id, kind, status, title, excerpt, body, body_markdown,
    category, tags, source_citations, source_url, content_hash,
    is_automated, published_at
  ) values (
    p_author_id, 'editorial', 'published', trim(p_payload ->> 'title'),
    nullif(trim(p_payload ->> 'excerpt'), ''),
    p_payload ->> 'body_markdown', p_payload ->> 'body_markdown',
    nullif(trim(p_payload ->> 'category'), ''),
    coalesce(array(select jsonb_array_elements_text(p_payload -> 'tags')), '{}'),
    p_payload -> 'source_citations', v_source_url, v_hash, true, now()
  ) returning id into v_post_id;

  if jsonb_typeof(v_media) = 'object' then
    insert into public.post_media (
      post_id, storage_path, public_url, media_type, alt_text, sort_order,
      license_status, license_source_url, license_details
    ) values (
      v_post_id, nullif(v_media ->> 'storage_path', ''),
      nullif(v_media ->> 'public_url', ''), 'image',
      nullif(v_media ->> 'alt_text', ''), 0, 'approved',
      v_media ->> 'license_source_url',
      coalesce(v_media -> 'license_details', '{}'::jsonb)
    );
  end if;

  update public.editorial_runs set
    status = 'published', post_id = v_post_id, output = p_payload,
    completed_at = now()
  where id = v_run.id;
  return jsonb_build_object(
    'published', true, 'run_id', v_run.id, 'post_id', v_post_id
  );
end;
$$;

revoke all on function public.publish_editorial_post(text, uuid, jsonb)
  from public, anon, authenticated;
grant execute on function public.publish_editorial_post(text, uuid, jsonb)
  to service_role;
