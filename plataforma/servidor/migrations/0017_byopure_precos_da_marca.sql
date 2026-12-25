-- 22/12 (Fernando, regra da marca): linha Byopure com o preço cheio do site oficial (www.byopure.com.br).
-- O site já foi publicado assim (dados.json, commit 6c44423); aqui o banco do painel fica igual.
-- preco_local=1 = preço "só no site": a leitura do Olist não troca o preço normal. Nada é enviado ao Olist.
-- Valores em centavos; o comentário de cada linha é o preço anterior, para poder voltar.
ALTER TABLE produtos ADD COLUMN preco_local INTEGER NOT NULL DEFAULT 0;
UPDATE produtos SET preco=29990, preco_local=1 WHERE sku='BYO04'; -- antes 19987
UPDATE produtos SET preco=11990, preco_local=1 WHERE sku='BYO025'; -- antes 7999
UPDATE produtos SET preco=14990, preco_local=1 WHERE sku='BYO024'; -- antes 11900
UPDATE produtos SET preco=20990, preco_local=1 WHERE sku='BYO17'; -- antes 14900
UPDATE produtos SET preco=31990, preco_local=1 WHERE sku='BYO10'; -- antes 30390
UPDATE produtos SET preco=14990, preco_local=1 WHERE sku='BYO556'; -- antes 10979
UPDATE produtos SET preco=41990, preco_local=1 WHERE sku='BYO20'; -- antes 39990
UPDATE produtos SET preco=11990, preco_local=1 WHERE sku='BYO021'; -- antes 11999
UPDATE produtos SET preco=7990, preco_local=1 WHERE sku='BYO030'; -- antes 6999
UPDATE produtos SET preco=9990, preco_local=1 WHERE sku='BYO30'; -- antes 4990
UPDATE produtos SET preco=8500, preco_local=1 WHERE sku='BYO19'; -- antes 6999
UPDATE produtos SET preco=9490, preco_local=1 WHERE sku='BYO41'; -- antes 8999
UPDATE produtos SET preco=12990, preco_local=1 WHERE sku='BYO18'; -- antes 10999
UPDATE produtos SET preco=11990, preco_local=1 WHERE sku='BYO027'; -- antes 10979
UPDATE produtos SET preco=4990, preco_local=1 WHERE sku='BYO42'; -- antes 4400
UPDATE produtos SET preco=5990, preco_local=1 WHERE sku='BYO32'; -- antes 4499
UPDATE produtos SET preco=14990, preco_local=1 WHERE sku='BYO023'; -- antes 13900
UPDATE produtos SET preco=12990, preco_local=1 WHERE sku='CZN-02'; -- antes 9500
UPDATE produtos SET preco=14990, preco_local=1 WHERE sku='BYO026'; -- antes 11999
UPDATE produtos SET preco=11990, preco_local=1 WHERE sku='BYO001'; -- antes 7999
UPDATE produtos SET preco=8990, preco_local=1 WHERE sku='BYO03'; -- antes 6999
UPDATE produtos SET preco=4990, preco_local=1 WHERE sku='BYO011'; -- antes 3900
UPDATE produtos SET preco=4990, preco_local=1 WHERE sku='BYO39'; -- antes 3999
UPDATE produtos SET preco=14990, preco_local=1 WHERE sku='BYO07'; -- antes 12000
UPDATE produtos SET preco=11990, preco_local=1 WHERE sku='BYO145'; -- antes 7999
UPDATE produtos SET preco=9990, preco_local=1 WHERE sku='BYO46'; -- antes 8900
UPDATE produtos SET preco=9990, preco_local=1 WHERE sku='BYO028'; -- antes 7989
UPDATE produtos SET preco=9990, preco_local=1 WHERE sku='BYO012'; -- antes 5999
UPDATE produtos SET preco=5990, preco_local=1 WHERE sku='BYO013'; -- antes 4090
UPDATE produtos SET preco=8990, preco_local=1 WHERE sku='BYO020'; -- antes 7950
UPDATE produtos SET preco=19990, preco_local=1 WHERE sku='BYO11'; -- antes 14999
UPDATE produtos SET preco=14990, preco_local=1 WHERE sku='BYO81'; -- antes 14990
