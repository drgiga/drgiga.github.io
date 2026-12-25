-- 25/12 (Fernando, cartão "Mudar os cinco"): produtos que estavam em Vitaminas ou em Outros vão para a subcategoria com o nome certo.
-- Só a categoria muda. Vai à loja na próxima publicação do painel. Produto que o dono já trocou de lugar fica como ele deixou.
UPDATE produtos SET categoria='peso-picolinato-cromo' WHERE sku IN ('ATL0061','MD013') AND categoria='saude-vitaminas';
UPDATE produtos SET categoria='saude-multivitaminico' WHERE sku='ATL0103' AND categoria='saude-vitaminas';
UPDATE produtos SET categoria='saude-probioticos' WHERE sku='VIT019' AND categoria='saude-vitaminas';
UPDATE produtos SET categoria='hormonal-tribulus' WHERE sku='OR110' AND categoria='hormonal-outros';
