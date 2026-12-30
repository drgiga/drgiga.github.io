-- Avise-me quando chegar (27/12): pedidos de aviso feitos na loja. rotulo vazio = o produto inteiro.
-- estado: esperando (sem estoque) | chegou (voltou, falta a loja avisar) | avisado. Cancelar apaga a linha.
CREATE TABLE avise_pedidos (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  produto_id INTEGER NOT NULL,
  rotulo TEXT NOT NULL DEFAULT '',
  email TEXT,
  telefone TEXT,
  token TEXT NOT NULL UNIQUE,
  estado TEXT NOT NULL DEFAULT 'esperando',
  criado_em TEXT NOT NULL,
  chegou_em TEXT,
  tentar_em TEXT,
  tentativas INTEGER NOT NULL DEFAULT 0,
  avisado_em TEXT,
  canal TEXT
);
CREATE INDEX avise_estado ON avise_pedidos(estado, produto_id, rotulo);
