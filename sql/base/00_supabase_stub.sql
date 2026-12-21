-- Peças mínimas do Supabase para a base de ensaio (sem dados).
-- auth.uid() lê o utilizador de request.jwt.claims, como no Supabase.
do $$ begin
  if not exists (select 1 from pg_roles where rolname='anon') then create role anon nologin; end if;
  if not exists (select 1 from pg_roles where rolname='authenticated') then create role authenticated nologin; end if;
  if not exists (select 1 from pg_roles where rolname='service_role') then create role service_role nologin bypassrls; end if;
end $$;
create schema if not exists auth;
grant usage on schema auth to anon, authenticated, service_role;
grant usage on schema public to anon, authenticated, service_role;
create or replace function auth.uid() returns uuid language sql stable as
$$ select nullif(current_setting('request.jwt.claims', true)::json->>'sub','')::uuid $$;
create or replace function auth.role() returns text language sql stable as
$$ select current_setting('request.jwt.claims', true)::json->>'role' $$;
create table if not exists auth.users(id uuid primary key, email text, raw_user_meta_data jsonb default '{}'::jsonb, created_at timestamptz default now());
-- Storage (ficheiros): só o necessário para testar as regras de acesso às imagens
create schema if not exists storage;
grant usage on schema storage to anon, authenticated, service_role;
create table if not exists storage.buckets(id text primary key, name text not null, public boolean default false,
  file_size_limit bigint, allowed_mime_types text[], created_at timestamptz default now());
create table if not exists storage.objects(id uuid primary key default gen_random_uuid(), bucket_id text references storage.buckets(id),
  name text, owner uuid default auth.uid(), owner_id text default auth.uid()::text, created_at timestamptz default now(), metadata jsonb);
alter table storage.objects enable row level security;
grant select, insert, update, delete on storage.objects to anon, authenticated;
grant select on storage.buckets to anon, authenticated;
create or replace function storage.foldername(name text) returns text[] language sql immutable as
$$ select (string_to_array(name, '/'))[1:greatest(array_length(string_to_array(name, '/'), 1) - 1, 0)] $$;
-- Vault (segredos) e pg_net (pedidos HTTP da base): só o que os alertas push usam.
-- O Vault guarda o texto tal como entra (no Supabase está cifrado); o pg_net apenas regista o pedido em net._chamadas,
-- para os testes verem o que a base mandaria à função de envio (nunca sai da base de ensaio).
create schema if not exists vault;
create table if not exists vault.secrets(id uuid primary key default gen_random_uuid(), name text unique, description text default '',
  secret text not null, created_at timestamptz default now(), updated_at timestamptz default now());
create or replace view vault.decrypted_secrets as select id, name, description, secret, secret as decrypted_secret, created_at, updated_at from vault.secrets;
create or replace function vault.create_secret(new_secret text, new_name text default null, new_description text default '', new_key_id uuid default null)
returns uuid language sql as $$ insert into vault.secrets(secret, name, description) values (new_secret, new_name, coalesce(new_description,'')) returning id $$;
create schema if not exists net;
create table if not exists net._chamadas(id bigint generated always as identity primary key, url text, headers jsonb, body jsonb, criado_em timestamptz default now());
create or replace function net.http_post(url text, body jsonb default '{}'::jsonb, params jsonb default '{}'::jsonb,
  headers jsonb default '{"Content-Type": "application/json"}'::jsonb, timeout_milliseconds integer default 5000)
returns bigint language plpgsql as $$ declare v bigint; begin insert into net._chamadas(url, headers, body) values (url, headers, body) returning id into v; return v; end $$;
-- pg_cron (agendamentos da base): só o que os testes precisam para ver o que ficaria agendado; na base de ensaio nada corre sozinho.
-- Como no pg_cron verdadeiro, agendar duas vezes com o mesmo nome atualiza o agendamento em vez de o duplicar.
create schema if not exists cron;
create table if not exists cron.job(jobid bigint generated always as identity primary key, jobname text unique, schedule text not null, command text not null);
create or replace function cron.schedule(job_name text, schedule text, command text) returns bigint language plpgsql as $$
declare v bigint; begin
  insert into cron.job(jobname, schedule, command) values (job_name, schedule, command)
    on conflict (jobname) do update set schedule = excluded.schedule, command = excluded.command returning jobid into v;
  return v; end $$;
