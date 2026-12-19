-- Bimby Motorrad · Alertas push no telemóvel e no computador, sem abrir a plataforma (2026-12-19)
-- Corre uma vez no SQL Editor do Supabase (projeto fyieckrmdrorjoevmrhm). Pode correr duas vezes sem estragar nada.
-- Depois de correr: publicar a função «push» (supabase/functions/push) e, na própria base, correr  select public.push_iniciar();
-- (gera as chaves do serviço de alertas dentro do Supabase: nunca passam por ninguém). Passo a passo no README.
--
-- Como funciona: cada pessoa liga os alertas em cada dispositivo («Ativar alertas» no menu da conta). O navegador devolve uma
-- «subscrição» (endereço do serviço de push da Google/Apple/Mozilla + duas chaves públicas), que fica em push_subscriptions.
-- Quando acontece o que interessa, um gatilho da base chama push_send(); este pede à função «push» que envie o aviso cifrado.
-- Os avisos nunca levam nomes nem dados de clientes: só «Tens 1 lead nova» e semelhantes. Ao tocar, abre a plataforma.
--
-- Quem recebe o quê (cada regra desliga-se sozinha: update public.push_config set valor = 'nao' where chave = 'regra_lead'):
--   regra_lead  Lead nova no funil (Quente/Morno/Frio) posta por outra pessoa, ou negócio do funil passado a outro vendedor
--               → só o vendedor que a recebe. Quem cria o negócio para si próprio não é avisado.
--   regra_docs  Negócio em Carteira cuja lista de documentos da entrega (a de Entregas) fica completa
--               → a secretaria comercial (perfil Secretário Comercial ou área «secretaria»).
--   regra_eot   Indicação nova numa EOT: de vendedor ou chefe → os financeiros; de financeiro → o responsável da EOT e quem do
--               lado dos vendedores já escreveu nela (sem responsável: o chefe). É a mesma regra das notificações da plataforma.
-- Quem escreve nunca é avisado de si próprio.

begin;

-- 0) pg_net: deixa a base chamar a função de envio sem esperar pela resposta (no Supabase não vem instalado por omissão).
--    Fica no schema «extensions», como as outras extensões do projeto e como o Supabase recomenda (as funções ficam em net.*).
do $$ begin
  if to_regprocedure('net.http_post(text,jsonb,jsonb,jsonb,integer)') is null then
    if exists (select 1 from pg_namespace where nspname = 'extensions') then
      create extension if not exists pg_net with schema extensions;
    else
      create extension if not exists pg_net;
    end if;
  end if;
end $$;

-- 1) um registo por dispositivo; ninguém lê nem escreve diretamente (só as funções abaixo e a função de envio)
create table if not exists public.push_subscriptions (
  id bigint generated always as identity primary key,
  user_id uuid not null references public.profiles(id) on delete cascade,
  endpoint text not null unique,
  p256dh text not null,
  auth text not null,
  agente text,
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now()
);
create index if not exists push_subscriptions_user_idx on public.push_subscriptions (user_id);
alter table public.push_subscriptions enable row level security;
revoke all on public.push_subscriptions from anon, authenticated;
grant select, delete on public.push_subscriptions to service_role;

-- 2) configuração sem segredos (os segredos ficam no Vault): interruptores das regras, endereço da função e contacto do serviço
create table if not exists public.push_config (
  chave text primary key,
  valor text not null,
  nota text
);
alter table public.push_config enable row level security;
revoke all on public.push_config from anon, authenticated;
insert into public.push_config (chave, valor, nota) values
  ('regra_lead', 'sim', 'Lead nova ou passada a outro vendedor: avisa o vendedor'),
  ('regra_docs', 'sim', 'Documentos da entrega completos: avisa a secretaria comercial'),
  ('regra_eot', 'sim', 'Indicação nova numa EOT: avisa quem a deve tratar'),
  ('funcao_url', 'https://fyieckrmdrorjoevmrhm.supabase.co/functions/v1/push', 'Endereço da função que envia os avisos'),
  ('vapid_subject', 'https://goncalopedrosapinto.github.io/CRM/', 'Contacto do servidor que os serviços de push veem (https ou mailto)')
