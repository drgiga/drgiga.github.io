-- 28/12 (Fernando): cancelar no painel cancela a venda no Olist e devolve o estoque. Nasce DESLIGADO (CANCELAR_OLIST e o botão do painel).
-- Uma linha por pedido e por venda do Olist: não tem como cancelar ou devolver duas vezes.
CREATE TABLE olist_cancelamentos (
  pedido_id TEXT PRIMARY KEY,
  olist_id INTEGER NOT NULL UNIQUE,
  olist_numero TEXT,
  valor INTEGER NOT NULL,         -- centavos da venda que o dono viu na tela; diferente no Olist = para e avisa
  teste INTEGER NOT NULL DEFAULT 0,
  estado TEXT NOT NULL,           -- espera (produto ainda não voltou) | fila | conferindo | estornar | estornando | conferindo2 | feito | parado
  antes TEXT,                     -- JSON { id do produto no Olist: [saldo antes, quantidade] }; gravado antes de mexer
  mexeu INTEGER NOT NULL DEFAULT 0, -- 1 = a venda já foi cancelada lá por aqui (não recomeçar do zero)
  tentativas INTEGER NOT NULL DEFAULT 0, -- conferências do saldo já feitas
  erros INTEGER NOT NULL DEFAULT 0,      -- falhas seguidas de rede; não gastam as conferências
  proxima_em TEXT NOT NULL,
  erro TEXT,
  por TEXT NOT NULL, criado_em TEXT NOT NULL, terminado_em TEXT
);
CREATE INDEX olist_cancelamentos_vez ON olist_cancelamentos(estado, proxima_em);
