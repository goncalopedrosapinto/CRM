-- Nome e NIF da empresa no negócio (pedido de 30/12/2026).
-- Quando o perfil é «Empresa», «Cliente», «NIF» e «CC» são da pessoa; quem compra vai nestas duas colunas.
-- Só acrescenta: não mexe em nenhum negócio. Pode correr duas vezes.
begin;

alter table public.baviera_control add column if not exists empresa_nome text;
alter table public.baviera_control add column if not exists empresa_nif  text;

-- A vista da secretaria passa a mostrar também a empresa (as colunas novas têm de ir no fim).
create or replace view public.negocios_secretaria as
  select id, status, type, vendedor_id, id_cliente, nif, morada, email, contacto, model, version,
         mat, chas, enc, col_298, mes1, neg, dmat, biz, fin, retoma, retoma_modelo, retoma_mat,
         pvp, gar, gar_periodo, venda_direta, automatricula, obs, empresa_nome, empresa_nif
    from public.baviera_control
   where status = any (array['Retail','Carteira'])
     and (public.meu_role() = 'admin' or public.is_secretaria());

commit;
