-- Baviera Control · Usadas › Stock: importar o Excel «VU - Stock VU» do DMS (2026-12-10)
-- Corre uma vez no SQL Editor do Supabase (projeto fyieckrmdrorjoevmrhm). Pode correr duas vezes sem estragar nada.
--
-- O Excel do DMS traz dados de cada usada que a Bimby ainda não guardava: VIN, cor, potência, data da matrícula
-- e tipo de compra. Ficam na própria linha do stock, só do chefe (regra da tabela: só o admin lê e escreve).
-- A vista stock_usadas_publico, que os vendedores leem, tem as colunas escritas à mão e continua igual:
-- não mostra nenhum destes campos (o tipo de compra, por exemplo, deixa adivinhar o custo de aquisição).
-- Não mexe nas motas que já existem: as colunas novas ficam vazias até a importação (ou o chefe) as preencher.

begin;
alter table public.stock_usadas add column if not exists vin text;
alter table public.stock_usadas add column if not exists cor text;
alter table public.stock_usadas add column if not exists potencia numeric;
alter table public.stock_usadas add column if not exists data_matricula date;
alter table public.stock_usadas add column if not exists tipo_compra text;
commit;
