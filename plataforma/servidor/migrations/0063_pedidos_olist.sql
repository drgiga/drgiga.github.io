-- 28/12 (Fernando: "como resolver o cliente novo?"): pedido do site -> Olist com botão próprio, separado de estoque e promoção.
-- Nasce DESLIGADO (PEDIDOS_OLIST no wrangler.toml e o botão do painel).
ALTER TABLE olist_envios ADD COLUMN contato_id INTEGER;                       -- cadastro do Olist usado (achado, criado ou escolhido pela loja)
ALTER TABLE olist_envios ADD COLUMN contato_criado INTEGER NOT NULL DEFAULT 0; -- 1 = o cadastro foi criado por este pedido
ALTER TABLE olist_envios ADD COLUMN contato_novo INTEGER NOT NULL DEFAULT 0;   -- 1 = a loja viu os parecidos e mandou criar outro
ALTER TABLE olist_envios ADD COLUMN repetido_ok INTEGER NOT NULL DEFAULT 0;    -- 1 = a loja viu a venda parecida e mandou enviar mesmo assim
ALTER TABLE olist_envios ADD COLUMN duvida TEXT;                               -- parado por quê: cliente | repetido | frete | cancelado | visto | outro
ALTER TABLE olist_envios ADD COLUMN tentou_em TEXT;                            -- a venda saiu daqui e não se sabe se o Olist gravou; só some com resposta clara
ALTER TABLE olist_envios ADD COLUMN frete_ok INTEGER NOT NULL DEFAULT 0;       -- 1 = frete a confirmar: a loja mandou enviar sem ele
-- Um cadastro novo por celular: dois pedidos do mesmo cliente novo, ou uma queda no meio, não criam dois.
CREATE TABLE IF NOT EXISTS olist_contatos_novos (
  celular TEXT PRIMARY KEY,
  pedido_id TEXT NOT NULL,
  olist_id INTEGER,           -- vazio = envio começou e ainda não se sabe se o Olist gravou
  em TEXT NOT NULL
);
