-- 23/12 (Fernando aprovou a imagem): Pedidos do painel mostra as vendas do Olist com a origem (pedido de venda ou PDV).
-- A API v2 não diz a origem; a v3 diz (origemPedido 0 = pedido de venda, 1 = PDV) e traz a hora da venda. Só leitura.
CREATE TABLE IF NOT EXISTS olist_pedido_origem (
  olist_id INTEGER PRIMARY KEY,
  numero TEXT,
  origem INTEGER,              -- 0 pedido de venda, 1 PDV
  ecommerce TEXT,              -- nº do pedido no e-commerce, quando houver (liga com o pedido do site)
  criado TEXT,                 -- data e hora da venda no Olist
  em TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS olist_pedido_origem_numero ON olist_pedido_origem(numero);
