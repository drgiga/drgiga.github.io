-- 22/12: o banco grátis (5 milhões de linhas lidas por dia) estourou com a carga dos clientes do Olist.
-- Índices para a próxima consulta ler poucas linhas, e prioridade da ficha calculada uma vez só.
CREATE INDEX IF NOT EXISTS olist_pedidos_pend ON olist_pedidos(itens_ok, data);
ALTER TABLE olist_contatos ADD COLUMN prioridade INTEGER NOT NULL DEFAULT 0;
CREATE INDEX IF NOT EXISTS olist_contatos_pend ON olist_contatos(detalhe_ok, prioridade);
