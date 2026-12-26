-- Pedido em dinheiro que vai direto da loja para o painel, sem mensagem no WhatsApp (Fernando, 26/12).
ALTER TABLE pedidos ADD COLUMN direto INTEGER NOT NULL DEFAULT 0;
