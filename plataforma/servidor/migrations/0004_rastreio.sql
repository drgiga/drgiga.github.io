-- Rastreio de transportadora/Correios na página "Acompanhe seu pedido" (Fernando, 20/12):
-- mesmas etapas estilo iFood para toda forma de entrega. Eventos chegam do rastreio
-- automático (SuperFrete/Melhor Envio/Correios, a ligar) ou a loja lança à mão no painel.
ALTER TABLE pedidos ADD COLUMN rastreio_empresa TEXT;
ALTER TABLE pedidos ADD COLUMN rastreio_url TEXT;
CREATE TABLE rastreio_eventos (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  pedido_id TEXT NOT NULL REFERENCES pedidos(id) ON DELETE CASCADE,
  tipo TEXT NOT NULL CHECK (tipo IN ('postado','transito','saiu','entregue','problema','info')),
  descricao TEXT NOT NULL,
  local TEXT,
  em TEXT NOT NULL,                 -- quando aconteceu (ISO)
  origem TEXT NOT NULL DEFAULT 'auto', -- auto | loja
  chave TEXT NOT NULL UNIQUE,       -- evita repetir o mesmo evento a cada consulta
  criado_em TEXT NOT NULL
);
CREATE INDEX rastreio_eventos_pedido ON rastreio_eventos(pedido_id, em);
