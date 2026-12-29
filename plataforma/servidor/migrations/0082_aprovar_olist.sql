-- 29/12 (Fernando): a venda do site fica aprovada no Olist quando o dinheiro entra, e a conta a receber recebe baixa.
-- Uma linha por pedido: não aprova nem dá baixa duas vezes. Só anda com PEDIDOS_OLIST e o botão do painel.
CREATE TABLE olist_aprovacoes (
  pedido_id TEXT PRIMARY KEY,
  estado TEXT NOT NULL,                  -- fila | contas (aprovada; procurando a conta a receber) | feito | parado | desfeito (o dinheiro voltou depois; a loja acerta lá)
  fim TEXT,                              -- como terminou: recebida | sem_conta (o Olist não criou conta a receber) | loja (a loja acertou lá)
  aprovou INTEGER NOT NULL DEFAULT 0,    -- 1 = a venda foi aprovada por aqui
  baixou_em TEXT,                        -- gravado ANTES de pedir a baixa: se cair no meio, a volta só confere, não pede de novo
  tentativas INTEGER NOT NULL DEFAULT 0, -- procuras da conta a receber já feitas
  erros INTEGER NOT NULL DEFAULT 0,      -- falhas seguidas de rede
  proxima_em TEXT NOT NULL,
  erro TEXT,
  criado_em TEXT NOT NULL, terminado_em TEXT
);
CREATE INDEX olist_aprovacoes_vez ON olist_aprovacoes(estado, proxima_em);
-- a busca de cada minuto olha só os envios recentes
CREATE INDEX olist_envios_enviado ON olist_envios(enviado_em);
