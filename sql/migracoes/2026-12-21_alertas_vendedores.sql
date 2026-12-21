-- Bimby Motorrad · Alertas push para os vendedores: o que o chefe põe na plataforma e o resumo da manhã (2026-12-21)
-- Corre uma vez no SQL Editor do Supabase (projeto fyieckrmdrorjoevmrhm), depois da migração dos alertas push (2026-12-19).
-- Pode correr duas vezes sem estragar nada. Não é preciso mexer na função «push» nem na página: os avisos seguem o caminho dos que já existem.
--
-- Cada regra desliga-se sozinha:  update public.push_config set valor = 'nao' where chave = 'regra_ficha';
-- Os avisos nunca levam nomes nem dados de clientes. Quem faz a ação nunca é avisado de si próprio. Só vendedores recebem estes avisos.
--
-- Avisos imediatos (quando o chefe põe algo na plataforma):
--   regra_ficha       Ficha de margem aprovada ou não aprovada pelo chefe → o vendedor do negócio.
--   regra_comentario  Comentário do chefe num negócio do vendedor, ou «Observação do Chefe» nova ou alterada num negócio em curso
--                     (funil, Adiado ou Carteira) → o vendedor do negócio.
--   regra_retoma      Retoma avaliada pelo chefe (registo de valores de retoma, com o vendedor que a pediu) ou valor da retoma
--                     posto ou alterado no negócio → o vendedor do negócio.
--   (Negócio passado a um vendedor já avisa desde 2026-12-19: regra_lead.)
--
-- Resumo do dia (uma só mensagem por vendedor, de manhã, só se houver algo; os mesmos números do ecrã «Hoje» do vendedor):
--   regra_resumo      «N clientes para contactar» = funil com a data de contacto de hoje ou já passada (ou parado há 10 dias sem data)
--                     e Adiado com «voltar a contactar em» de hoje ou já passado; entre eles, os quentes parados há mais de 7 dias
--                     (data de contacto passada há mais de 7 dias);
--                     «N entregas com documentos em falta» = Carteiras com a data de entrega nos próximos 7 dias e a lista de
--                     documentos da entrega (a de Entregas) por completar.
--   Configuração: resumo_hora (9, hora de Lisboa), resumo_dias_semana (1 = segunda … 7 = domingo; por omissão de segunda a sábado),
--   resumo_dias_entrega (7), resumo_dias_quente (7). Quem está de Folga, Férias ou Ausente na escala nesse dia não recebe.
--   Agenda: o pg_cron corre public.push_resumo_diario() de hora a hora; a função só envia entre as 9h e as 12h de Lisboa e uma vez por
--   dia (push_resumos), por isso a mudança da hora de verão não precisa de ajuste e uma falha repete-se na hora seguinte.
--   Ver o resumo à mão (sem esperar pelas 9h, sem marcar o dia):  select public.push_resumo_diario(now(), true);
--   Só para uma pessoa (qualquer perfil, por exemplo o chefe, para ver como fica):  select public.push_resumo_diario(now(), true, array['<id>'::uuid]);

begin;

insert into public.push_config (chave, valor, nota) values
  ('regra_ficha', 'sim', 'Ficha de margem aprovada ou não aprovada: avisa o vendedor do negócio'),
  ('regra_comentario', 'sim', 'Comentário ou nota do chefe num negócio: avisa o vendedor do negócio'),
  ('regra_retoma', 'sim', 'Retoma avaliada ou com valor novo: avisa o vendedor do negócio'),
  ('regra_resumo', 'sim', 'Resumo do dia: avisa cada vendedor do que tem pendente'),
  ('resumo_hora', '9', 'Hora (de Lisboa) a que sai o resumo do dia; se falhar repete-se até 3 horas depois'),
  ('resumo_dias_semana', '1,2,3,4,5,6', 'Dias do resumo: 1 = segunda … 7 = domingo'),
  ('resumo_dias_entrega', '7', 'Resumo: Carteiras com a entrega nestes dias e documentos em falta'),
  ('resumo_dias_quente', '7', 'Resumo: um quente conta como parado quando a data de contacto passou há mais destes dias')
on conflict (chave) do nothing;

-- um registo por dia em que o resumo já saiu (e quantos avisos); ninguém lê nem escreve diretamente
create table if not exists public.push_resumos (
  dia date primary key,
  enviados integer not null default 0,
  criado_em timestamptz not null default now()
);
alter table public.push_resumos enable row level security;
revoke all on public.push_resumos from anon, authenticated;

