-- Login para mais pessoas no painel (28/12, Fernando): o dono convida, a pessoa cria a própria senha.
-- O link vale 24 horas e uma vez só; aqui fica apenas o hash dele. Um convite por pessoa: o novo cancela o anterior.
CREATE TABLE IF NOT EXISTS convites (
  admin_id INTEGER PRIMARY KEY REFERENCES admins(id) ON DELETE CASCADE,
  token_hash TEXT NOT NULL UNIQUE,
  expira_em TEXT NOT NULL,
  criado_em TEXT NOT NULL
);
