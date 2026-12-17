-- Baviera Control · Ficha de Avaliação Usados, só nos negócios com retoma (2026-12-17)
-- Corre uma vez no SQL Editor do Supabase (projeto fyieckrmdrorjoevmrhm). Pode correr duas vezes sem estragar nada.
--
-- Cada Ficha de Avaliação descarregada fica guardada no negócio tal como saiu (PDF no Storage + registo), como o
-- acordo de venda e a folha de negócio. Só falta deixar o registo aceitar o novo tipo de documento: 'ficha_avaliacao'.
-- Nada mais muda: o que o vendedor escreve na ficha fica em acordos_venda.dados (chaves fa_*), e as permissões
-- (vendedor do negócio e chefe) são as da tabela documentos_emitidos.

begin;

alter table public.documentos_emitidos drop constraint if exists documentos_emitidos_tipo_check;
alter table public.documentos_emitidos
  add constraint documentos_emitidos_tipo_check check (tipo in ('acordo_venda', 'folha_negocio', 'ficha_avaliacao'));

commit;