-- valores da configuração (com padrão se faltarem ou estiverem escritos sem jeito: o resumo nunca falha por isso)
create or replace function public.push_conf(p_chave text, p_padrao text) returns text
language sql stable security definer set search_path = public as $$
  select coalesce((select nullif(btrim(valor), '') from public.push_config where chave = p_chave), p_padrao)
$$;
revoke all on function public.push_conf(text, text) from public, anon, authenticated;

create or replace function public.push_conf_int(p_chave text, p_padrao integer, p_min integer, p_max integer) returns integer
language sql stable security definer set search_path = public as $$
  select case when v ~ '^[0-9]{1,4}$' then (case when v::integer between p_min and p_max then v::integer else p_padrao end) else p_padrao end
    from (select public.push_conf(p_chave, null) as v) x
$$;
revoke all on function public.push_conf_int(text, integer, integer, integer) from public, anon, authenticated;

-- 1) comentário no negócio, escrito por outra pessoa (em regra o chefe). A recusa de uma ficha de margem também entra como comentário
--    («Ficha de margem (…) não aprovada: motivo», ver ficha_recusar): conta só como aviso da ficha, nunca como comentário (um aviso, não dois).
create or replace function public.push_comentario_negocio() returns trigger
language plpgsql security definer set search_path = public as $$
declare v_vend uuid;
begin
  select b.vendedor_id into v_vend from public.baviera_control b
    join public.profiles p on p.id = b.vendedor_id and p.role = 'vendedor'
   where b.id = new.negocio_id;
  if v_vend is null or new.autor_id is not distinct from v_vend then return null; end if;
  if new.texto like 'Ficha de margem%não aprovada: %' then
    if public.push_regra('ficha') then
      perform public.push_send(array[v_vend], 'Bimby Motorrad', 'A tua ficha de margem não foi aprovada: vê o motivo no negócio',
        'ficha', 1, 'Tens {n} decisões novas sobre fichas de margem');
    end if;
  elsif public.push_regra('comentario') then
    perform public.push_send(array[v_vend], 'Bimby Motorrad', 'Tens 1 comentário novo num negócio teu',
      'comentario', 1, 'Tens {n} comentários novos nos teus negócios');
  end if;
  return null;
exception when others then
  raise warning 'push_comentario_negocio: %', sqlerrm;
  return null;
end $$;
revoke all on function public.push_comentario_negocio() from public, anon, authenticated;
create or replace trigger push_comentario_negocio_trg after insert on public.negocio_historico
  for each row when (new.tipo = 'comentario') execute function public.push_comentario_negocio();

-- 2) ficha de margem aprovada pelo chefe (passa de sem aprovação a aprovada; as fichas arquivadas não contam)
create or replace function public.push_ficha_aprovada() returns trigger
language plpgsql security definer set search_path = public as $$
declare v_vend uuid;
begin
  if not public.push_regra('ficha') or new.estado = 'arquivada' then return null; end if;
  select b.vendedor_id into v_vend from public.baviera_control b
    join public.profiles p on p.id = b.vendedor_id and p.role = 'vendedor'
   where b.id = new.negocio_id;
  if v_vend is null or v_vend is not distinct from auth.uid() then return null; end if;
  perform public.push_send(array[v_vend], 'Bimby Motorrad', 'A tua ficha de margem foi aprovada', 'ficha', 1,
    'Tens {n} decisões novas sobre fichas de margem');
  return null;
exception when others then
  raise warning 'push_ficha_aprovada: %', sqlerrm;
  return null;
end $$;
revoke all on function public.push_ficha_aprovada() from public, anon, authenticated;
create or replace trigger push_ficha_aprovada_trg after update of aprovada_em on public.fichas_margem
  for each row when (new.aprovada_em is not null and old.aprovada_em is null) execute function public.push_ficha_aprovada();

-- 3) retoma avaliada: (a) registo de valores de retoma com o vendedor que a pediu (só o chefe o vê e o escreve);
--    (b) valor da retoma posto ou alterado no negócio por outra pessoa
create or replace function public.push_retoma_registo() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if not public.push_regra('retoma') or new.vendedor_id is not distinct from auth.uid() then return null; end if;
  if not exists (select 1 from public.profiles p where p.id = new.vendedor_id and p.role = 'vendedor') then return null; end if;
  perform public.push_send(array[new.vendedor_id], 'Bimby Motorrad', 'Uma retoma tua já foi avaliada', 'retoma', 1,
    'Tens {n} novidades nas tuas retomas');
  return null;
exception when others then
  raise warning 'push_retoma_registo: %', sqlerrm;
  return null;
