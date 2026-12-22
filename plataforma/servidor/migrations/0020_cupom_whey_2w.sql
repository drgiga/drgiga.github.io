-- 22/12 (Fernando): cupom para um cliente, Whey 2W Byopure 907g (BYO10) por R$ 249,90 no Pix e R$ 263,05 no cartão.
-- Igual ao do site (dados.json). Só entra se ainda não existir; os outros cupons não mudam.
UPDATE config SET valor=json_insert(valor, '$[#]', json('{"codigo":"WHEYCXPK","tipo":"fixed","valor":5685,"min":31990,"primeira":false,"ativo":true,"nota":"Whey 2W Byopure 907g por R$ 249,90 no Pix (pedido do Fernando 22/12)"}'))
WHERE chave='cupons' AND json_type(valor)='array'
  AND NOT EXISTS (SELECT 1 FROM json_each(config.valor) j WHERE json_extract(j.value, '$.codigo')='WHEYCXPK');
