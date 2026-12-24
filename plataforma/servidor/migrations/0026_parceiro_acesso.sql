-- 22/12: painel do parceiro (link particular + PIN de 6 números). Só leitura: vendas do cupom dele e crédito na loja.
-- O PIN fica só como hash. falhas conta as tentativas erradas seguidas: a cada 5 espera 15 min; em 20 só um PIN novo libera.
CREATE TABLE parceiro_acesso (
  parceiro_id INTEGER PRIMARY KEY REFERENCES parceiros(id) ON DELETE CASCADE,
  token TEXT NOT NULL UNIQUE,
  pin_hash TEXT NOT NULL,
  ativo INTEGER NOT NULL DEFAULT 1,
  falhas INTEGER NOT NULL DEFAULT 0,
  bloqueado_ate TEXT,
  ultimo_acesso TEXT,
  criado_em TEXT NOT NULL
);
CREATE TABLE parceiro_sessoes (
  token_hash TEXT PRIMARY KEY,
  parceiro_id INTEGER NOT NULL REFERENCES parceiros(id) ON DELETE CASCADE,
  expira_em TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS parceiro_sessoes_parceiro ON parceiro_sessoes(parceiro_id);
