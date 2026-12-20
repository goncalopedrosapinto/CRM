-- Bimby Motorrad · Festejo do objetivo da equipa (2026-12-20)
-- Corre uma vez no SQL Editor do Supabase (projeto fyieckrmdrorjoevmrhm). Pode correr duas vezes sem estragar nada.
--
-- Quando a equipa chega ao objetivo do mês, o chefe e os vendedores veem um festejo, cada um uma só vez por mês, na primeira vez que a
-- plataforma estiver à vista depois de o objetivo ser atingido (mesmo que a tenham deixado minimizada ou o computador desligado).
--   · Objetivo = «novas» do mês (tabela objetivos_equipa). Feito = motas novas e demos (MN + MD) em Retail com a data de matrícula
--     (col_298) nesse mês: a mesma conta que o chefe vê no «Ritmo do mês» e na Previsão.
--   · Os vendedores não leem o objetivo nem os negócios dos colegas. Por isso quem conta é o servidor, e só devolve o mês («já chegou»),
--     nunca os números.
--   · Nos primeiros 7 dias de um mês também se festeja o mês anterior, se essa pessoa ainda não o viu (quem esteve fora vê-o ao voltar).
--   · Cada pessoa vê cada mês uma única vez, em qualquer dispositivo: fica registado na tabela celebracoes_vistas.
-- Só o chefe e os vendedores recebem o festejo (os outros perfis recebem sempre uma lista vazia).

begin;

-- 1) quem já viu o festejo de cada mês (só as funções abaixo lhe tocam: nenhum perfil tem acesso direto)
create table if not exists public.celebracoes_vistas (
  user_id uuid not null default auth.uid() references public.profiles(id) on delete cascade,
  chave text not null,
  visto_em timestamptz not null default now(),
  primary key (user_id, chave),
  constraint celebracoes_vistas_chave_check check (chave ~ '^objetivo:[0-9]{4}-[0-9]{2}$')
);
alter table public.celebracoes_vistas enable row level security;
revoke all on public.celebracoes_vistas from anon, authenticated;

-- 2) a conta: devolve os meses (no máximo 2) cujo objetivo a equipa já atingiu e que esta pessoa ainda não viu, do mais recente para o mais antigo.
--    Recebe a pessoa e o dia para se poder provar sem esperar pelo calendário; o browser só chama celebracao_objetivo(), mais abaixo.
create or replace function public.celebracao_objetivo_em(p_user uuid, p_hoje date)
returns jsonb language plpgsql stable security definer set search_path = public as $$
declare
  v_role text;
  v_meses date[];
  v_mes date;
  v_obj integer;
  v_feitas integer;
  v_chave text;
  v_res jsonb := '[]'::jsonb;
begin
  if p_user is null or p_hoje is null then return v_res; end if;
  select role into v_role from public.profiles where id = p_user;
  if v_role is distinct from 'admin' and v_role is distinct from 'vendedor' then return v_res; end if;
  v_meses := array[date_trunc('month', p_hoje)::date];
  if extract(day from p_hoje) <= 7 then
    v_meses := v_meses || array[(date_trunc('month', p_hoje) - interval '1 month')::date];
  end if;
  foreach v_mes in array v_meses loop
    select max(objetivo) into v_obj from public.objetivos_equipa
      where coalesce(tipo, 'novas') = 'novas' and date_trunc('month', mes)::date = v_mes;
    continue when coalesce(v_obj, 0) <= 0;
    select count(*) into v_feitas from public.baviera_control
      where status = 'Retail' and type in ('MN', 'MD') and col_298 is not null and date_trunc('month', col_298)::date = v_mes;
    continue when v_feitas < v_obj;
    v_chave := 'objetivo:' || to_char(v_mes, 'YYYY-MM');
    continue when exists (select 1 from public.celebracoes_vistas where user_id = p_user and chave = v_chave);
    v_res := v_res || jsonb_build_array(jsonb_build_object('chave', v_chave, 'mes', to_char(v_mes, 'YYYY-MM')));
  end loop;
  return v_res;
end $$;
revoke all on function public.celebracao_objetivo_em(uuid, date) from public, anon, authenticated;
grant execute on function public.celebracao_objetivo_em(uuid, date) to service_role;

-- 3) o que o browser chama (sem argumentos: a pessoa é quem tem a sessão e o dia é o de Lisboa)
create or replace function public.celebracao_objetivo()
returns jsonb language sql stable security definer set search_path = public as $$
  select public.celebracao_objetivo_em(auth.uid(), (now() at time zone 'Europe/Lisbon')::date)
$$;
revoke all on function public.celebracao_objetivo() from public, anon;
grant execute on function public.celebracao_objetivo() to authenticated;

-- 4) marcar o festejo como visto (só a própria pessoa; chaves «objetivo:AAAA-MM», no máximo 4 de cada vez)
create or replace function public.celebracao_visto(p_chaves text[])
returns void language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null or p_chaves is null then return; end if;
  insert into public.celebracoes_vistas (user_id, chave)
  select auth.uid(), t.c
  from (select distinct u.c from unnest(p_chaves) as u(c) where u.c ~ '^objetivo:[0-9]{4}-[0-9]{2}$' limit 4) t
  on conflict do nothing;
end $$;
revoke all on function public.celebracao_visto(text[]) from public, anon;
grant execute on function public.celebracao_visto(text[]) to authenticated;

commit;
