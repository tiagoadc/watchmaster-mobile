-- ATENÇÃO: arquivo de DOCUMENTAÇÃO/EXEMPLO, não aplicado automaticamente.
-- Não faz parte da pasta supabase/ do projeto e não é executado por nenhum
-- script deste repositório. Descreve o contrato de dados que o workflow
-- automation/n8n/editorial-workflow.json espera encontrar no Supabase.
-- A criação/manutenção real destas tabelas e das suas políticas de RLS é
-- responsabilidade da equipe de backend, fora do escopo desta automação.

-- 1) Allowlist de fontes RSS consultada pelo node "Buscar Allowlist (Supabase)"
create table if not exists public.editorial_rss_allowlist (
  id uuid primary key default gen_random_uuid(),
  source_id text not null unique,
  source_name text not null,
  feed_url text not null,
  domain text not null,
  license text not null,
  allowed_to_republish boolean not null default false,
  attribution_required boolean not null default true,
  trust_score numeric(3,2) not null default 0.5,
  category text,
  active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 2) Itens já vistos/processados, usado pelo node "Verificar Itens Já Vistos"
--    e "Marcar Item como Visto" para dedupe entre execuções.
create table if not exists public.editorial_seen_items (
  content_hash text primary key,
  source_id text not null,
  source_url text not null,
  status text not null check (status in ('published', 'rejected', 'error')),
  created_at timestamptz not null default now()
);

-- 3) Trilha de auditoria de cada decisão do workflow (aprovação, rejeição,
--    erro), usada pelos nodes "Registrar Auditoria - *".
create table if not exists public.editorial_audit_log (
  id uuid primary key default gen_random_uuid(),
  content_hash text not null,
  source_id text,
  status text not null check (status in ('published', 'rejected', 'error')),
  confidence_score numeric(4,3),
  reason text,
  payload jsonb,
  execution_id text,
  created_at timestamptz not null default now()
);

-- Recomendações de RLS (não aplicadas aqui):
--   * Nenhuma destas tabelas deve ser legível/gravável pelo app mobile com a
--     chave anon; o n8n deve usar uma credencial de serviço dedicada e restrita
--     (idealmente uma função RPC com SECURITY DEFINER, não a service_role key).
--   * editorial_audit_log deve ser apenas-inserção (insert-only) para o papel
--     usado pelo n8n; updates/deletes devem exigir papel administrativo.
