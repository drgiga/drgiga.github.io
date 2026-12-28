-- 28/12 (Fernando): em Clientes, a lista "Academias e times" sai e o grupo "Só Byopure" (quem só comprou essa marca) entra no
-- mesmo lugar. A relação antiga fica guardada em painel_estado 'clListasAntes0056'. Loja que não tem essa lista não muda nada.
INSERT OR IGNORE INTO painel_estado (chave, valor, atualizado_em, por)
SELECT 'clListasAntes0056', valor, atualizado_em, por FROM painel_estado
WHERE chave='clListas' AND json_type(valor)='array' AND EXISTS (SELECT 1 FROM json_each(painel_estado.valor) j WHERE lower(trim(json_extract(j.value,'$.nome')))='academias e times');
UPDATE painel_estado SET valor=(
  SELECT json_group_array(json(CASE WHEN lower(trim(json_extract(j.value,'$.nome')))='academias e times'
    THEN '{"id":"lbyo","nome":"Só Byopure","cor":"az","tipo":"auto","ids":[],"F":{"soMarca":"Byopure"}}' ELSE j.value END))
  FROM (SELECT key, value FROM json_each(painel_estado.valor) ORDER BY key) j)
WHERE chave='clListas' AND EXISTS (SELECT 1 FROM painel_estado WHERE chave='clListasAntes0056');
