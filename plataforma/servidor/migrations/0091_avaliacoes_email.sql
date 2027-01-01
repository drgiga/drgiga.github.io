-- Pedido de avaliação por e-mail (01/01/2027): um por pedido, com novas tentativas só quando o envio falha. Nasce desligado nas regras.
CREATE TABLE IF NOT EXISTS avaliacao_emails (
  pedido_id TEXT PRIMARY KEY REFERENCES pedidos(id) ON DELETE CASCADE,
  tentativas INTEGER NOT NULL DEFAULT 1,
  tentar_em TEXT,                 -- vazio = acabou (saiu ou o endereço não aceita)
  resultado TEXT                  -- ok | recusado | falhou
);
-- Quem tocou em "Não quero receber pedidos de avaliação"
CREATE TABLE IF NOT EXISTS avaliacao_sair (email TEXT PRIMARY KEY, em TEXT NOT NULL);
