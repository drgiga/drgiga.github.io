-- 29/12 (Fernando): o Silverback Termogênico (VDX01) ganhou descrição em descricoes.json; "d" faz a loja mostrar. Vai à loja na próxima publicação do painel.
UPDATE produtos SET extra=json_set(extra,'$.d',json('true')) WHERE sku='VDX01';
