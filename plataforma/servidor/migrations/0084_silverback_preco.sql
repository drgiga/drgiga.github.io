-- 29/12 (Fernando: "Coloca o mesmo preço do Olist"): Silverback Termogênico (VDX01) de R$ 119,99 para R$ 119,90. Só na loja; nada vai ao Olist.
-- Só troca se ainda estiver no preço antigo. preco_local não muda. Vai à loja na próxima publicação do painel. Para voltar: 11999.
UPDATE produtos SET preco=11990 WHERE sku='VDX01' AND preco=11999;
