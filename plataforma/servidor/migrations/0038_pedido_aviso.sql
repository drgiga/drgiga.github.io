-- 24/12: o que a loja precisa conferir antes de separar o pedido (valor que não bate, dados diferentes do cadastro). Só o painel mostra.
ALTER TABLE pedidos ADD COLUMN aviso TEXT;
