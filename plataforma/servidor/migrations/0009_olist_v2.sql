-- 22/12: leitura do estoque do Olist pela API v2 (token), enquanto o aplicativo da API v3 não sai.
-- Guarda o que o Olist tem; a loja só muda quando o Fernando confere e aplica (ou liga o automático).
CREATE TABLE olist_itens (
  olist_id INTEGER PRIMARY KEY,
  codigo TEXT,                 -- SKU no Olist
  nome TEXT,
  tipo TEXT,                   -- N normal, P pai (tem variações), V variação
  pai_id INTEGER,              -- variação: id do pai
  grade TEXT,                  -- variação: valores da grade ("Chocolate")
  saldo INTEGER,
  reservado INTEGER,
  saldo_em TEXT,               -- quando o saldo foi lido
  detalhe_ok INTEGER NOT NULL DEFAULT 0,
  lido_em TEXT NOT NULL
);
CREATE INDEX olist_itens_codigo ON olist_itens(codigo);
CREATE INDEX olist_itens_pai ON olist_itens(pai_id);
