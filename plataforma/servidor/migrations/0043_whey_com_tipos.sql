-- 24/12 (Fernando, cartão "Sim, organizar assim"): em Proteínas, Concentrado, Isolado/Hidrolisado, 3W e Salgado passam a ser TIPOS de Whey Protein
-- (campo "grupo"), e Zero Lactose vira característica do produto (campo "marca"), que vale junto com qualquer tipo.
-- Preço, estoque, nome e Olist não mudam; as chaves antigas continuam (links enviados abrem). Vai à loja na próxima publicação do painel.
-- Cada linha só muda o que ainda está como em 24/12: produto que o dono já trocou de lugar fica como ele deixou.

-- 1) categorias: ordem nova, tipos dentro do whey e a marca
UPDATE categorias SET ordem=ordem+100 WHERE pai='proteinas' AND EXISTS (SELECT 1 FROM categorias WHERE pai='proteinas' AND chave='proteinas-whey');
INSERT OR IGNORE INTO categorias (chave, nome, pai, ordem, visivel, extra, atualizado_em)
SELECT 'proteinas-3w', '3W', 'proteinas', 3, 1, '{"chave":"proteinas-3w","rotulo":"3W","grupo":"proteinas-whey"}', atualizado_em FROM categorias WHERE pai='proteinas' AND chave='proteinas-whey';
INSERT OR IGNORE INTO categorias (chave, nome, pai, ordem, visivel, extra, atualizado_em)
SELECT 'proteinas-whey-salgado', 'Salgado', 'proteinas', 4, 1, '{"chave":"proteinas-whey-salgado","rotulo":"Salgado","grupo":"proteinas-whey"}', atualizado_em FROM categorias WHERE pai='proteinas' AND chave='proteinas-whey';
UPDATE categorias SET ordem=0, extra=json_set(extra,'$.textoTipos','Tipo de whey') WHERE pai='proteinas' AND chave='proteinas-whey';
UPDATE categorias SET ordem=1, extra=json_set(extra,'$.grupo','proteinas-whey') WHERE pai='proteinas' AND chave='proteinas-concentrado' AND EXISTS (SELECT 1 FROM categorias WHERE pai='proteinas' AND chave='proteinas-whey');
UPDATE categorias SET ordem=2, extra=json_set(extra,'$.grupo','proteinas-whey') WHERE pai='proteinas' AND chave='proteinas-isolado-hidrolisado' AND EXISTS (SELECT 1 FROM categorias WHERE pai='proteinas' AND chave='proteinas-whey');
UPDATE categorias SET ordem=5 WHERE pai='proteinas' AND chave='proteinas-blends';
UPDATE categorias SET ordem=6, nome='Proteína da Carne' WHERE pai='proteinas' AND chave='proteinas-carne';
UPDATE categorias SET ordem=7 WHERE pai='proteinas' AND chave='proteinas-hipercalorico';
UPDATE categorias SET ordem=8, extra=json_set(extra,'$.marca',json('true')) WHERE pai='proteinas' AND chave='proteinas-zero-lactose';

-- 2) objetivos: as chaves novas entram onde os mesmos produtos já estavam, para ninguém mudar de objetivo.
--    O MD005 sai de Concentrado para Isolado (que é Emagrecimento), então o objetivo dele fica fixado em Ganho de Massa. Antes do passo 3, que troca a categoria dele.
UPDATE config SET valor=REPLACE(REPLACE(valor,'"proteinas-concentrado"','"proteinas-concentrado","proteinas-3w","proteinas-whey-salgado"'),'"proteinas-zero-lactose"','"proteinas-carne","proteinas-zero-lactose"')
WHERE chave='objetivos' AND valor NOT LIKE '%"proteinas-3w"%' AND EXISTS (SELECT 1 FROM categorias WHERE chave='proteinas-3w');
UPDATE config SET valor=json_insert(valor,'$.incluirManual."massa-muscular"[#]',(SELECT id FROM produtos WHERE sku='MD005'),'$.excluirManual.emagrecimento[#]',(SELECT id FROM produtos WHERE sku='MD005'))
WHERE chave='curadoriaObjetivos' AND EXISTS (SELECT 1 FROM produtos WHERE sku='MD005' AND categoria='proteinas-concentrado');

-- 3) zero lactose vira característica (as 3 proteínas da carne já apareciam nos dois lugares; agora a categoria delas é a carne)
UPDATE config SET valor=json_patch(valor,(SELECT json_group_object(sku,json('["proteinas-zero-lactose"]')) FROM produtos WHERE categoria='proteinas-zero-lactose' OR (sku='ATL028' AND categoria='proteinas-blends')))
WHERE chave='subcategoriasExtrasPorSku' AND EXISTS (SELECT 1 FROM produtos WHERE categoria='proteinas-zero-lactose');
UPDATE produtos SET categoria='proteinas-carne' WHERE sku IN ('NM0321','BYO04','BYO37') AND categoria='proteinas-zero-lactose';
UPDATE produtos SET categoria='proteinas-isolado-hidrolisado' WHERE sku IN ('ATL009','BYO20','BYO02','BYO10','BYO01') AND categoria='proteinas-zero-lactose';

-- 4) o tipo de cada whey (o mesmo que ele decidiu para o Olist em 22/12)
UPDATE produtos SET categoria='proteinas-isolado-hidrolisado' WHERE sku='MD005' AND categoria='proteinas-concentrado';
UPDATE produtos SET categoria='proteinas-3w' WHERE sku IN ('ATL002','ATL019','ADP008') AND categoria='proteinas-whey';
UPDATE produtos SET categoria='proteinas-whey-salgado' WHERE sku='BYO81' AND categoria='proteinas-whey';
UPDATE produtos SET categoria='proteinas-concentrado' WHERE sku IN ('ADP014','DUX010','MAX001','MAX002','NUT001','NUT008','NUT009','BYO91','SHK012','VDX03','CZN01','CZN02','UND01','MD001','MD006','UNVG04') AND categoria='proteinas-whey';
UPDATE produtos SET categoria='proteinas-blends' WHERE sku IN ('UND14','UND124') AND categoria='proteinas-whey';
