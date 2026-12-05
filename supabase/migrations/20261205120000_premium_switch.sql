-- ============================================================
-- FIX M: chave geral do Premium (lançamento grátis)
-- Rode no SQL Editor do projeto rrpjpboaswjnbhvgmlcl
--
-- Enquanto premium_enforced = false, has_active_entitlement() devolve true
-- para qualquer usuário logado: todos os bloqueios Premium do banco
-- (triggers e políticas de feed, coleção, wishlist, chat, amigos, eventos
-- e perfil) ficam liberados.
--
-- Para ativar a cobrança depois (junto com o app com PREMIUM_ENABLED = true):
--   update public.app_settings
--   set value = 'true'::jsonb, updated_at = now()
--   where key = 'premium_enforced';
-- ============================================================

create table if not exists public.app_settings (
  key text primary key,
  value jsonb not null,
  updated_at timestamptz not null default now()
);

alter table public.app_settings enable row level security;

drop policy if exists "app_settings_public_read" on public.app_settings;
create policy "app_settings_public_read"
  on public.app_settings for select to anon, authenticated
  using (true);

-- Sem políticas de escrita: só o SQL Editor / service_role altera.
revoke insert, update, delete on public.app_settings from anon, authenticated;
grant select on public.app_settings to anon, authenticated;

insert into public.app_settings (key, value)
values ('premium_enforced', 'false'::jsonb)
on conflict (key) do nothing;

-- Se a linha não existir, assume cobrança ligada (padrão seguro).
create or replace function public.premium_enforced()
returns boolean
language sql
stable
security definer
set search_path = ''
as $function$
  select coalesce(
    (select (s.value #>> '{}')::boolean
     from public.app_settings s
     where s.key = 'premium_enforced'),
    true
  );
$function$;

revoke all on function public.premium_enforced() from public;
grant execute on function public.premium_enforced() to anon, authenticated, service_role;

create or replace function public.has_active_entitlement(
  p_entitlement text default 'premium',
  p_user_id uuid default auth.uid()
)
returns boolean
language sql
stable
security definer
set search_path = ''
as $function$
  select p_user_id is not null and (
    not public.premium_enforced()
    or exists (
      select 1
      from public.subscriptions s
      where s.user_id = p_user_id
        and s.entitlement = p_entitlement
        and s.status in ('active', 'trialing', 'grace_period', 'canceled')
        and greatest(
          coalesce(s.expires_at, '-infinity'::timestamptz),
          coalesce(s.grace_period_expires_at, '-infinity'::timestamptz)
        ) > now()
    )
  );
$function$;

revoke all on function public.has_active_entitlement(text, uuid) from public;
grant execute on function public.has_active_entitlement(text, uuid) to authenticated, service_role;

-- Conferência: deve retornar premium_enforced = false
select public.premium_enforced() as premium_enforced;
