-- Schema Supabase para Centro de Operações / StockChef Mc (LojaDatabase v1)
-- O campo `payload` (jsonb) guarda cada módulo numa linha própria:
--   `${lojaKey}:stockchef`, `${lojaKey}:lv`, `${lojaKey}:formacoes`, `${lojaKey}:planta`.
-- Executa este SQL no SQL Editor do teu projeto Supabase (idempotente).

create table if not exists public.loja_databases (
  id text primary key,
  schema_version integer not null default 1,
  loja_nome text not null default 'Loja Principal',
  payload jsonb not null,
  updated_at timestamptz not null default now()
);

-- Ativa Row Level Security (RLS)
alter table public.loja_databases enable row level security;

-- Remove políticas públicas antigas (caso existam)
drop policy if exists "Allow public read loja_databases" on public.loja_databases;
drop policy if exists "Allow public insert loja_databases" on public.loja_databases;
drop policy if exists "Allow public update loja_databases" on public.loja_databases;

-- Políticas RLS fechadas: apenas utilizadores autenticados
drop policy if exists "Allow authenticated read loja_databases" on public.loja_databases;
create policy "Allow authenticated read loja_databases"
  on public.loja_databases
  for select
  to authenticated
  using (auth.role() = 'authenticated');

drop policy if exists "Allow authenticated insert loja_databases" on public.loja_databases;
create policy "Allow authenticated insert loja_databases"
  on public.loja_databases
  for insert
  to authenticated
  with check (auth.role() = 'authenticated');

drop policy if exists "Allow authenticated update loja_databases" on public.loja_databases;
create policy "Allow authenticated update loja_databases"
  on public.loja_databases
  for update
  to authenticated
  using (auth.role() = 'authenticated')
  with check (auth.role() = 'authenticated');

-- Permissões de tabela: revoga acesso anónimo e concede apenas a authenticated
revoke all on public.loja_databases from anon;
grant usage on schema public to authenticated;
grant select, insert, update on public.loja_databases to authenticated;

-- Índice para consultas por atualização
create index if not exists idx_loja_databases_updated_at
  on public.loja_databases (updated_at desc);

-- ============================================================
-- Supabase Storage: bucket privado para imagem da Planta da Loja
-- ============================================================
insert into storage.buckets (id, name, public)
values ('planta-assets', 'planta-assets', false)
on conflict (id) do update set public = false;

drop policy if exists "Allow authenticated read planta-assets" on storage.objects;
create policy "Allow authenticated read planta-assets"
  on storage.objects
  for select
  to authenticated
  using (bucket_id = 'planta-assets' and auth.role() = 'authenticated');

drop policy if exists "Allow authenticated insert planta-assets" on storage.objects;
create policy "Allow authenticated insert planta-assets"
  on storage.objects
  for insert
  to authenticated
  with check (bucket_id = 'planta-assets' and auth.role() = 'authenticated');

drop policy if exists "Allow authenticated update planta-assets" on storage.objects;
create policy "Allow authenticated update planta-assets"
  on storage.objects
  for update
  to authenticated
  using (bucket_id = 'planta-assets' and auth.role() = 'authenticated')
  with check (bucket_id = 'planta-assets' and auth.role() = 'authenticated');
