-- 24/12: nome digitado no pedido. O cadastro do cliente não muda por um pedido; a tela Pedidos mostra este.
ALTER TABLE pedidos ADD COLUMN nome_pedido TEXT;
