-- Estoque entre painel e Olist (regra final do Fernando, 20/12):
-- sincroniza nos dois sentidos; ao ajustar no painel ele pode marcar "só no site" (não vai para o Olist).
-- "Só no site" vira um AJUSTE LOCAL que se mantém por cima do número do Olist:
--   estoque da loja = estoque do Olist + ajuste_local + ajustes do painel ainda não enviados.
-- Ex.: Olist 10, ele deixa 6 no site (ajuste -4); vende 1 na loja física (Olist 9) -> site 5.

ALTER TABLE produtos ADD COLUMN ajuste_local INTEGER NOT NULL DEFAULT 0;
ALTER TABLE produtos ADD COLUMN olist_estoque INTEGER;        -- último número lido do Olist
ALTER TABLE produtos ADD COLUMN olist_custo INTEGER;          -- custo (centavos), para entrada de estoque no Olist
-- Promoção segue a mesma regra (Fernando, 20/12): dois sentidos; "só no site" = promo_local=1 (o Olist não sobrescreve).
ALTER TABLE produtos ADD COLUMN promo_local INTEGER NOT NULL DEFAULT 0;
ALTER TABLE produtos ADD COLUMN promo_olist_status TEXT;      -- NULL | pendente | enviado | erro
ALTER TABLE produtos ADD COLUMN promo_olist_erro TEXT;
ALTER TABLE variacoes ADD COLUMN ajuste_local INTEGER NOT NULL DEFAULT 0;
ALTER TABLE variacoes ADD COLUMN olist_estoque INTEGER;
ALTER TABLE variacoes ADD COLUMN olist_custo INTEGER;

CREATE TABLE movimentos_estoque (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  produto_id INTEGER NOT NULL,
  rotulo TEXT,                          -- sabor (NULL = produto sem variação)
  tipo TEXT NOT NULL CHECK (tipo IN ('E','S','B','O')), -- entrada, saída, balanço (como o Fernando escolheu), O = veio do Olist
  quantidade INTEGER NOT NULL CHECK (quantidade >= 0),
  delta INTEGER NOT NULL,               -- efeito no estoque (+/-)
  antes INTEGER, depois INTEGER,
  motivo TEXT, por TEXT NOT NULL, em TEXT NOT NULL,
  olist_status TEXT NOT NULL,           -- pendente | enviado | erro | so_site | do_olist | sem_olist (antes de conectar o Olist: só na loja)
  olist_erro TEXT, enviado_em TEXT
);
CREATE INDEX movimentos_produto ON movimentos_estoque(produto_id, rotulo);
CREATE INDEX movimentos_status ON movimentos_estoque(olist_status);