end $$;
revoke all on function public.push_retoma_registo() from public, anon, authenticated;
create or replace trigger push_retoma_registo_trg after insert on public.retomas_valores
  for each row when (new.vendedor_id is not null) execute function public.push_retoma_registo();

create or replace function public.push_retoma_valor() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if not public.push_regra('retoma') or coalesce(new.retoma_valor, 0) <= 0 then return null; end if;
  if new.vendedor_id is null or new.vendedor_id is not distinct from auth.uid() then return null; end if;
  if not exists (select 1 from public.profiles p where p.id = new.vendedor_id and p.role = 'vendedor') then return null; end if;
  perform public.push_send(array[new.vendedor_id], 'Bimby Motorrad',
    case when coalesce(old.retoma_valor, 0) = 0 then 'Uma retoma tua já tem valor' else 'O valor de uma retoma tua mudou' end,
    'retoma', 1, 'Tens {n} novidades nas tuas retomas');
  return null;
exception when others then
  raise warning 'push_retoma_valor: %', sqlerrm;
  return null;
end $$;
revoke all on function public.push_retoma_valor() from public, anon, authenticated;
create or replace trigger push_retoma_valor_trg after update of retoma_valor on public.baviera_control
  for each row when (new.retoma_valor is distinct from old.retoma_valor) execute function public.push_retoma_valor();

-- 4) «Observação do Chefe» nova ou alterada (o vendedor vê-a, só o chefe a escreve: o gatilho bc_proteger_obs_gestor deixa-a como estava
--    se for outra pessoa, por isso quem a escreve nunca é o vendedor) num negócio ainda em curso: é o pedido ou recado do chefe no negócio.
--    Nos fechados (Retail, Perdido) o chefe só arruma notas: não avisa.
create or replace function public.push_nota_chefe() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if not public.push_regra('comentario') or nullif(btrim(coalesce(new.obs_gestor, '')), '') is null then return null; end if;
  if coalesce(new.status, '') not in ('Quente', 'Morno', 'Frio', 'Adiado', 'Carteira')
     or coalesce(new.venda_direta, false) or coalesce(new.automatricula, false) then return null; end if;
  if not exists (select 1 from public.profiles p where p.id = new.vendedor_id and p.role = 'vendedor') then return null; end if;
  perform public.push_send(array[new.vendedor_id], 'Bimby Motorrad', 'Tens 1 nota nova do chefe num negócio teu', 'nota', 1,
    'Tens {n} notas novas do chefe nos teus negócios');
  return null;
exception when others then
  raise warning 'push_nota_chefe: %', sqlerrm;
  return null;
end $$;
revoke all on function public.push_nota_chefe() from public, anon, authenticated;
create or replace trigger push_nota_chefe_trg after update of obs_gestor on public.baviera_control
  for each row when (new.obs_gestor is distinct from old.obs_gestor) execute function public.push_nota_chefe();

-- 5) resumo do dia. Devolve quantos avisos saíram. Sem argumentos é o que o pg_cron corre.
--    p_forcar: ignora a hora, o dia da semana e o «já saiu hoje», e não marca o dia (para ver à mão).
--    p_so: só para estas pessoas (qualquer perfil), também sem marcar o dia.
--    contactos = o mesmo número de «Para contactar hoje» do ecrã Hoje do vendedor (funilAtrasado, no index.html) mais os Adiado a voltar a contactar;
--    quentes = os quentes entre esses que estão parados (data de contacto passada há mais de resumo_dias_quente dias, ou 10 dias sem data);
--    entregas = Carteiras com a entrega marcada nos próximos resumo_dias_entrega dias e a lista de documentos incompleta.
create or replace function public.push_resumo_diario(p_agora timestamptz default now(), p_forcar boolean default false, p_so uuid[] default null)
returns integer language plpgsql security definer set search_path = public as $$
declare
  v_hoje date := (p_agora at time zone 'Europe/Lisbon')::date;
  v_hora integer := extract(hour from (p_agora at time zone 'Europe/Lisbon'))::integer;
  v_dow integer := extract(isodow from (p_agora at time zone 'Europe/Lisbon'))::integer;
  v_hora0 integer := public.push_conf_int('resumo_hora', 9, 0, 20);
  v_dias_ent integer := public.push_conf_int('resumo_dias_entrega', 7, 0, 60);
  v_dias_q integer := public.push_conf_int('resumo_dias_quente', 7, 1, 60);
  v_livre boolean := coalesce(p_forcar, false) or p_so is not null;
  r record; v_partes text[]; v_n integer := 0; v_q text;
