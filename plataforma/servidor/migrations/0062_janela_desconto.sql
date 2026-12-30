-- Janela de desconto da loja (28/12): contato de quem pediu o cupom. Um por celular; vira ficha em Clientes (src/janela.ts).
-- aceite_em vazio = não marcou a caixinha, então não recebe promoção.
CREATE TABLE janela_contatos (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  telefone TEXT NOT NULL UNIQUE,
  email TEXT, objetivo TEXT NOT NULL, cupom TEXT NOT NULL,
  aceite_em TEXT, aceite_texto TEXT,
  criado_em TEXT NOT NULL, atualizado_em TEXT NOT NULL
);
