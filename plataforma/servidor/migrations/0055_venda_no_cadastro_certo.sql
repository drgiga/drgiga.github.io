-- 28/12 (Fernando: cliente que já comprou aparecia em "Nunca compraram"): cada venda guarda o número interno do cadastro no
-- Olist (só a API v3 informa), e o cadastro que não existe mais lá (excluído ou juntado a outro) fica marcado. Só leitura do Olist.
ALTER TABLE olist_pedido_origem ADD COLUMN contato_id INTEGER;
ALTER TABLE olist_contatos ADD COLUMN visto_em TEXT;
ALTER TABLE olist_contatos ADD COLUMN sumiu_em TEXT;
CREATE INDEX IF NOT EXISTS olist_pedido_origem_contato ON olist_pedido_origem(contato_id);
