-- 22/12 (Fernando): excluir o cupom de uso único PSYCHO7K4Q (já usado). O site sai igual (dados.json); os outros cupons não mudam.
-- Para voltar: {"codigo":"PSYCHO7K4Q","tipo":"fixed","valor":4202,"min":29990,"primeira":false,"ativo":true,"nota":"Psychotic Red por R$ 244,99 no Pix (pedido do Fernando 19/12)"}
UPDATE config SET valor=(
  SELECT json_group_array(json(value)) FROM (
    SELECT j.value FROM json_each(config.valor) j
    WHERE json_extract(j.value, '$.codigo') <> 'PSYCHO7K4Q' ORDER BY j.key))
WHERE chave='cupons' AND json_type(valor)='array';
