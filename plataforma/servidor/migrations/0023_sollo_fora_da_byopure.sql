-- 22/12 (Fernando): produto da marca Sollo não é Byopure. A Maca Peruana Negra (SOL013) era o único Sollo cadastrado como Byopure.
-- Nome, marca e descrição iguais ao site já publicado; preço, estoque, foto e categoria não mudam. Não vai para o Olist.
UPDATE produtos SET nome='Maca Peruana Negra 120 Capsulas / Sollo', marca='Sollo', descricao_html=REPLACE(descricao_html, 'Cápsulas Byopure', 'Cápsulas Sollo') WHERE sku='SOL013';
-- sai dos descontos de parceiro: padrão dos próximos cadastros e cupom que já tenha sido salvo
UPDATE parceiro_padrao SET valor=json_remove(json_set(valor, '$.skus', json((SELECT json_group_array(s.value) FROM json_each(parceiro_padrao.valor, '$.skus') s WHERE s.value <> 'SOL013'))), '$.pcts.SOL013')
WHERE json_type(valor, '$.skus')='array' AND valor LIKE '%"SOL013"%';
UPDATE config SET valor=(SELECT json_group_array(json(CASE WHEN json_type(c.value, '$.skus')='array'
  THEN json_remove(json_set(c.value, '$.skus', json((SELECT json_group_array(s.value) FROM json_each(c.value, '$.skus') s WHERE s.value <> 'SOL013'))), '$.pcts.SOL013') ELSE c.value END)) FROM json_each(config.valor) c)
WHERE chave='cupons' AND valor LIKE '%"SOL013"%';
