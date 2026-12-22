-- 22/12: o link dos clientes antigos também ficou sem o cupom no site, pela mesma falha da 0024. Vai para a mesma fila (completarCadastros).
-- Só entra quem já foi cadastrado; quem já tem cupom não é tocado.
INSERT INTO estado_sync (chave, valor, em)
SELECT 'parceiros:completar', json_object('itens', json_group_array(json_object('id', id))), '2026-12-22T21:45:00.000Z'
FROM parceiros WHERE tipo = 'cli'
HAVING COUNT(*) > 0
ON CONFLICT(chave) DO UPDATE SET valor = excluded.valor, em = excluded.em;
