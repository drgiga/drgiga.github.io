-- Tela de Pedidos nova (28/12). Só cria: nada do que existe muda.
-- Pagamento que a loja já marcou como devolvido: aviso ou conferência atrasada dele não mexe mais no pedido.
-- ref: "ip:<transação>", "mp:<pagamento>", "asaas:<pagamento>" ou "asaas-link:<página de cobrança>".
CREATE TABLE pagamentos_devolvidos (
  ref TEXT PRIMARY KEY,
  pedido_id TEXT NOT NULL REFERENCES pedidos(id) ON DELETE CASCADE,
  por TEXT NOT NULL,
  em TEXT NOT NULL
);
-- chave da tentativa: a internet caiu e a loja tocou de novo, o mesmo recebimento não entra duas vezes
ALTER TABLE recebimentos ADD COLUMN chave TEXT;
CREATE UNIQUE INDEX recebimentos_chave ON recebimentos (pedido_id, chave) WHERE chave IS NOT NULL;
-- o histórico é lido por pedido a cada abertura da tela
CREATE INDEX pedido_eventos_pedido ON pedido_eventos (pedido_id);
