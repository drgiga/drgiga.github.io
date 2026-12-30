-- 25/12 (Fernando, resposta ao relatório dos produtos sem marca). Preço, estoque, nome e sabores não mudam. Vai à loja na próxima publicação do painel.
-- Cada linha só muda o que ainda está em branco: produto que o dono já arrumou fica como ele deixou.
-- 1) marca: as creatinas BornToDisrupt de 150 g e 300 g são da Under Labz (está no rótulo; cada uma segue como produto simples) e o Jack3d é da USP Labs.
UPDATE produtos SET marca='Under Labz' WHERE sku IN ('BTD001','UND521') AND COALESCE(marca,'')='';
UPDATE produtos SET marca='USP Labs' WHERE sku='JK01' AND COALESCE(marca,'')='';
UPDATE produtos SET marca='Empire Labz' WHERE sku='DRG004' AND COALESCE(marca,'')='';
-- 2) Vitamina Ioi em Termogênico e Whey Level Up em Concentradas (como no Olist), os dois ESCONDIDOS na loja.
--    Eles já não apareciam por estarem sem categoria ("pc"). Com categoria, quem esconde passa a ser o "Mostrar na loja" desligado.
UPDATE produtos SET ativo=0, categoria='peso-termogenico', extra=json_set(extra,'$.pc',json('false')) WHERE sku='DRG004' AND categoria='outros';
UPDATE produtos SET ativo=0, categoria='proteinas-concentrado', extra=json_set(extra,'$.pc',json('false')) WHERE sku='LEV01' AND categoria='outros';
