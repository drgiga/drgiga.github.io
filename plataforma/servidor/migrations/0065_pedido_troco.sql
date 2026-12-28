-- Impressão do pedido completa (28/12): o que a mensagem do WhatsApp já dizia e o painel não recebia.
-- troco_para: dinheiro, em centavos; 0 = sem troco; NULL = o pedido não informou (pedidos antigos).
ALTER TABLE pedidos ADD COLUMN troco_para INTEGER;
-- 1 = CEP fora das faixas: o frete ainda vai ser combinado (antes aparecia "Grátis" no painel).
ALTER TABLE pedidos ADD COLUMN frete_a_confirmar INTEGER NOT NULL DEFAULT 0;
