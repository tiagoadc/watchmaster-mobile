create table if not exists public.posts (
  id uuid primary key default extensions.gen_random_uuid(),
  author_id uuid references auth.users(id) on delete set null,
  kind text not null default 'user',
  status text not null default 'published',
  title text,
  excerpt text,
  body text,
  body_markdown text,
  category text,
  tags text[] not null default '{}',
  source_citations jsonb not null default '[]'::jsonb,
  source_url text,
  content_hash text,
  is_automated boolean not null default false,
  watch_id uuid,
  published_at timestamptz,
  edited_at timestamptz,
  deleted_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.posts add column if not exists author_id uuid;
alter table public.posts add column if not exists id uuid default extensions.gen_random_uuid();
alter table public.posts add column if not exists kind text default 'user';
alter table public.posts add column if not exists status text default 'published';
alter table public.posts add column if not exists title text;
alter table public.posts add column if not exists excerpt text;
alter table public.posts add column if not exists body text;
alter table public.posts add column if not exists body_markdown text;
alter table public.posts add column if not exists category text;
alter table public.posts add column if not exists tags text[] default '{}';
alter table public.posts add column if not exists source_citations jsonb default '[]'::jsonb;
alter table public.posts add column if not exists source_url text;
alter table public.posts add column if not exists content_hash text;
alter table public.posts add column if not exists is_automated boolean default false;
alter table public.posts add column if not exists watch_id uuid;
alter table public.posts add column if not exists published_at timestamptz;
alter table public.posts add column if not exists edited_at timestamptz;
alter table public.posts add column if not exists deleted_at timestamptz;
alter table public.posts add column if not exists created_at timestamptz default now();
alter table public.posts add column if not exists updated_at timestamptz default now();

create index if not exists posts_feed_idx
  on public.posts (published_at desc, id desc)
  where status = 'published' and deleted_at is null;
create index if not exists posts_author_idx on public.posts (author_id, created_at desc);
create index if not exists posts_content_hash_idx on public.posts (content_hash)
  where content_hash is not null;
create index if not exists posts_source_url_idx on public.posts (source_url)
  where source_url is not null;

create table if not exists public.post_media (
  id uuid primary key default extensions.gen_random_uuid(),
  post_id uuid not null references public.posts(id) on delete cascade,
  storage_path text,
  public_url text,
  media_type text not null default 'image',
  alt_text text,
  sort_order integer not null default 0,
  license_status text not null default 'user_owned',
  license_source_url text,
  license_details jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

alter table public.post_media add column if not exists post_id uuid;
alter table public.post_media add column if not exists id uuid default extensions.gen_random_uuid();
alter table public.post_media add column if not exists storage_path text;
alter table public.post_media add column if not exists public_url text;
alter table public.post_media add column if not exists media_type text default 'image';
alter table public.post_media add column if not exists alt_text text;
alter table public.post_media add column if not exists sort_order integer default 0;
alter table public.post_media add column if not exists license_status text default 'user_owned';
alter table public.post_media add column if not exists license_source_url text;
alter table public.post_media add column if not exists license_details jsonb default '{}'::jsonb;
alter table public.post_media add column if not exists created_at timestamptz default now();
create index if not exists post_media_post_idx on public.post_media (post_id, sort_order);

create table if not exists public.post_likes (
  post_id uuid not null references public.posts(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (post_id, user_id)
);

alter table public.post_likes add column if not exists post_id uuid;
alter table public.post_likes add column if not exists user_id uuid;
alter table public.post_likes add column if not exists created_at timestamptz default now();
create index if not exists post_likes_user_idx on public.post_likes (user_id, created_at desc);

create table if not exists public.post_comments (
  id uuid primary key default extensions.gen_random_uuid(),
  post_id uuid not null references public.posts(id) on delete cascade,
  author_id uuid not null references auth.users(id) on delete cascade,
  parent_id uuid references public.post_comments(id) on delete cascade,
  body text not null,
  edited_at timestamptz,
  deleted_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.post_comments add column if not exists post_id uuid;
alter table public.post_comments add column if not exists id uuid default extensions.gen_random_uuid();
alter table public.post_comments add column if not exists author_id uuid;
alter table public.post_comments add column if not exists parent_id uuid;
alter table public.post_comments add column if not exists body text;
alter table public.post_comments add column if not exists edited_at timestamptz;
alter table public.post_comments add column if not exists deleted_at timestamptz;
alter table public.post_comments add column if not exists created_at timestamptz default now();
alter table public.post_comments add column if not exists updated_at timestamptz default now();
create index if not exists post_comments_post_idx
  on public.post_comments (post_id, created_at);
create index if not exists post_comments_author_idx
  on public.post_comments (author_id, created_at desc);

create table if not exists public.editorial_sources (
  id uuid primary key default extensions.gen_random_uuid(),
  name text not null,
  domain text not null,
  feed_url text,
  source_type text not null default 'rss',
  enabled boolean not null default true,
  rights_status text not null default 'review_required',
  terms_url text,
  image_policy text not null default 'none',
  config jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.editorial_sources add column if not exists name text;
alter table public.editorial_sources add column if not exists id uuid default extensions.gen_random_uuid();
alter table public.editorial_sources add column if not exists domain text;
alter table public.editorial_sources add column if not exists feed_url text;
alter table public.editorial_sources add column if not exists source_type text default 'rss';
alter table public.editorial_sources add column if not exists enabled boolean default true;
alter table public.editorial_sources add column if not exists rights_status text default 'review_required';
alter table public.editorial_sources add column if not exists terms_url text;
alter table public.editorial_sources add column if not exists image_policy text default 'none';
alter table public.editorial_sources add column if not exists config jsonb default '{}'::jsonb;
alter table public.editorial_sources add column if not exists created_at timestamptz default now();
alter table public.editorial_sources add column if not exists updated_at timestamptz default now();
create index if not exists editorial_sources_enabled_idx
  on public.editorial_sources (enabled, domain);

create table if not exists public.editorial_runs (
  id uuid primary key default extensions.gen_random_uuid(),
  external_run_id text not null,
  status text not null default 'received',
  trigger_name text,
  input jsonb not null default '{}'::jsonb,
  output jsonb not null default '{}'::jsonb,
  rejection_reason text,
  error_message text,
  post_id uuid references public.posts(id) on delete set null,
  started_at timestamptz not null default now(),
  completed_at timestamptz,
  created_at timestamptz not null default now()
);

alter table public.editorial_runs add column if not exists external_run_id text;
alter table public.editorial_runs add column if not exists id uuid default extensions.gen_random_uuid();
alter table public.editorial_runs add column if not exists status text default 'received';
alter table public.editorial_runs add column if not exists trigger_name text;
alter table public.editorial_runs add column if not exists input jsonb default '{}'::jsonb;
alter table public.editorial_runs add column if not exists output jsonb default '{}'::jsonb;
alter table public.editorial_runs add column if not exists rejection_reason text;
alter table public.editorial_runs add column if not exists error_message text;
alter table public.editorial_runs add column if not exists post_id uuid;
alter table public.editorial_runs add column if not exists started_at timestamptz default now();
alter table public.editorial_runs add column if not exists completed_at timestamptz;
alter table public.editorial_runs add column if not exists created_at timestamptz default now();
create index if not exists editorial_runs_external_idx
  on public.editorial_runs (external_run_id);
create index if not exists editorial_runs_created_idx
  on public.editorial_runs (created_at desc);

-- Validation is NOT VALID so legacy rows do not block adoption.
do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'posts_kind_valid') then
    alter table public.posts add constraint posts_kind_valid
      check (kind in ('user', 'editorial')) not valid;
  end if;
  if not exists (select 1 from pg_constraint where conname = 'posts_status_valid') then
    alter table public.posts add constraint posts_status_valid
      check (status in ('draft', 'published', 'rejected', 'deleted')) not valid;
  end if;
  if not exists (select 1 from pg_constraint where conname = 'posts_body_length') then
    alter table public.posts add constraint posts_body_length
      check (coalesce(length(body), length(body_markdown), 0) <= 30000) not valid;
  end if;
  if not exists (select 1 from pg_constraint where conname = 'post_comments_body_length') then
    alter table public.post_comments add constraint post_comments_body_length
      check (length(body) between 1 and 2000) not valid;
  end if;
end $$;

alter table public.posts enable row level security;
alter table public.post_media enable row level security;
alter table public.post_likes enable row level security;
alter table public.post_comments enable row level security;
alter table public.editorial_sources enable row level security;
alter table public.editorial_runs enable row level security;

drop policy if exists "posts_read_published_or_own" on public.posts;
create policy "posts_read_published_or_own" on public.posts
  for select to authenticated
  using (
    (status = 'published' and deleted_at is null)
    or author_id = auth.uid()
    or public.is_admin()
  );

drop policy if exists "posts_create_premium_user" on public.posts;
create policy "posts_create_premium_user" on public.posts
  for insert to authenticated
  with check (
    author_id = auth.uid()
    and kind = 'user'
    and not is_automated
    and public.has_active_entitlement()
  );

drop policy if exists "posts_update_own_premium_or_admin" on public.posts;
create policy "posts_update_own_premium_or_admin" on public.posts
  for update to authenticated
  using ((author_id = auth.uid() and kind = 'user') or public.is_admin())
  with check (
    (author_id = auth.uid() and kind = 'user' and public.has_active_entitlement())
    or public.is_admin()
  );

drop policy if exists "posts_delete_own_or_admin" on public.posts;
create policy "posts_delete_own_or_admin" on public.posts
  for delete to authenticated
  using (author_id = auth.uid() or public.is_admin());

drop policy if exists "post_media_read_visible_post" on public.post_media;
create policy "post_media_read_visible_post" on public.post_media
  for select to authenticated
  using (exists (
    select 1 from public.posts p
    where p.id = post_id
      and ((p.status = 'published' and p.deleted_at is null)
        or p.author_id = auth.uid() or public.is_admin())
  ));

drop policy if exists "post_media_manage_own_premium" on public.post_media;
create policy "post_media_manage_own_premium" on public.post_media
  for all to authenticated
  using (exists (
    select 1 from public.posts p
    where p.id = post_id and (p.author_id = auth.uid() or public.is_admin())
  ))
  with check (exists (
    select 1 from public.posts p
    where p.id = post_id
      and ((p.author_id = auth.uid() and p.kind = 'user' and public.has_active_entitlement())
        or public.is_admin())
  ));

drop policy if exists "post_likes_read_visible" on public.post_likes;
create policy "post_likes_read_visible" on public.post_likes
  for select to authenticated using (exists (
    select 1 from public.posts p
    where p.id = post_id and p.status = 'published' and p.deleted_at is null
  ));
drop policy if exists "post_likes_create_premium" on public.post_likes;
create policy "post_likes_create_premium" on public.post_likes
  for insert to authenticated
  with check (
    user_id = auth.uid() and public.has_active_entitlement()
    and exists (select 1 from public.posts p where p.id = post_id
      and p.status = 'published' and p.deleted_at is null)
  );
drop policy if exists "post_likes_delete_own" on public.post_likes;
create policy "post_likes_delete_own" on public.post_likes
  for delete to authenticated using (user_id = auth.uid() or public.is_admin());

drop policy if exists "post_comments_read_visible" on public.post_comments;
create policy "post_comments_read_visible" on public.post_comments
  for select to authenticated using (exists (
    select 1 from public.posts p where p.id = post_id
      and p.status = 'published' and p.deleted_at is null
  ));
drop policy if exists "post_comments_create_premium" on public.post_comments;
create policy "post_comments_create_premium" on public.post_comments
  for insert to authenticated
  with check (
    author_id = auth.uid() and deleted_at is null
    and public.has_active_entitlement()
    and exists (select 1 from public.posts p where p.id = post_id
      and p.status = 'published' and p.deleted_at is null)
  );
drop policy if exists "post_comments_update_own_premium" on public.post_comments;
create policy "post_comments_update_own_premium" on public.post_comments
  for update to authenticated
  using (author_id = auth.uid() or public.is_admin())
  with check (
    (author_id = auth.uid() and public.has_active_entitlement())
    or public.is_admin()
  );
drop policy if exists "post_comments_delete_own" on public.post_comments;
create policy "post_comments_delete_own" on public.post_comments
  for delete to authenticated using (author_id = auth.uid() or public.is_admin());

drop policy if exists "editorial_sources_read_enabled" on public.editorial_sources;
create policy "editorial_sources_read_enabled" on public.editorial_sources
  for select to authenticated using (enabled or public.is_admin());
drop policy if exists "editorial_sources_admin_manage" on public.editorial_sources;
create policy "editorial_sources_admin_manage" on public.editorial_sources
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

drop policy if exists "editorial_runs_admin_read" on public.editorial_runs;
create policy "editorial_runs_admin_read" on public.editorial_runs
  for select to authenticated using (public.is_admin());
revoke insert, update, delete on public.editorial_runs from anon, authenticated;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'post-images', 'post-images', true, 10485760,
  array['image/jpeg', 'image/png', 'image/webp', 'image/gif']
)
on conflict (id) do update set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "post_images_public_read" on storage.objects;
create policy "post_images_public_read" on storage.objects
  for select to public using (bucket_id = 'post-images');
drop policy if exists "post_images_premium_upload" on storage.objects;
create policy "post_images_premium_upload" on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'post-images'
    and (storage.foldername(name))[1] = auth.uid()::text
    and public.has_active_entitlement()
  );
drop policy if exists "post_images_owner_update" on storage.objects;
create policy "post_images_owner_update" on storage.objects
  for update to authenticated
  using (
    bucket_id = 'post-images'
    and ((storage.foldername(name))[1] = auth.uid()::text or public.is_admin())
  )
  with check (
    bucket_id = 'post-images'
    and (((storage.foldername(name))[1] = auth.uid()::text
      and public.has_active_entitlement()) or public.is_admin())
  );
drop policy if exists "post_images_owner_delete" on storage.objects;
create policy "post_images_owner_delete" on storage.objects
  for delete to authenticated
  using (
    bucket_id = 'post-images'
    and ((storage.foldername(name))[1] = auth.uid()::text or public.is_admin())
  );