on conflict (chave) do nothing;

-- 3) segredo partilhado entre a base e a função: criado aqui, dentro do Vault, e lido só por quem corre como servidor
do $$ begin
  if not exists (select 1 from vault.secrets where name = 'push_hook_secret') then
    perform vault.create_secret(replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', ''), 'push_hook_secret',
      'Segredo partilhado entre a base de dados e a função push');
  end if;
end $$;

-- 4) o dispositivo da pessoa que tem a sessão aberta (chamado pela plataforma ao ligar os alertas e a cada arranque)
create or replace function public.push_registar(p_endpoint text, p_p256dh text, p_auth text, p_agente text default null)
returns void language plpgsql security definer set search_path = public as $$
declare v_uid uuid := auth.uid();
begin
  if v_uid is null then raise exception 'Sem sessão' using errcode = '42501'; end if;
  if coalesce(public.meu_role(), 'pendente') not in ('admin', 'vendedor', 'secretario', 'assessor', 'financeiro') then
    raise exception 'Sem permissão' using errcode = '42501';
  end if;
  if p_endpoint is null or p_endpoint !~ '^https://[^[:space:]]+$' or length(p_endpoint) not between 20 and 1000
     or length(coalesce(p_p256dh, '')) not between 80 and 100 or length(coalesce(p_auth, '')) not between 16 and 40 then
    raise exception 'Subscrição inválida' using errcode = '22023';
  end if;
  -- o mesmo dispositivo passa para a conta de quem entrou agora (mudar de conta no mesmo telemóvel não deixa alertas na antiga)
  insert into public.push_subscriptions (user_id, endpoint, p256dh, auth, agente)
  values (v_uid, p_endpoint, p_p256dh, p_auth, left(p_agente, 300))
  on conflict (endpoint) do update
    set user_id = excluded.user_id, p256dh = excluded.p256dh, auth = excluded.auth, agente = excluded.agente, atualizado_em = now();
  -- no máximo 10 dispositivos por pessoa: os mais antigos saem
  delete from public.push_subscriptions
   where user_id = v_uid and id not in (select id from public.push_subscriptions where user_id = v_uid order by atualizado_em desc, id desc limit 10);
end $$;
revoke all on function public.push_registar(text, text, text, text) from public, anon;
grant execute on function public.push_registar(text, text, text, text) to authenticated;

-- 5) desligar este dispositivo (ao «Sair» e ao desligar os alertas): só apaga o que é da própria pessoa
create or replace function public.push_remover(p_endpoint text) returns void
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then raise exception 'Sem sessão' using errcode = '42501'; end if;
  delete from public.push_subscriptions where endpoint = p_endpoint and user_id = auth.uid();
end $$;
revoke all on function public.push_remover(text) from public, anon;
grant execute on function public.push_remover(text) to authenticated;

-- 6) o que a app precisa de saber para ligar os alertas: a chave pública do serviço (vazia até correr push_iniciar())
--    e se a regra das EOTs está ligada (nesse caso a app deixa o aviso das EOTs ao push, em vez de o mostrar também ela)
create or replace function public.push_estado() returns jsonb
language sql stable security definer set search_path = public as $$
  select jsonb_build_object(
    'chave', (select valor from public.push_config where chave = 'vapid_public'),
    'eot', coalesce((select valor = 'sim' from public.push_config where chave = 'regra_eot'), false))
$$;
revoke all on function public.push_estado() from public, anon;
grant execute on function public.push_estado() to authenticated;

-- 7) só para a função de envio (corre como servidor): lê os segredos e guarda a chave privada que ela própria gera
create or replace function public.push_segredos() returns jsonb
language sql stable security definer set search_path = public as $$
  select jsonb_build_object(
    'hook', (select decrypted_secret from vault.decrypted_secrets where name = 'push_hook_secret'),
    'vapid_privada', (select decrypted_secret from vault.decrypted_secrets where name = 'push_vapid_private'),
    'vapid_publica', (select valor from public.push_config where chave = 'vapid_public'),
    'assunto', (select valor from public.push_config where chave = 'vapid_subject'))
