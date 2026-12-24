-- 22/12: quem indica a loja (influenciador, academia, personal) recebe a comissão em PIX; nutricionista continua com crédito na loja (Fernando).
-- O sistema só registra o que foi pago: nada aqui envia Pix.
ALTER TABLE parceiros ADD COLUMN recebe TEXT NOT NULL DEFAULT 'credito' CHECK (recebe IN ('credito','pix'));
ALTER TABLE parceiros ADD COLUMN chave_pix TEXT;
UPDATE parceiros SET recebe='pix' WHERE tipo IN ('infl','acad','pers');
-- cada baixa guarda como foi: mudar a forma do parceiro depois não muda o histórico
ALTER TABLE parceiro_usos ADD COLUMN forma TEXT NOT NULL DEFAULT 'credito' CHECK (forma IN ('credito','pix'));
-- padrão de quem indica: 5% para o cliente na loja toda e 5% de comissão. Só preenche cadastro novo; editável no painel.
INSERT OR IGNORE INTO parceiro_padrao (tipo, valor, atualizado_em, por)
SELECT column1, json_object('desconto', 5, 'credito', 5, 'marca', '', 'titulo', '', 'skus', json('[]')), '2026-12-22T22:40:00.000Z', 'migração 0027'
FROM (VALUES ('infl'), ('acad'), ('pers'));
