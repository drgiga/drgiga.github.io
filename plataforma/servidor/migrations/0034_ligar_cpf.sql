-- CPF opcional no checkout, ligado em 23/12 (aprovado pelo Fernando) direto no dados.json do site.
-- O banco precisa saber da chave: sem ela, a segunda publicação do painel tiraria o campo da loja.
INSERT INTO config (chave, valor, atualizado_em, atualizado_por) VALUES ('checkoutCpf', '{"ativo":true}', '2026-12-23T17:30:00.000Z', 'sistema') ON CONFLICT(chave) DO NOTHING;
