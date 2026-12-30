-- 28/12: quando a pessoa respondeu à caixinha de promoções na página do clube pela última vez. Repetir o cadastro muda a resposta sem
-- mudar aceite_em (aceite das regras). Serve para saber qual vale: a resposta do clube ou a da janela de desconto (src/clube.ts).
ALTER TABLE clube_membros ADD COLUMN promo_dito_em TEXT;
