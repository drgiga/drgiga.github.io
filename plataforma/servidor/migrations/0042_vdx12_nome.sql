-- 24/12 (Fernando, cartão "Corrigir no site e no Olist"): erro de digitação no nome do Moro Slim Lipo Day (VDX12), "Vindx" vira "Vindix".
-- Só o nome muda. Vai à loja na próxima publicação do painel; o SKU continua no endereço, então o link antigo abre o mesmo produto.
UPDATE produtos SET nome=REPLACE(nome, ' / Vindx', ' / Vindix')
WHERE sku='VDX12' AND nome LIKE '% / Vindx';
