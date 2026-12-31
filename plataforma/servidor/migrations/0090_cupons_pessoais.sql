-- 30/12 (Fernando): presente de aniversário. Cupom de um cliente só, usado uma vez, com prazo. Nasce DESLIGADO (o dono liga no painel).
-- O telefone fica só aqui: a lista de cupons vai para o site, e lá não pode haver dado de cliente.
CREATE TABLE cupons_pessoais (
  codigo TEXT PRIMARY KEY, fone8 TEXT NOT NULL, ano INTEGER NOT NULL, cliente TEXT,
  pct INTEGER NOT NULL, validade TEXT NOT NULL, por TEXT, criado_em TEXT NOT NULL,
  UNIQUE (fone8, ano)
);
