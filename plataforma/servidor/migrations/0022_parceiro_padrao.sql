-- 22/12: padrão do cadastro de parceiro, por tipo (Fernando: a regra do Samuel vale para os próximos nutricionistas).
-- Só preenche o cadastro novo; quem já existe não muda. Editável no painel: Clientes > Parceiros > Padrão dos nutricionistas.
CREATE TABLE parceiro_padrao (
  tipo TEXT PRIMARY KEY,
  valor TEXT NOT NULL,
  atualizado_em TEXT NOT NULL,
  por TEXT NOT NULL
);
-- Começa com o que o Fernando definiu: 20% na linha, 15% em seis sachês (pcts = desconto próprio do produto). Loja sem essa linha de produtos começa sem padrão.
INSERT INTO parceiro_padrao (tipo, valor, atualizado_em, por)
SELECT 'nutri', json_object('desconto', 20, 'credito', 8, 'marca', 'Byopure', 'titulo', 'Indicação do nutricionista', 'skus', json_group_array(sku),
  'pcts', json((SELECT json_group_object(sku, 15) FROM produtos WHERE marca = 'Byopure' AND sku IN ('BYO74', 'BYO28', 'BYO08', 'BYO55', 'BYO91', 'BYO37')))), '2026-12-22T18:00:00.000Z', 'migração 0022'
FROM produtos WHERE marca = 'Byopure' AND sku IS NOT NULL AND sku <> 'BYO20'
HAVING COUNT(*) > 0;
-- Link único dos clientes antigos: nome e frase da página (Fernando, 22/12). Os descontos começam iguais aos dos nutricionistas.
INSERT INTO parceiro_padrao (tipo, valor, atualizado_em, por)
SELECT 'cli', json_object('nome', 'Cliente Parceiro Dr. Giga', 'titulo', 'Desconto especial para'), '2026-12-22T18:00:00.000Z', 'migração 0022'
FROM parceiro_padrao WHERE tipo = 'nutri';