begin
  if not public.push_regra('resumo') then return 0; end if;
  if not v_livre then
    perform pg_advisory_xact_lock(hashtext('push_resumo_diario'));
    if v_hora < v_hora0 or v_hora >= v_hora0 + 3 then return 0; end if;
    if v_dow::text <> all (string_to_array(replace(public.push_conf('resumo_dias_semana', '1,2,3,4,5,6'), ' ', ''), ',')) then return 0; end if;
    if exists (select 1 from public.push_resumos where dia = v_hoje) then return 0; end if;
  end if;
  v_q := v_dias_q || case when v_dias_q = 1 then ' dia' else ' dias' end;
  for r in
    select p.id as uid,
      (select count(*) from public.baviera_control b
        where b.vendedor_id = p.id and not coalesce(b.venda_direta, false) and not coalesce(b.automatricula, false)
          and ((b.status in ('Quente', 'Morno', 'Frio')
                and (b.alert_date <= v_hoje or (b.alert_date is null and b.status_updated_at <= p_agora - interval '10 days')))
            or (b.status = 'Adiado' and b.recontactar_em <= v_hoje)))::integer as contactos,
      (select count(*) from public.baviera_control b
        where b.vendedor_id = p.id and b.status = 'Quente' and not coalesce(b.venda_direta, false) and not coalesce(b.automatricula, false)
          and ((b.alert_date is not null and b.alert_date < v_hoje - v_dias_q)
            or (b.alert_date is null and b.status_updated_at <= p_agora - interval '10 days'
                and (b.status_updated_at at time zone 'Europe/Lisbon')::date < v_hoje - v_dias_q)))::integer as quentes,
      (select count(*) from public.baviera_control b join public.entregas e on e.negocio_id = b.id
        where b.vendedor_id = p.id and b.status = 'Carteira' and not coalesce(b.venda_direta, false) and not coalesce(b.automatricula, false)
          and e.data_entrega between v_hoje and v_hoje + v_dias_ent
          and not public.entrega_docs_completos(e.docs, b.fin, b.retoma))::integer as entregas
    from public.profiles p
    where case when p_so is null then p.role = 'vendedor' else p.id = any (p_so) end
      and exists (select 1 from public.push_subscriptions s where s.user_id = p.id)
      and not exists (select 1 from public.escala x where x.dia = v_hoje and x.vendedor_id = p.id and x.estado in ('Folga', 'Férias', 'Ausente'))
    order by p.id
  loop
    v_partes := array[]::text[];
    if r.contactos > 0 then
      v_partes := v_partes || (r.contactos || case when r.contactos = 1 then ' cliente para contactar' else ' clientes para contactar' end
        || case when r.quentes = 0 then '' when r.quentes = 1 then ' (1 quente parado há mais de ' || v_q || ')'
                else ' (' || r.quentes || ' quentes parados há mais de ' || v_q || ')' end);
    end if;
    if r.entregas > 0 then
      v_partes := v_partes || (r.entregas || case when r.entregas = 1 then ' entrega com documentos em falta' else ' entregas com documentos em falta' end);
    end if;
    continue when cardinality(v_partes) = 0;
    if public.push_send(array[r.uid], 'Bimby Motorrad · Resumo do dia', 'Hoje: ' || array_to_string(v_partes, ' e ') || '.', 'resumo') is not null then
      v_n := v_n + 1;
    end if;
  end loop;
  if not v_livre then
    insert into public.push_resumos (dia, enviados) values (v_hoje, v_n) on conflict (dia) do nothing;
  end if;
  return v_n;
end $$;
revoke all on function public.push_resumo_diario(timestamptz, boolean, uuid[]) from public, anon, authenticated;

-- 6) agenda: de hora a hora (a função decide se é a hora). O pg_cron não vem ligado por omissão no Supabase: liga-se aqui.
--    Se não houver pg_cron, o resto fica na mesma e o resumo só não sai sozinho (fica o aviso, e o resumo pode correr-se à mão).
do $$ begin
  begin
    if to_regprocedure('cron.schedule(text,text,text)') is null and exists (select 1 from pg_available_extensions where name = 'pg_cron') then
      create extension if not exists pg_cron with schema pg_catalog;
      grant usage on schema cron to postgres;
      grant all privileges on all tables in schema cron to postgres;
    end if;
    if to_regprocedure('cron.schedule(text,text,text)') is not null then
      perform cron.schedule('push_resumo_diario', '0 * * * *', 'select public.push_resumo_diario()');
    else
      raise warning 'pg_cron não está disponível: o resumo do dia não fica agendado';
    end if;
  exception when others then
    raise warning 'pg_cron: o resumo do dia não ficou agendado (%)', sqlerrm;
  end;
end $$;

commit;