$$;
revoke all on function public.push_segredos() from public, anon, authenticated;
grant execute on function public.push_segredos() to service_role;

-- as chaves só se criam uma vez: quem chegar depois (dois arranques ao mesmo tempo) recebe a que ficou guardada
create or replace function public.push_guardar_vapid(p_publica text, p_privada text) returns text
language plpgsql security definer set search_path = public as $$
begin
  if p_publica is null or p_privada is null or length(p_publica) <> 87 or length(p_privada) <> 43 then
    raise exception 'Chaves inválidas' using errcode = '22023';
  end if;
  if not exists (select 1 from vault.secrets where name = 'push_vapid_private') then
    begin
      perform vault.create_secret(p_privada, 'push_vapid_private', 'Chave privada VAPID dos alertas push (gerada pela função push)');
      insert into public.push_config (chave, valor, nota) values ('vapid_public', p_publica, 'Chave pública VAPID dos alertas push')
        on conflict (chave) do update set valor = excluded.valor;
    exception when unique_violation then
      null;
    end;
  end if;
  return (select valor from public.push_config where chave = 'vapid_public');
end $$;
revoke all on function public.push_guardar_vapid(text, text) from public, anon, authenticated;
grant execute on function public.push_guardar_vapid(text, text) to service_role;

-- 8) envio: avisa estas pessoas em todos os dispositivos delas. Nunca falha para quem chama (um aviso perdido não pode estragar uma gravação).
--    p_n = quantos acontecimentos este aviso junta; p_corpo_plural usa {n}: o service worker soma com o que ainda está no ecrã.
--    Teste à mão (SQL Editor):  select public.push_send(array[(select id from auth.users where email = 'o.teu@email.pt')], 'Bimby Motorrad', 'Teste de alerta', 'teste');
create or replace function public.push_send(p_users uuid[], p_titulo text, p_corpo text, p_tag text, p_n integer default 1, p_corpo_plural text default null)
returns bigint language plpgsql security definer set search_path = public as $$
declare v_users uuid[]; v_segredo text; v_url text; v_id bigint;
begin
  select array_agg(distinct s.user_id) into v_users from public.push_subscriptions s where s.user_id = any(p_users);
  if v_users is null then return null; end if;      -- ninguém tem alertas ligados: nem chama a função
  select decrypted_secret into v_segredo from vault.decrypted_secrets where name = 'push_hook_secret';
  select valor into v_url from public.push_config where chave = 'funcao_url';
  if v_segredo is null or v_url is null then raise warning 'push_send: falta o segredo ou o endereço da função'; return null; end if;
  select net.http_post(
           url := v_url,
           headers := jsonb_build_object('Content-Type', 'application/json', 'x-push-secret', v_segredo),
           body := jsonb_build_object('user_ids', to_jsonb(v_users), 't', coalesce(p_titulo, 'Bimby Motorrad'), 'b', p_corpo,
                                      'bp', p_corpo_plural, 'tag', coalesce(p_tag, 'bimby'), 'n', greatest(coalesce(p_n, 1), 1)),
           timeout_milliseconds := 8000) into v_id;
  return v_id;
exception when others then
  raise warning 'push_send falhou: %', sqlerrm;
  return null;
end $$;
revoke all on function public.push_send(uuid[], text, text, text, integer, text) from public, anon, authenticated;

-- gera as chaves do serviço dentro do Supabase (a função cria o par, guarda a privada no Vault e nunca a mostra). Corre-se uma vez,
-- depois de publicada a função «push».
create or replace function public.push_iniciar() returns bigint
language plpgsql security definer set search_path = public as $$
declare v_segredo text; v_url text; v_id bigint;
begin
  select decrypted_secret into v_segredo from vault.decrypted_secrets where name = 'push_hook_secret';
  select valor into v_url from public.push_config where chave = 'funcao_url';
  select net.http_post(url := v_url,
           headers := jsonb_build_object('Content-Type', 'application/json', 'x-push-secret', v_segredo),
           body := jsonb_build_object('acao', 'iniciar'), timeout_milliseconds := 15000) into v_id;
  return v_id;
