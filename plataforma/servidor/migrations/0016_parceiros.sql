-- 22/12: parceiros (primeiro: nutricionista Samuel). O benefício é CRÉDITO NA LOJA, contado em reais (decisão do Fernando).
CREATE TABLE parceiros (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  nome TEXT NOT NULL,
  tipo TEXT NOT NULL,
  telefone TEXT,
  cupom TEXT NOT NULL UNIQUE,
  criado_em TEXT NOT NULL
);
-- Percentual com data: mudar o percentual não muda o crédito das vendas que já aconteceram.
CREATE TABLE parceiro_taxas (
  parceiro_id INTEGER NOT NULL REFERENCES parceiros(id) ON DELETE CASCADE,
  pct REAL NOT NULL CHECK (pct > 0 AND pct <= 40),
  desde TEXT NOT NULL,
  PRIMARY KEY (parceiro_id, desde)
);
CREATE TABLE parceiro_usos (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  parceiro_id INTEGER NOT NULL REFERENCES parceiros(id),
  valor INTEGER NOT NULL CHECK (valor > 0),
  nota TEXT,
  por TEXT NOT NULL,
  em TEXT NOT NULL,
  desfeito_em TEXT
);
-- Cupom que o cliente aplicou, mesmo quando o "leve mais, pague menos" deu desconto maior e o cupom não descontou.
ALTER TABLE pedidos ADD COLUMN cupom_digitado TEXT;
CREATE INDEX IF NOT EXISTS pedidos_cupom ON pedidos(cupom);
CREATE INDEX IF NOT EXISTS pedidos_cupom_digitado ON pedidos(cupom_digitado);
