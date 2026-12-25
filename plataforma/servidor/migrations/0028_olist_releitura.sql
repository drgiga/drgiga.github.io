-- 22/12: releitura do estoque do Olist em rodízio (a lista de "o que mudou" do Olist volta vazia nesta conta).
-- Índice para achar os saldos lidos há mais tempo sem varrer a tabela a cada minuto.
CREATE INDEX IF NOT EXISTS olist_itens_saldo_em ON olist_itens(saldo_em);
