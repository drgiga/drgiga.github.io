-- Preço e custo sem depender do Olist (Fernando, 28/12). custo_local = custo definido no painel, em centavos (NULL = segue o Olist).
-- O preço já tinha a coluna dele: preco_local (0017).
ALTER TABLE produtos ADD COLUMN custo_local INTEGER;
