begin;
create extension if not exists pgtap with schema extensions;
select plan(10);

select set_config('request.jwt.claim.role', 'service_role', true);

-- Estes testes validam a cobrança ligada (lançamento grátis usa premium_enforced = false).
update public.app_settings set value = 'true'::jsonb where key = 'premium_enforced';

insert into auth.users (
  instance_id, id, aud, role, email, encrypted_password,
  email_confirmed_at, created_at, updated_at
) values
  ('00000000-0000-0000-0000-000000000000',
   '10000000-0000-4000-8000-000000000001', 'authenticated', 'authenticated',
   'free-test@example.invalid', '', now(), now(), now()),
  ('00000000-0000-0000-0000-000000000000',
   '10000000-0000-4000-8000-000000000002', 'authenticated', 'authenticated',
   'premium-test@example.invalid', '', now(), now(), now())
on conflict (id) do nothing;

insert into public.subscriptions (
  user_id, entitlement, status, expires_at, last_event_at
) values (
  '10000000-0000-4000-8000-000000000002',
  'premium', 'active', now() + interval '1 day', now()
);

set local role authenticated;
select set_config('request.jwt.claim.role', 'authenticated', true);
select set_config('request.jwt.claim.sub', '10000000-0000-4000-8000-000000000001', true);

select is(
  public.has_active_entitlement(),
  false,
  'free user has no active entitlement'
);
select throws_ok(
  $$insert into public.posts (author_id, kind, body, status, published_at)
    values ('10000000-0000-4000-8000-000000000001', 'user',
      'A sufficiently long social post from a free user.', 'published', now())$$,
  '42501',
  'active premium entitlement required',
  'free user cannot create a post'
);

select set_config('request.jwt.claim.sub', '10000000-0000-4000-8000-000000000002', true);
select is(
  public.has_active_entitlement(),
  true,
  'premium user has active entitlement'
);
select lives_ok(
  $$insert into public.posts (author_id, kind, body, status, published_at)
    values ('10000000-0000-4000-8000-000000000002', 'user',
      'A sufficiently long social post from a premium user.', 'published', now())$$,
  'premium user can create a social post'
);
select throws_ok(
  $$insert into public.posts (author_id, kind, title, body_markdown, status, is_automated)
    values ('10000000-0000-4000-8000-000000000002', 'editorial',
      'Forged editorial', repeat('forged ', 40), 'published', true)$$,
  '42501',
  'users may only write their own social posts',
  'premium user cannot forge editorial content'
);

select lives_ok(
  $$delete from public.posts
    where author_id = '10000000-0000-4000-8000-000000000002'$$,
  'author can delete own data'
);

reset role;
select set_config('request.jwt.claim.role', 'service_role', true);
update public.subscriptions
set status = 'expired', expires_at = now() - interval '1 minute'
where user_id = '10000000-0000-4000-8000-000000000002';

set local role authenticated;
select set_config('request.jwt.claim.role', 'authenticated', true);
select set_config('request.jwt.claim.sub', '10000000-0000-4000-8000-000000000002', true);
select is(
  public.has_active_entitlement(),
  false,
  'expired user loses entitlement'
);
select throws_ok(
  $$insert into public.post_comments (post_id, author_id, body)
    values ('00000000-0000-4000-8000-000000000001',
      '10000000-0000-4000-8000-000000000002', 'bypass')$$,
  '42501',
  'active premium entitlement required',
  'expired user cannot bypass comment gate'
);

select set_config('request.jwt.claim.sub', '10000000-0000-4000-8000-000000000001', true);
select is(
  public.is_admin(),
  false,
  'client cannot become admin without database flag'
);
select throws_ok(
  $$select public.process_revenuecat_event('forged-event', '{"event":{}}'::jsonb)$$,
  '42501',
  'service_role required',
  'authenticated user cannot invoke webhook processor'
);

select * from finish();
rollback;
