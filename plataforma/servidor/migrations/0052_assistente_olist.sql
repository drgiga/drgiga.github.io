-- 27/12: o Claude corrige contato e lança pedido no Olist pelo servidor, sem o computador da loja (src/assistente.ts).
-- DESLIGADO até o dono ligar no painel. Cada linha é uma proposta: o que foi mostrado é exatamente o que é enviado.
CREATE TABLE IF NOT EXISTS assistente_propostas (
  id TEXT PRIMARY KEY,
  tipo TEXT NOT NULL,             -- contato | pedido | situacao
  estado TEXT NOT NULL,           -- pronta | enviando | incerto | feita | divergente | recusada | cancelada
  ref TEXT,                       -- número de ligação do pedido (ou celular do contato novo): não entra duas vezes
  corpo TEXT NOT NULL,            -- o que vai para o Olist
  resumo TEXT NOT NULL,           -- o que foi mostrado para o ok
  antes TEXT,                     -- cadastro inteiro como estava, para poder voltar
  olist_id INTEGER, olist_numero TEXT,
  resultado TEXT, erro TEXT,
  criado_em TEXT NOT NULL, iniciado_em TEXT, terminado_em TEXT,
  conferindo_em TEXT              -- uma conferência de "incerto" por vez
);
CREATE UNIQUE INDEX IF NOT EXISTS assistente_ref ON assistente_propostas(ref) WHERE ref IS NOT NULL AND estado IN ('enviando','incerto','feita','divergente');
