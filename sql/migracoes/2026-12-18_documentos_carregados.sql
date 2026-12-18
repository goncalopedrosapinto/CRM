-- Bimby Motorrad · Documentos carregados no negócio (2026-12-18)
-- Corre uma vez no SQL Editor do Supabase (projeto fyieckrmdrorjoevmrhm). Pode correr duas vezes sem estragar nada.
--
-- Cartão de cidadão, carta de condução, comprovativo de morada, PEP, comprovativo de profissão, DUA e comprovativo de IUC
-- da retoma, contrato (e o que vier a seguir). O vendedor junta fotografias ou um PDF; a plataforma reduz tudo no browser,
-- junta a frente e o verso num só PDF e só guarda esse PDF final, pequeno (~150-300 KB). Os originais nunca saem do computador.
--
-- Os ficheiros ficam num "bucket" privado (negocio-carregados), numa pasta por negócio. Quem vê, junta e apaga: o chefe e o
-- vendedor do negócio. Secretaria, financeiros e assessores não veem. Não há links públicos: só abre com sessão iniciada.
--
-- Prazos (valem para todos os documentos, menos o contrato, que não se apaga sozinho):
--   · 6 meses depois de o VENDEDOR DO NEGÓCIO descarregar a pasta completa («Descarregar tudo»);
--   · prazo de segurança: 12 meses depois de o documento ser carregado, mesmo que ninguém descarregue a pasta;
--   · negócio Perdido: 30 dias (se o negócio for reaberto, o prazo volta ao normal).
--   Vale o que vier primeiro. Passado o prazo o documento deixa logo de se ver (ninguém o abre); o ficheiro é apagado do
--   Storage quando o chefe abre a plataforma (apagar por SQL não apaga o ficheiro, por isso a limpeza passa pela API do Storage).
--   Ficheiros sem registo (negócio apagado, envio que falhou) também são apagados, ao fim de 1 hora.
-- Os 12 meses, os 6 meses e os 30 dias estão nas funções documentos_prazo_base(), documentos_carregados_prazo() e
-- documentos_carregados_perdido(): para mudar um prazo, volta a correr esta migração com o número novo.

begin;

-- 1) bucket privado, só PDF, até 10 MB
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('negocio-carregados', 'negocio-carregados', false, 10485760, array['application/pdf'])
on conflict (id) do update set public = false, file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

-- 2) registo de cada documento carregado
create table if not exists public.documentos_carregados (
  id bigint generated always as identity primary key,
  negocio_id bigint not null references public.baviera_control(id) on delete cascade,
  tipo text not null,
  caminho text not null unique,
  nome text not null,
  tamanho integer not null,
  paginas integer not null default 1,
  criado_em timestamptz not null default now(),
  criado_por uuid default auth.uid() references public.profiles(id) on delete set null,
  exportado_em timestamptz,
  expira_em timestamptz,
  constraint documentos_carregados_tipo_check check (tipo ~ '^[a-z][a-z0-9_]{1,39}$'),
  constraint documentos_carregados_pasta_check check (caminho like negocio_id::text || '/%'),
  constraint documentos_carregados_tamanho_check check (tamanho > 0 and tamanho <= 10485760),
  constraint documentos_carregados_paginas_check check (paginas between 1 and 200)
);
create index if not exists documentos_carregados_negocio_idx on public.documentos_carregados (negocio_id, criado_em desc);
create index if not exists documentos_carregados_expira_idx on public.documentos_carregados (expira_em) where expira_em is not null;

-- 3) prazos
-- só o contrato não se apaga sozinho
create or replace function public.documentos_tipo_expira(p_tipo text) returns boolean
language sql immutable as $$ select p_tipo <> 'contrato' $$;

-- o prazo normal: 12 meses depois de carregado, ou 6 meses depois de a pasta ser descarregada (o que vier primeiro)
create or replace function public.documentos_prazo_base(p_criado timestamptz, p_exportado timestamptz) returns timestamptz
language sql stable as $$
  select least(p_criado + interval '12 months', coalesce(p_exportado + interval '6 months', 'infinity'::timestamptz))
$$;

-- ao carregar: quem e quando e o prazo são gravados pelo servidor (o browser não os escolhe)
create or replace function public.documentos_carregados_prazo() returns trigger
language plpgsql security definer set search_path = public as $$
declare v_estado text;
begin
  new.criado_em := now();
  new.criado_por := coalesce(auth.uid(), new.criado_por);
  new.exportado_em := null;
  new.expira_em := null;
  if public.documentos_tipo_expira(new.tipo) then
    -- um documento que entra depois de a pasta ter sido descarregada não estava nessa pasta: só tem o prazo de segurança (12 meses)
    -- até o vendedor descarregar a pasta outra vez
    new.expira_em := public.documentos_prazo_base(new.criado_em, null);
    select status into v_estado from public.baviera_control where id = new.negocio_id;
    if v_estado = 'Perdido' then new.expira_em := least(new.expira_em, new.criado_em + interval '30 days'); end if;
  end if;
  return new;
end $$;
drop trigger if exists documentos_carregados_prazo_trg on public.documentos_carregados;
create trigger documentos_carregados_prazo_trg before insert on public.documentos_carregados
  for each row execute function public.documentos_carregados_prazo();

-- negócio Perdido: 30 dias; se for reaberto, volta ao prazo normal
create or replace function public.documentos_carregados_perdido() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.status = 'Perdido' and old.status is distinct from 'Perdido' then
    update public.documentos_carregados set expira_em = least(expira_em, now() + interval '30 days')
     where negocio_id = new.id and expira_em is not null;
  elsif old.status = 'Perdido' and new.status is distinct from 'Perdido' then
    update public.documentos_carregados set expira_em = public.documentos_prazo_base(criado_em, exportado_em)
     where negocio_id = new.id and expira_em is not null;
  end if;
  return new;
