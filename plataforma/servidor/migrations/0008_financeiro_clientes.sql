-- Financeiro e Clientes reais no painel (22/12).
-- recebimentos: cada pagamento registrado no painel (parcial ou total). Desfazer não apaga: marca desfeito_em (histórico).
CREATE TABLE recebimentos (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  pedido_id TEXT NOT NULL REFERENCES pedidos(id),
  valor INTEGER NOT NULL CHECK (valor > 0),
  forma TEXT NOT NULL,
  parcelas INTEGER,
  conta TEXT,
  recebido_em TEXT NOT NULL,
  obs TEXT,
  liquido INTEGER,
  por TEXT NOT NULL,
  criado_em TEXT NOT NULL,
  desfeito_em TEXT,
  desfeito_por TEXT
);
CREATE INDEX recebimentos_pedido ON recebimentos(pedido_id);
-- data combinada com o cliente para pagar (fiado / a prazo)
ALTER TABLE pedidos ADD COLUMN vence_em TEXT;
-- preferências e listas do painel (listas de clientes, marcadores, taxas, contas): JSON por chave
CREATE TABLE painel_estado (
  chave TEXT PRIMARY KEY,
  valor TEXT NOT NULL,
  atualizado_em TEXT NOT NULL,
  por TEXT NOT NULL
);
