-- 24/12: nome da variação no Olist ("Sabor", "Tamanho", "Cor"), guardado no produto pai. Só o painel usa.
ALTER TABLE olist_itens ADD COLUMN grade_tipo TEXT;
-- reabre os produtos com variação na próxima leitura, para o nome chegar sem esperar o dia seguinte
UPDATE olist_itens SET cat_ok=0 WHERE tipo='P';
