-- Pedido em dinheiro que vai direto da loja para o painel, sem mensagem no WhatsApp (Fernando, 26/12).
ALTER TABLE pedidos ADD COLUMN direto INTEGER NOT NULL DEFAULT 0;
-- O pedido online sem pagamento confirmado que este refaz: se o pagamento do antigo chegar depois, os dois avisam a loja (27/12).
ALTER TABLE pedidos ADD COLUMN substitui TEXT;
CREATE INDEX idx_pedidos_substitui ON pedidos (substitui) WHERE substitui IS NOT NULL;
