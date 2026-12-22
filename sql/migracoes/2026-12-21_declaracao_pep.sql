-- Baviera Control · Declaração PEP preenchida na Bimby e a lista de documentos do Bizagi (2026-12-21)
-- Corre uma vez no SQL Editor do Supabase (projeto fyieckrmdrorjoevmrhm). Pode correr duas vezes sem estragar nada.
--
-- A Declaração de Pessoa Politicamente Exposta (PEP) passa a poder ser preenchida e descarregada na Bimby. Cada PDF
-- descarregado fica guardado no negócio tal como saiu (PDF no Storage + registo), como o acordo de venda, a folha de
-- negócio e a ficha de avaliação. Só falta deixar o registo aceitar o novo tipo de documento: 'declaracao_pep'.
--
-- Nada mais muda:
--  - o que o vendedor escreve na declaração (nome, data e as quatro respostas) fica em acordos_venda.dados (chaves pep_*);
--  - os documentos NOVOS que o cliente entrega (comprovativo de sinal, fatura do sinal, contrato por assinar, ficha de
--    avaliação validada, cotação e checklist do financiamento, comprovativo de IBAN, IRS, recibos…) são carregados com
--    tipos novos em documentos_carregados, que já aceita qualquer tipo em minúsculas e sublinhados: não precisam de SQL;
--  - as permissões (vendedor do negócio e chefe) são as da tabela documentos_emitidos.

begin;

alter table public.documentos_emitidos drop constraint if exists documentos_emitidos_tipo_check;
alter table public.documentos_emitidos
  add constraint documentos_emitidos_tipo_check
  check (tipo in ('acordo_venda', 'folha_negocio', 'ficha_avaliacao', 'declaracao_pep'));

commit;
