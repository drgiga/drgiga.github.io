-- O aviso no celular acompanha a entrada no painel (26/12): saiu, o aparelho some; venceu, o aviso vai sem dado de pedido.
ALTER TABLE avisos_aparelhos ADD COLUMN sessao TEXT;
