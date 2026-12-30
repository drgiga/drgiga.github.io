-- 29/12 (Fernando): menu de ações do pedido e cancelar também a venda feita direto no Olist. O que grava no Olist segue DESLIGADO.
ALTER TABLE pedidos ADD COLUMN prevista_em TEXT;               -- aaaa-mm-dd; data combinada de entrega ou retirada, só para a loja
-- venda que nasceu no Olist entra em olist_cancelamentos com pedido_id 'OL' || olist_id (não existe pedido do site)
ALTER TABLE olist_cancelamentos ADD COLUMN contas INTEGER;     -- contas a receber em aberto antes de cancelar; NULL = ainda não leu
