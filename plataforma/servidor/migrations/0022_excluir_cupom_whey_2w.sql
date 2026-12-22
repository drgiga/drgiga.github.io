-- 22/12 (Fernando): excluir o cupom WHEYCXPK (criado na 0020 para um cliente). O site sai igual (dados.json); os outros cupons não mudam.
UPDATE config SET valor=(
  SELECT json_group_array(json(value)) FROM (
    SELECT j.value FROM json_each(config.valor) j
    WHERE json_extract(j.value, '$.codigo') <> 'WHEYCXPK' ORDER BY j.key))
WHERE chave='cupons' AND json_type(valor)='array';
