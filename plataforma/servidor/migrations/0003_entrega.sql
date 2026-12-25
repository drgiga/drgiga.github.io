-- Acompanhamento de entrega por motoboy (Fernando, 20/12): sem API oficial do WhatsApp.
-- Cliente acompanha por um link; o motoboy marca "Saí" e "Entreguei" por outro link, sem app.
ALTER TABLE pedidos ADD COLUMN acompanhar_token TEXT;
CREATE UNIQUE INDEX pedidos_acompanhar ON pedidos(acompanhar_token);
CREATE TABLE entregas (
  pedido_id TEXT PRIMARY KEY REFERENCES pedidos(id) ON DELETE CASCADE,
  token TEXT NOT NULL UNIQUE,           -- link do entregador (não precisa de login)
  entregador_nome TEXT, entregador_tel TEXT,
  link_app TEXT,                        -- rastreio do app (Uber Flash, Lalamove, 99...) se usar
  saiu_em TEXT, entregue_em TEXT, recebido_por TEXT, nota TEXT,
  foto TEXT,                            -- chave no KV (apaga sozinha em 90 dias)
  lat REAL, lng REAL,                   -- onde o entregador marcou "Entreguei" (opcional)
  expira_em TEXT NOT NULL,
  criado_em TEXT NOT NULL, atualizado_em TEXT NOT NULL
);
