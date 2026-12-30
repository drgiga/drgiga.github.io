-- 28/12 (Fernando passou o CNPJ no tópico do rodapé): config.rodape com o CNPJ da Dr. Giga. Vai ao site na próxima publicação do painel.
-- Só entra no banco da própria Dr. Giga (pelo WhatsApp da loja) e se a chave ainda não existe.
INSERT INTO config (chave, valor, atualizado_em, atualizado_por)
SELECT 'rodape', '{"visivel":true,"sobre":"","cnpj":"26.432.673/0001-04","razaoSocial":"","instagram":"","trocas":"","privacidade":"","mostrarEndereco":true,"mostrarHorario":true,"mostrarPagamento":true}', strftime('%Y-%m-%dT%H:%M:%fZ','now'), 'migração 0059'
WHERE EXISTS (SELECT 1 FROM config WHERE chave='loja' AND valor LIKE '%"whatsappNumero":"5581982160571"%') AND NOT EXISTS (SELECT 1 FROM config WHERE chave='rodape');
