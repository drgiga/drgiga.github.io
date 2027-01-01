-- Avaliações de clientes (Fernando, 27/12): só quem comprou avalia, pelo link do pedido; a loja aprova antes de aparecer.
-- A foto fica no banco (e não no repositório, que é público) porque só pode ser vista depois de aprovada.
CREATE TABLE avaliacoes (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  pedido_id TEXT NOT NULL REFERENCES pedidos(id) ON DELETE CASCADE,
  produto_id INTEGER NOT NULL,
  variacao TEXT,
  nota INTEGER NOT NULL CHECK (nota BETWEEN 1 AND 5),
  comentario TEXT,
  nome TEXT NOT NULL,                       -- como aparece na loja: "Mariana C."
  situacao TEXT NOT NULL DEFAULT 'pendente' CHECK (situacao IN ('pendente','aprovada','recusada')),
  resposta TEXT,
  criado_em TEXT NOT NULL, decidido_em TEXT,
  UNIQUE (pedido_id, produto_id)            -- uma avaliação por produto em cada pedido
);
CREATE INDEX avaliacoes_loja ON avaliacoes(situacao, produto_id);
CREATE TABLE avaliacao_fotos (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  avaliacao_id INTEGER NOT NULL REFERENCES avaliacoes(id) ON DELETE CASCADE,
  tipo TEXT NOT NULL, dados TEXT NOT NULL   -- base64
);
CREATE INDEX avaliacao_fotos_de ON avaliacao_fotos(avaliacao_id);
-- Pedidos em que a loja já mandou o link (para não pedir duas vezes)
CREATE TABLE avaliacao_pedidos (pedido_id TEXT PRIMARY KEY REFERENCES pedidos(id) ON DELETE CASCADE, em TEXT NOT NULL, por TEXT NOT NULL);
CREATE TABLE avaliacao_regras (id INTEGER PRIMARY KEY CHECK (id=1), valor TEXT NOT NULL, atualizado_em TEXT NOT NULL);