end $$;
drop trigger if exists documentos_carregados_perdido_trg on public.baviera_control;
create trigger documentos_carregados_perdido_trg after update of status on public.baviera_control
  for each row execute function public.documentos_carregados_perdido();

-- 4) quem vê e quem carrega (o chefe e o vendedor do negócio); o que passou o prazo já não se vê; ninguém altera um registo
alter table public.documentos_carregados enable row level security;
drop policy if exists doc_carr_ler on public.documentos_carregados;
create policy doc_carr_ler on public.documentos_carregados for select to authenticated
  using ((expira_em is null or expira_em > now()) and (public.is_admin() or exists (
    select 1 from public.baviera_control b where b.id = documentos_carregados.negocio_id and b.vendedor_id = auth.uid())));
drop policy if exists doc_carr_juntar on public.documentos_carregados;
create policy doc_carr_juntar on public.documentos_carregados for insert to authenticated
  with check (public.is_admin() or exists (
    select 1 from public.baviera_control b where b.id = documentos_carregados.negocio_id and b.vendedor_id = auth.uid()));
drop policy if exists doc_carr_apagar on public.documentos_carregados;
create policy doc_carr_apagar on public.documentos_carregados for delete to authenticated
  using (public.is_admin() or exists (
    select 1 from public.baviera_control b where b.id = documentos_carregados.negocio_id and b.vendedor_id = auth.uid()));
revoke all on public.documentos_carregados from anon;
grant select, insert, delete on public.documentos_carregados to authenticated;

-- 5) «Descarregar tudo»: só o vendedor do negócio inicia a contagem dos 6 meses (a do chefe a ver o negócio de outro não conta).
-- Devolve o momento em que a contagem começou, ou nada se não foi o vendedor do negócio.
create or replace function public.documentos_marcar_exportado(p_negocio bigint) returns timestamptz
language plpgsql security definer set search_path = public as $$
declare v_dono uuid; v_agora timestamptz := now();
begin
  select vendedor_id into v_dono from public.baviera_control where id = p_negocio;
  if v_dono is null or v_dono is distinct from auth.uid() then return null; end if;
  update public.documentos_carregados
     set exportado_em = coalesce(exportado_em, v_agora),
         expira_em = least(expira_em, public.documentos_prazo_base(criado_em, coalesce(exportado_em, v_agora)))
   where negocio_id = p_negocio and expira_em is not null;
  return v_agora;
end $$;
revoke all on function public.documentos_marcar_exportado(bigint) from public, anon;
grant execute on function public.documentos_marcar_exportado(bigint) to authenticated;

-- 6) limpeza (só o chefe): o que já passou o prazo e os ficheiros sem registo com mais de 1 hora
create or replace function public.documentos_para_apagar() returns table(id bigint, caminho text)
language sql stable security definer set search_path = public, storage as $$
  select d.id, d.caminho from public.documentos_carregados d
   where public.is_admin() and d.expira_em is not null and d.expira_em <= now()
  union all
  select null::bigint, o.name from storage.objects o
   where public.is_admin() and o.bucket_id = 'negocio-carregados' and o.created_at < now() - interval '1 hour'
     and not exists (select 1 from public.documentos_carregados d where d.caminho = o.name)
$$;
revoke all on function public.documentos_para_apagar() from public, anon;
grant execute on function public.documentos_para_apagar() to authenticated;

-- depois de os ficheiros serem apagados do Storage, apaga-se o registo
create or replace function public.documentos_apagados(p_ids bigint[]) returns integer
language plpgsql security definer set search_path = public as $$
declare n integer := 0;
begin
  if not public.is_admin() then return 0; end if;
  delete from public.documentos_carregados
   where id = any(p_ids) and expira_em is not null and expira_em <= now();
  get diagnostics n = row_count;
  return n;
end $$;
revoke all on function public.documentos_apagados(bigint[]) from public, anon;
grant execute on function public.documentos_apagados(bigint[]) to authenticated;

-- 7) ficheiros: o chefe vê tudo; os outros só os documentos do seu negócio que ainda estão dentro do prazo;
--    quem acabou de enviar um ficheiro (ainda sem registo) pode vê-lo e apagá-lo (para desfazer um envio que falhou a meio)
create or replace function public.documentos_tem_linha(p_caminho text) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.documentos_carregados where caminho = p_caminho)
$$;
revoke all on function public.documentos_tem_linha(text) from public, anon;
grant execute on function public.documentos_tem_linha(text) to authenticated;

drop policy if exists neg_carr_ler on storage.objects;
create policy neg_carr_ler on storage.objects for select to authenticated
  using (bucket_id = 'negocio-carregados' and (
    public.is_admin()
    or exists (select 1 from public.documentos_carregados d where d.caminho = name)
    or (owner = auth.uid() and not public.documentos_tem_linha(name))));

drop policy if exists neg_carr_juntar on storage.objects;
create policy neg_carr_juntar on storage.objects for insert to authenticated
  with check (bucket_id = 'negocio-carregados' and (public.is_admin() or exists (
    select 1 from public.baviera_control b
     where b.id::text = (storage.foldername(name))[1] and b.vendedor_id = auth.uid())));

drop policy if exists neg_carr_apagar on storage.objects;
create policy neg_carr_apagar on storage.objects for delete to authenticated
  using (bucket_id = 'negocio-carregados' and (public.is_admin() or owner = auth.uid() or exists (
    select 1 from public.baviera_control b
     where b.id::text = (storage.foldername(name))[1] and b.vendedor_id = auth.uid())));

commit;
