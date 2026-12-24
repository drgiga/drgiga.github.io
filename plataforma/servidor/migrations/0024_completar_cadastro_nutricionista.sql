-- 22/12: nutricionista cadastrado que ficou sem o cupom no site (a publicação parou no meio e o cupom foi desfeito).
-- Põe na fila: o servidor cria o cupom com o padrão do tipo, pela mesma gravação do botão Salvar (completarCadastros, src/parceiros.ts).
-- Quem já tem cupom não é tocado. A foto é a figurinha que o Fernando aprovou.
INSERT INTO estado_sync (chave, valor, em)
SELECT 'parceiros:completar', json_object('itens', json_group_array(json(CASE WHEN nome LIKE 'Samuel%'
  THEN json_object('id', id, 'foto', 'parceiros/03e649133e6f.webp') ELSE json_object('id', id) END))), '2026-12-22T21:30:00.000Z'
FROM parceiros WHERE tipo = 'nutri'
HAVING COUNT(*) > 0
ON CONFLICT(chave) DO UPDATE SET valor = excluded.valor, em = excluded.em;
