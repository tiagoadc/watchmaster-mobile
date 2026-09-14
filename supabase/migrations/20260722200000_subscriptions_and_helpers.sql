-- Subscription state is server-owned. This migration is additive so it can be
-- introduced over an existing, unversioned project without deleting data.
create extension if not exists pgcrypto with schema extensions;

create table if not exists public.subscriptions (
  id uuid primary key default extensions.gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  entitlement text not null default 'premium',
  status text not null default 'inactive',
  product_id text,
  store text,
  environment text,
  original_app_user_id text,
  purchased_at timestamptz,
  expires_at timestamptz,
  grace_period_expires_at timestamptz,
  last_event_at timestamptz,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.subscriptions add column if not exists user_id uuid;
alter table public.subscriptions add column if not exists id uuid default extensions.gen_random_uuid();
alter table public.subscriptions add column if not exists entitlement text default 'premium';
alter table public.subscriptions add column if not exists status text default 'inactive';
alter table public.subscriptions add column if not exists product_id text;
alter table public.subscriptions add column if not exists store text;
alter table public.subscriptions add column if not exists environment text;
alter table public.subscriptions add column if not exists original_app_user_id text;
alter table public.subscriptions add column if not exists purchased_at timestamptz;
alter table public.subscriptions add column if not exists expires_at timestamptz;
alter table public.subscriptions add column if not exists grace_period_expires_at timestamptz;
alter table public.subscriptions add column if not exists last_event_at timestamptz;
alter table public.subscriptions add column if not exists metadata jsonb default '{}'::jsonb;
alter table public.subscriptions add column if not exists created_at timestamptz default now();
alter table public.subscriptions add column if not exists updated_at timestamptz default now();

create index if not exists subscriptions_user_entitlement_idx
  on public.subscriptions (user_id, entitlement);
create index if not exists subscriptions_active_lookup_idx
  on public.subscriptions (user_id, entitlement, expires_at);

create table if not exists public.subscription_events (
  id uuid primary key default extensions.gen_random_uuid(),
  provider text not null default 'revenuecat',
  provider_event_id text not null,
  user_id uuid references auth.users(id) on delete set null,
  event_type text not null,
  event_at timestamptz not null,
  payload jsonb not null,
  created_at timestamptz not null default now()
);

alter table public.subscription_events add column if not exists provider text default 'revenuecat';
alter table public.subscription_events add column if not exists id uuid default extensions.gen_random_uuid();
alter table public.subscription_events add column if not exists provider_event_id text;
alter table public.subscription_events add column if not exists user_id uuid;
alter table public.subscription_events add column if not exists event_type text;
alter table public.subscription_events add column if not exists event_at timestamptz;
alter table public.subscription_events add column if not exists payload jsonb;
alter table public.subscription_events add column if not exists created_at timestamptz default now();

create index if not exists subscription_events_provider_event_idx
  on public.subscription_events (provider, provider_event_id);
create index if not exists subscription_events_user_created_idx
  on public.subscription_events (user_id, created_at desc);

create table if not exists public.webhook_inbox (
  id uuid primary key default extensions.gen_random_uuid(),
  provider text not null,
  provider_event_id text not null,
  payload jsonb not null,
  status text not null default 'received',
  attempts integer not null default 0,
  last_error text,
  received_at timestamptz not null default now(),
  processed_at timestamptz
);

alter table public.webhook_inbox add column if not exists provider text;
alter table public.webhook_inbox add column if not exists id uuid default extensions.gen_random_uuid();
alter table public.webhook_inbox add column if not exists provider_event_id text;
alter table public.webhook_inbox add column if not exists payload jsonb;
alter table public.webhook_inbox add column if not exists status text default 'received';
alter table public.webhook_inbox add column if not exists attempts integer default 0;
alter table public.webhook_inbox add column if not exists last_error text;
alter table public.webhook_inbox add column if not exists received_at timestamptz default now();
alter table public.webhook_inbox add column if not exists processed_at timestamptz;

create index if not exists webhook_inbox_provider_event_idx
  on public.webhook_inbox (provider, provider_event_id);
create index if not exists webhook_inbox_pending_idx
  on public.webhook_inbox (received_at)
  where status in ('received', 'failed');

create or replace function public.is_admin(p_user_id uuid default auth.uid())
returns boolean
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  result boolean := false;
begin
  if p_user_id is null or to_regclass('public.profiles') is null then
    return false;
  end if;

  if not exists (
    select 1
    from pg_attribute
    where attrelid = 'public.profiles'::regclass
      and attname = 'is_admin'
      and not attisdropped
  ) then
    return false;
  end if;

  execute 'select coalesce(is_admin, false) from public.profiles where id = $1 limit 1'
    into result using p_user_id;
  return coalesce(result, false);
end;
$$;

create or replace function public.has_active_entitlement(
  p_entitlement text default 'premium',
  p_user_id uuid default auth.uid()
)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select p_user_id is not null and exists (
    select 1
    from public.subscriptions s
    where s.user_id = p_user_id
      and s.entitlement = p_entitlement
      and s.status in ('active', 'trialing', 'grace_period', 'canceled')
      and greatest(
        coalesce(s.expires_at, '-infinity'::timestamptz),
        coalesce(s.grace_period_expires_at, '-infinity'::timestamptz)
      ) > now()
  );
$$;

revoke all on function public.is_admin(uuid) from public;
revoke all on function public.has_active_entitlement(text, uuid) from public;
grant execute on function public.is_admin(uuid) to authenticated, service_role;
grant execute on function public.has_active_entitlement(text, uuid) to authenticated, service_role;

create or replace function public.process_revenuecat_event(
  p_event_id text,
  p_payload jsonb
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  e jsonb := p_payload -> 'event';
  v_type text;
  v_app_user_id text;
  v_user_id uuid;
  v_event_at timestamptz;
  v_expiration timestamptz;
  v_purchased timestamptz;
  v_grace_expiration timestamptz;
  v_entitlement text;
  v_status text;
  v_existing public.subscriptions%rowtype;
begin
  if auth.role() is distinct from 'service_role' then
    raise exception 'service_role required' using errcode = '42501';
  end if;
  if p_event_id is null or p_event_id = '' or jsonb_typeof(e) <> 'object' then
    raise exception 'invalid RevenueCat event';
  end if;

  perform pg_advisory_xact_lock(hashtextextended('revenuecat:' || p_event_id, 0));
  if exists (
    select 1 from public.subscription_events
    where provider = 'revenuecat' and provider_event_id = p_event_id
  ) then
    return jsonb_build_object('duplicate', true, 'event_id', p_event_id);
  end if;

  insert into public.webhook_inbox
    (provider, provider_event_id, payload, status, attempts)
  values ('revenuecat', p_event_id, p_payload, 'processing', 1);

  v_type := upper(coalesce(e ->> 'type', ''));
  v_app_user_id := coalesce(e ->> 'app_user_id', '');
  if v_app_user_id !~* '^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$' then
    select value into v_app_user_id
    from jsonb_array_elements_text(coalesce(e -> 'aliases', '[]'::jsonb)) as aliases(value)
    where value ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$'
    limit 1;
  end if;
  begin
    v_user_id := v_app_user_id::uuid;
  exception when invalid_text_representation then
    update public.webhook_inbox
      set status = 'ignored', processed_at = now(),
          last_error = 'app_user_id is not a Supabase UUID'
      where provider = 'revenuecat' and provider_event_id = p_event_id;
    return jsonb_build_object('ignored', true, 'reason', 'unknown_user_format');
  end;

  if not exists (select 1 from auth.users where id = v_user_id) then
    update public.webhook_inbox
      set status = 'ignored', processed_at = now(),
          last_error = 'Supabase user not found'
      where provider = 'revenuecat' and provider_event_id = p_event_id;
    return jsonb_build_object('ignored', true, 'reason', 'user_not_found');
  end if;

  v_event_at := to_timestamp(
    coalesce(nullif(e ->> 'event_timestamp_ms', '')::numeric,
             nullif(e ->> 'purchased_at_ms', '')::numeric,
             extract(epoch from now()) * 1000) / 1000.0
  );
  v_expiration := case when nullif(e ->> 'expiration_at_ms', '') is null then null
    else to_timestamp((e ->> 'expiration_at_ms')::numeric / 1000.0) end;
  v_purchased := case when nullif(e ->> 'purchased_at_ms', '') is null then null
    else to_timestamp((e ->> 'purchased_at_ms')::numeric / 1000.0) end;
  v_grace_expiration := case when nullif(e ->> 'grace_period_expiration_at_ms', '') is null then null
    else to_timestamp((e ->> 'grace_period_expiration_at_ms')::numeric / 1000.0) end;
  v_entitlement := coalesce(e -> 'entitlement_ids' ->> 0, 'premium');

  v_status := case
    when v_type in ('EXPIRATION') then 'expired'
    when v_type in ('REFUND') then 'revoked'
    when v_type in ('SUBSCRIPTION_PAUSED') then 'paused'
    when v_type in ('BILLING_ISSUE') and coalesce(v_grace_expiration, v_expiration) > now()
      then 'grace_period'
    when v_type in ('BILLING_ISSUE') then 'billing_issue'
    when v_type in ('CANCELLATION') then 'canceled'
    when upper(coalesce(e ->> 'period_type', '')) = 'TRIAL' then 'trialing'
    when v_type in (
      'INITIAL_PURCHASE', 'RENEWAL', 'UNCANCELLATION', 'PRODUCT_CHANGE',
      'TRANSFER', 'NON_RENEWING_PURCHASE', 'SUBSCRIPTION_EXTENDED',
      'TEMPORARY_ENTITLEMENT_GRANT'
    )
      then 'active'
    else 'inactive'
  end;

  insert into public.subscription_events
    (provider, provider_event_id, user_id, event_type, event_at, payload)
  values ('revenuecat', p_event_id, v_user_id, v_type, v_event_at, p_payload);

  if v_type not in (
    'INITIAL_PURCHASE', 'RENEWAL', 'CANCELLATION', 'UNCANCELLATION',
    'NON_RENEWING_PURCHASE', 'SUBSCRIPTION_PAUSED', 'EXPIRATION',
    'BILLING_ISSUE', 'PRODUCT_CHANGE', 'TRANSFER', 'SUBSCRIPTION_EXTENDED',
    'TEMPORARY_ENTITLEMENT_GRANT', 'REFUND'
  ) then
    update public.webhook_inbox
      set status = 'ignored', processed_at = now(),
          last_error = 'event type does not change entitlement state'
      where provider = 'revenuecat' and provider_event_id = p_event_id;
    return jsonb_build_object('ignored', true, 'event_id', p_event_id, 'event_type', v_type);
  end if;

  select * into v_existing
  from public.subscriptions
  where user_id = v_user_id and entitlement = v_entitlement
  order by last_event_at desc nulls last, created_at desc
  limit 1
  for update;

  if not found then
    insert into public.subscriptions (
      user_id, entitlement, status, product_id, store, environment,
      original_app_user_id, purchased_at, expires_at,
      grace_period_expires_at, last_event_at, metadata
    ) values (
      v_user_id, v_entitlement, v_status, e ->> 'product_id',
      e ->> 'store', e ->> 'environment', v_app_user_id, v_purchased,
      v_expiration, v_grace_expiration, v_event_at,
      jsonb_build_object('last_event_id', p_event_id, 'last_event_type', v_type)
    );
  elsif v_existing.last_event_at is null or v_event_at >= v_existing.last_event_at then
    update public.subscriptions set
      status = v_status,
      product_id = coalesce(e ->> 'product_id', product_id),
      store = coalesce(e ->> 'store', store),
      environment = coalesce(e ->> 'environment', environment),
      original_app_user_id = coalesce(v_app_user_id, original_app_user_id),
      purchased_at = coalesce(v_purchased, purchased_at),
      expires_at = coalesce(v_expiration, expires_at),
      grace_period_expires_at = coalesce(v_grace_expiration, grace_period_expires_at),
      last_event_at = v_event_at,
      metadata = coalesce(metadata, '{}'::jsonb) ||
        jsonb_build_object('last_event_id', p_event_id, 'last_event_type', v_type),
      updated_at = now()
    where id = v_existing.id;
  end if;

  update public.webhook_inbox
    set status = 'processed', processed_at = now(), last_error = null
    where provider = 'revenuecat' and provider_event_id = p_event_id;
  return jsonb_build_object('processed', true, 'event_id', p_event_id);
exception when others then
  update public.webhook_inbox
    set status = 'failed', last_error = left(sqlerrm, 2000)
    where provider = 'revenuecat' and provider_event_id = p_event_id;
  raise;
end;
$$;

revoke all on function public.process_revenuecat_event(text, jsonb) from public, anon, authenticated;
grant execute on function public.process_revenuecat_event(text, jsonb) to service_role;

alter table public.subscriptions enable row level security;
alter table public.subscription_events enable row level security;
alter table public.webhook_inbox enable row level security;

drop policy if exists "subscriptions_select_own_or_admin" on public.subscriptions;
create policy "subscriptions_select_own_or_admin"
  on public.subscriptions for select to authenticated
  using (user_id = auth.uid() or public.is_admin());

drop policy if exists "subscription_events_select_own_or_admin" on public.subscription_events;
create policy "subscription_events_select_own_or_admin"
  on public.subscription_events for select to authenticated
  using (user_id = auth.uid() or public.is_admin());

-- No client write policies: only service_role/webhook processing can mutate.
revoke insert, update, delete on public.subscriptions from anon, authenticated;
revoke insert, update, delete on public.subscription_events from anon, authenticated;
revoke all on public.webhook_inbox from anon, authenticated;
