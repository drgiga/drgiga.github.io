-- 24/12 (Fernando): marca Vindix só nos produtos Vindix e marca Alphagenin só nos Alphagenin.
-- O Long Jack Tadapower (ALP09) era o único Alphagenin cadastrado como Vindix. Só a marca muda. Vai à loja na próxima publicação do painel.
UPDATE produtos SET marca='Alphagenin' WHERE sku='ALP09' AND marca='Vindix';
