-- Baviera Control · Reunião individual do chefe com cada vendedor (2026-12-30)
-- Corre uma vez no SQL Editor do Supabase (projeto fyieckrmdrorjoevmrhm). Pode correr duas vezes sem estragar nada.
-- Precisa da tabela reuniao_compromissos (SQL «2026-10-25_reuniao_compromissos», já corrido).
--
-- 1) reuniao_individual: uma linha por vendedor e por dia em que o chefe fez a individual, com os números desse dia
--    (para a seguinte dizer «há N dias» e «eram X vencidos»). Só o chefe lê e escreve.
-- 2) reuniao_compromissos: o vendedor passa a LER as indicações que o chefe lhe deu na individual (ponto = 'individual'),
--    e só essas. Os compromissos da reunião de equipa continuam só do chefe; o vendedor não escreve nenhum.

begin;

create table if not exists public.reuniao_individual (
  id          bigint generated always as identity primary key,
  vendedor_id uuid not null references public.profiles(id) on delete cascade,
  dia         date not null,
  resumo      jsonb not null default '{}'::jsonb,
  criado_em   timestamptz not null default now(),
  criado_por  uuid default auth.uid(),
  unique (vendedor_id, dia)
);

alter table public.reuniao_individual enable row level security;

drop policy if exists reuniao_ind_chefe on public.reuniao_individual;
create policy reuniao_ind_chefe on public.reuniao_individual
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

revoke all on public.reuniao_individual from anon;
grant select, insert, update, delete on public.reuniao_individual to authenticated;

comment on table public.reuniao_individual is 'Reuniões individuais do chefe com cada vendedor (só o chefe vê).';

drop policy if exists reuniao_comp_vendedor_individual on public.reuniao_compromissos;
create policy reuniao_comp_vendedor_individual on public.reuniao_compromissos
  for select to authenticated using (ponto = 'individual' and vendedor_id = auth.uid());

commit;
