-- 22/12: pedido de teste (Fernando testa o ambiente): fica fora de vendas, relatórios e clientes, e pode ser apagado.
ALTER TABLE pedidos ADD COLUMN teste INTEGER NOT NULL DEFAULT 0;