end $$;
revoke all on function public.push_iniciar() from public, anon, authenticated;

-- 9) as regras
create or replace function public.push_regra(p_regra text) returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce((select valor = 'sim' from public.push_config where chave = 'regra_' || p_regra), false)
$$;
revoke all on function public.push_regra(text) from public, anon, authenticated;

create or replace function public.push_destinos_secretaria(p_excluir uuid) returns uuid[]
language sql stable security definer set search_path = public as $$
  select array_agg(p.id) from public.profiles p
   where (p.role = 'secretario' or 'secretaria' = any (p.areas)) and p.role not in ('pendente', 'eventos')
     and p.id is distinct from p_excluir
$$;
revoke all on function public.push_destinos_secretaria(uuid) from public, anon, authenticated;

-- 9a) lead nova no funil de um vendedor, posta por outra pessoa (uma instrução com vários negócios = um só aviso por vendedor)
create or replace function public.push_lead_novas() returns trigger
language plpgsql security definer set search_path = public as $$
declare r record;
begin
  if not public.push_regra('lead') then return null; end if;
  for r in
    select n.vendedor_id, count(*)::integer as total
      from novas n join public.profiles p on p.id = n.vendedor_id and p.role = 'vendedor'
     where n.vendedor_id is distinct from auth.uid() and n.status in ('Quente', 'Morno', 'Frio')
       and not coalesce(n.venda_direta, false) and not coalesce(n.automatricula, false)
     group by n.vendedor_id
  loop
    perform public.push_send(array[r.vendedor_id], 'Bimby Motorrad',
      case when r.total = 1 then 'Tens 1 lead nova' else 'Tens ' || r.total || ' leads novas' end, 'lead', r.total, 'Tens {n} leads novas');
  end loop;
  return null;
exception when others then
  raise warning 'push_lead_novas: %', sqlerrm;
  return null;
end $$;
revoke all on function public.push_lead_novas() from public, anon, authenticated;
drop trigger if exists push_lead_novas_trg on public.baviera_control;
create trigger push_lead_novas_trg after insert on public.baviera_control
  referencing new table as novas for each statement execute function public.push_lead_novas();

-- 9b) negócio do funil passado a outro vendedor por outra pessoa
create or replace function public.push_lead_passadas() returns trigger
language plpgsql security definer set search_path = public as $$
declare r record;
begin
  if not public.push_regra('lead') then return null; end if;
  for r in
    select n.vendedor_id, count(*)::integer as total
      from novas n join antigas o on o.id = n.id
      join public.profiles p on p.id = n.vendedor_id and p.role = 'vendedor'
     where n.vendedor_id is distinct from o.vendedor_id and n.vendedor_id is distinct from auth.uid()
       and n.status in ('Quente', 'Morno', 'Frio')
       and not coalesce(n.venda_direta, false) and not coalesce(n.automatricula, false)
     group by n.vendedor_id
  loop
    perform public.push_send(array[r.vendedor_id], 'Bimby Motorrad',
      case when r.total = 1 then 'Tens 1 lead nova' else 'Tens ' || r.total || ' leads novas' end, 'lead', r.total, 'Tens {n} leads novas');
  end loop;
  return null;
exception when others then
  raise warning 'push_lead_passadas: %', sqlerrm;
  return null;
end $$;
revoke all on function public.push_lead_passadas() from public, anon, authenticated;
drop trigger if exists push_lead_passadas_trg on public.baviera_control;
create trigger push_lead_passadas_trg after update on public.baviera_control
  referencing old table as antigas new table as novas for each statement execute function public.push_lead_passadas();

