-- 24/12 (Fernando, cartão "Tirar no site e no Olist"): os 4 Alphagenin que terminavam em "/ Alphagenin / Vindix" ficam só com "/ Alphagenin".
-- Só o nome muda. Vai à loja na próxima publicação do painel; o SKU continua no endereço, então os links antigos abrem o mesmo produto.
UPDATE produtos SET nome=REPLACE(nome, ' / Alphagenin / Vindix', ' / Alphagenin')
WHERE sku IN ('ALP01','ALP02','ALP03','ALP04') AND nome LIKE '% / Alphagenin / Vindix';
