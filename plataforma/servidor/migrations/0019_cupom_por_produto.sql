-- 22/12: cupom que vale só em alguns produtos (nutricionistas). O pedido guarda quanto foi pago nos produtos que o cupom cobre,
-- na hora da compra: é a base do crédito do parceiro. Nulo = pedido anterior (conta o pedido inteiro); 0 = nada da lista no carrinho.
ALTER TABLE pedidos ADD COLUMN base_cupom INTEGER;
