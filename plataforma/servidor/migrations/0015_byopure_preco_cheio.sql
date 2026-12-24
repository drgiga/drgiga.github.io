-- 22/12 (Fernando): linha Byopure (com Crazyness e Dowmith) com preço cheio, para o desconto sair só por cupom.
-- O site já foi publicado assim (dados.json); aqui o banco do painel fica igual.
-- promo_local=1 = "só no site": a leitura do Olist não traz a promoção de volta, e nada é enviado ao Olist (status nulo).
-- Promoções que valiam até 22/12, para poder voltar: BYO20 34999, BYO10 24990, BYO18 7999, BYO81 11900 (centavos).
UPDATE produtos SET preco_promo=NULL, promo_local=1, promo_olist_status=NULL, promo_olist_erro=NULL
WHERE sku IN ('BYO20','BYO10','BYO18','BYO81');
-- As 5 creatinas da linha saem do "Leve mais, pague menos"; os outros produtos continuam, na mesma ordem.
UPDATE config SET valor=json_set(valor, '$.skus', (
  SELECT json_group_array(value) FROM (
    SELECT j.value FROM json_each(config.valor, '$.skus') j
    WHERE j.value NOT IN ('BYO025','BYO48','BYO024','BYO17','BYO556') ORDER BY j.key)))
WHERE chave='descontoQuantidade' AND json_type(valor, '$.skus')='array';
