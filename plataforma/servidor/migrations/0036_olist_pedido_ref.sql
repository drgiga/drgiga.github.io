-- 23/12: venda do site lançada à mão no Olist (ex.: total mudou por desconto no frete) junta pelo nº do site escrito nas
-- observações do pedido no Olist. Guarda só os números achados no texto, não o texto.
ALTER TABLE olist_pedidos ADD COLUMN obs_nums TEXT;
-- relê (pedido.obter) as vendas recentes de quem também comprou no site, para preencher os números
UPDATE olist_pedidos SET itens_ok=0 WHERE itens_ok=1 AND data >= date('now','-60 days')
  AND length(COALESCE(cliente_fone,''))>=8 AND substr(cliente_fone,-8) IN (SELECT substr(telefone,-8) FROM clientes);
