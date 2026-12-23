-- 23/12: fila dos pedidos do site para o Olist (escrita DESLIGADA até o teste e o ok do Fernando).
-- Um pedido = uma linha (chave primária): não tem como entrar duas vezes. ref = número de ligação que vai no pedido do
-- Olist (numeroPedidoEcommerce); é por ele que se descobre se o pedido já chegou lá antes de mandar de novo.
CREATE TABLE IF NOT EXISTS olist_envios (
  pedido_id TEXT PRIMARY KEY REFERENCES pedidos(id) ON DELETE CASCADE,
  ref TEXT NOT NULL UNIQUE,
  estado TEXT NOT NULL,            -- fila | enviando | incerto | enviado | conferido | divergente | parado
  tentativas INTEGER NOT NULL DEFAULT 0, -- envios que falharam
  procuras INTEGER NOT NULL DEFAULT 0,   -- vezes que já procurou no Olist depois do último envio incerto
  proxima_em TEXT NOT NULL,        -- não mexer antes desta hora
  olist_id INTEGER, olist_numero TEXT,
  erro TEXT,
  criado_em TEXT NOT NULL, enviado_em TEXT, conferido_em TEXT
);
CREATE INDEX IF NOT EXISTS olist_envios_vez ON olist_envios(estado, proxima_em);
