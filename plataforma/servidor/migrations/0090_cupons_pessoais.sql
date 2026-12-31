-- 30/12 (Fernando): presente de aniversário. Cupom de um cliente só, usado uma vez, com prazo. Nasce DESLIGADO (o dono liga no painel).
-- O telefone fica só aqui: a lista de cupons vai para o site, e lá não pode haver dado de cliente.
CREATE TABLE cupons_pessoais (
  codigo TEXT PRIMARY KEY, fone8 TEXT NOT NULL, cliente TEXT,
  pct INTEGER NOT NULL, validade TEXT NOT NULL, por TEXT, criado_em TEXT NOT NULL
);
-- um presente a cada 300 dias por WhatsApp: a conta é feita na criação, um de cada vez
CREATE INDEX idx_cupons_pessoais_fone ON cupons_pessoais (fone8, criado_em);