-- 9c) documentos da entrega completos: os mesmos da lista de Entregas da plataforma (ENT_DOCS_BASE e entDocsFor, no index.html;
--     o teste «pushregras» compara as duas listas). Só avisa na passagem de incompleto a completo.
create or replace function public.entrega_docs_necessarios(p_fin text, p_retoma text) returns text[]
language sql immutable as $$
  select array['CC / NIF', 'Comprovativo de morada', 'Carta de condução', 'Proposta / contrato assinado']
      || case when p_fin in ('Fint', 'Fext') then array['Documentos da financeira'] else array[]::text[] end
      || case when p_retoma = 'Sim' then array['DUA da retoma'] else array[]::text[] end
$$;
create or replace function public.entrega_docs_completos(p_docs jsonb, p_fin text, p_retoma text) returns boolean
language sql immutable as $$
  select not exists (select 1 from unnest(public.entrega_docs_necessarios(p_fin, p_retoma)) d(nome)
                      where coalesce(p_docs -> d.nome, 'false'::jsonb) is distinct from 'true'::jsonb)
$$;

create or replace function public.push_docs_completos() returns trigger
language plpgsql security definer set search_path = public as $$
declare b public.baviera_control; v_antes boolean := false; v_depois boolean;
begin
  if not public.push_regra('docs') then return null; end if;
  select * into b from public.baviera_control where id = new.negocio_id;
  if not found or b.status is distinct from 'Carteira' or coalesce(b.venda_direta, false) or coalesce(b.automatricula, false) then return null; end if;
  v_depois := public.entrega_docs_completos(new.docs, b.fin, b.retoma);
  if tg_op = 'UPDATE' then v_antes := public.entrega_docs_completos(old.docs, b.fin, b.retoma); end if;
  if v_depois and not v_antes then
    perform public.push_send(public.push_destinos_secretaria(auth.uid()), 'Bimby Motorrad', 'Há 1 negócio com os documentos completos',
      'docs', 1, 'Há {n} negócios com os documentos completos');
  end if;
  return null;
exception when others then
  raise warning 'push_docs_completos: %', sqlerrm;
  return null;
end $$;
revoke all on function public.push_docs_completos() from public, anon, authenticated;
drop trigger if exists push_docs_completos_trg on public.entregas;
create trigger push_docs_completos_trg after insert or update of docs on public.entregas
  for each row execute function public.push_docs_completos();

-- 9d) indicação nova numa EOT (as mesmas regras das notificações dentro da plataforma)
create or replace function public.push_eot_indicacao() returns trigger
language plpgsql security definer set search_path = public as $$
declare v_resp uuid; v_dest uuid[];
begin
  if not public.push_regra('eot') then return null; end if;
  if new.autor_role = 'financeiro' then
    select responsavel_id into v_resp from public.eot_contratos where contrato = new.contrato;
    select array_agg(distinct q.id) into v_dest
      from (select v_resp as id
            union select h.autor_id from public.eot_historico h
                   where h.contrato = new.contrato and h.tipo = 'comentario' and h.autor_role is distinct from 'financeiro'
            union select a.id from public.profiles a where a.role = 'admin' and v_resp is null) q
      join public.profiles p on p.id = q.id and p.role in ('admin', 'vendedor', 'secretario', 'assessor')
     where q.id is distinct from new.autor_id;
  else
    select array_agg(p.id) into v_dest from public.profiles p
     where (p.role = 'financeiro' or p.financeiro) and p.role <> 'admin' and p.id is distinct from new.autor_id;
  end if;
  perform public.push_send(v_dest, 'Bimby Motorrad', 'Tens 1 indicação nova numa EOT', 'eot', 1, 'Tens {n} indicações novas nas EOTs');
  return null;
exception when others then
  raise warning 'push_eot_indicacao: %', sqlerrm;
  return null;
end $$;
revoke all on function public.push_eot_indicacao() from public, anon, authenticated;
drop trigger if exists push_eot_indicacao_trg on public.eot_historico;
create trigger push_eot_indicacao_trg after insert on public.eot_historico
  for each row when (new.tipo = 'comentario') execute function public.push_eot_indicacao();

commit;
