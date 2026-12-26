-- Aviso no celular (26/12): aparelhos que recebem e pedidos já avisados. O endereço do aparelho não entra na cópia de segurança.
CREATE TABLE avisos_aparelhos (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  admin_id INTEGER NOT NULL,
  endereco TEXT NOT NULL UNIQUE,
  p256dh TEXT NOT NULL,
  auth TEXT NOT NULL,
  nome TEXT NOT NULL,
  criado_em TEXT NOT NULL,
  ultimo_em TEXT,
  erro TEXT
);
-- Um aviso por pedido. faltam = aparelhos que ainda não receberam; tentar_em = quando tentar de novo.
CREATE TABLE avisos_pedidos (
  pedido_id TEXT PRIMARY KEY,
  tipo TEXT NOT NULL,
  em TEXT NOT NULL,
  tentativas INTEGER NOT NULL DEFAULT 1,
  faltam TEXT,
  tentar_em TEXT
);
CREATE INDEX avisos_pedidos_tentar ON avisos_pedidos(tentar_em) WHERE tentar_em IS NOT NULL;
