-- 22/12: código de barras (GTIN), preço/custo e categoria de cada item do Olist (só leitura), para o leitor e a busca do painel
ALTER TABLE olist_itens ADD COLUMN gtin TEXT;
ALTER TABLE olist_itens ADD COLUMN categoria TEXT;
ALTER TABLE olist_itens ADD COLUMN preco INTEGER;
ALTER TABLE olist_itens ADD COLUMN custo INTEGER;
ALTER TABLE olist_itens ADD COLUMN custo_medio INTEGER;
ALTER TABLE olist_itens ADD COLUMN cat_ok INTEGER NOT NULL DEFAULT 0;
CREATE INDEX IF NOT EXISTS olist_itens_gtin ON olist_itens(gtin);
