-- Auditoria 21/12: o mesmo pedido enviado duas vezes (clique duplo, internet que cai e o celular reenvia)
-- não pode criar dois pedidos nem reservar o estoque duas vezes. O site manda uma chave por tentativa de compra
-- (cabeçalho Idempotency-Key); a chave entra no mesmo lote do pedido, então o banco garante que só um passa.
CREATE TABLE pedido_chaves (
  chave TEXT PRIMARY KEY,
  pedido_id TEXT NOT NULL REFERENCES pedidos(id) ON DELETE CASCADE,
  resposta TEXT,                        -- JSON devolvido na 1ª vez (repetido devolve o mesmo)
  criado_em TEXT NOT NULL
);

-- Número do pedido sem disputa: contador incrementado numa única instrução (UPDATE ... RETURNING é atômico).
-- Antes: SELECT MAX(numero)+1 e depois INSERT; dois pedidos ao mesmo tempo pegavam o mesmo número.
CREATE TABLE contadores (nome TEXT PRIMARY KEY, valor INTEGER NOT NULL);
INSERT INTO contadores (nome, valor) SELECT 'pedido', COALESCE(MAX(numero), 1000) FROM pedidos;
