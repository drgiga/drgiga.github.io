-- 22/12 (Fernando): novo preço cheio em 9 produtos da linha Byopure, igual ao site já publicado (dados.json, commit 1581c60).
-- preco_local=1 (coluna da 0017) = preço "só no site": a leitura do Olist não troca. Nada é enviado ao Olist.
-- BYO41 (Glutamina) fica acima do preço do site da marca: exceção decidida pelo Fernando.
-- Valores em centavos; o comentário de cada linha é o preço anterior, para poder voltar.
UPDATE produtos SET preco=850, preco_local=1 WHERE sku='BYO28'; -- antes 800
UPDATE produtos SET preco=14299, preco_local=1 WHERE sku='CZN01'; -- antes 12999
UPDATE produtos SET preco=1750, preco_local=1 WHERE sku='BYO37'; -- antes 1500
UPDATE produtos SET preco=950, preco_local=1 WHERE sku='BYO74'; -- antes 800
UPDATE produtos SET preco=9590, preco_local=1 WHERE sku='BYO48'; -- antes 7999
UPDATE produtos SET preco=14690, preco_local=1 WHERE sku='BYO47'; -- antes 11999
UPDATE produtos SET preco=23390, preco_local=1 WHERE sku='CZN02'; -- antes 18999
UPDATE produtos SET preco=6990, preco_local=1 WHERE sku='DWT01'; -- antes 5500
UPDATE produtos SET preco=9890, preco_local=1 WHERE sku='BYO41'; -- antes 9490
