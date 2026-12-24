-- Clube Dr. Giga (regras aprovadas pelo Fernando em 23/12): pontos que viram crédito. Nasce DESLIGADO.
CREATE TABLE clube_regras (
  id INTEGER PRIMARY KEY CHECK (id = 1),
  valor TEXT NOT NULL,                    -- JSON (src/clube.ts: PADRAO)
  atualizado_em TEXT NOT NULL, por TEXT NOT NULL
);
CREATE TABLE clube_membros (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  nome TEXT NOT NULL,
  telefone TEXT NOT NULL UNIQUE,          -- só dígitos, com DDD, sem o 55
  cpf TEXT NOT NULL UNIQUE,
  token TEXT NOT NULL UNIQUE,             -- link pessoal: quem tem o link vê os pontos
  codigo TEXT NOT NULL UNIQUE,            -- código curto e público, para indicar amigos
  estado TEXT NOT NULL DEFAULT 'pendente', -- pendente (até a loja confirmar o 1º pedido) | ativo | bloqueado | saiu
  teste INTEGER NOT NULL DEFAULT 0,       -- 1 = participa mesmo com o clube em modo de teste
  nascimento TEXT, nascimento_em TEXT,    -- 'MM-DD' e quando foi informado
  nascimento_ano INTEGER, email TEXT,     -- só de quem se cadastrou pela página do clube
  promo_em TEXT,                          -- quando aceitou receber promoções (vazio = não aceitou)
  origem TEXT NOT NULL DEFAULT 'pedido',  -- pedido | site (página do clube) | loja (cadastrado no painel)
  cpf_ok INTEGER NOT NULL DEFAULT 0,      -- 1 = a loja conferiu o CPF; sem isso, venda do balcão só conta se o celular bater
  entrada_extra INTEGER NOT NULL DEFAULT 0, -- os pontos de entrada foram oferecidos quando entrou
  credito_visto INTEGER NOT NULL DEFAULT 0, -- metas já comemoradas (id do último lançamento visto)
  aceite_em TEXT NOT NULL,
  criado_em TEXT NOT NULL
);
-- Extrato. Nada é apagado: o que volta atrás vira outro lançamento. saldo = soma do que já liberou.
CREATE TABLE clube_lancamentos (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  membro_id INTEGER NOT NULL REFERENCES clube_membros(id),
  tipo TEXT NOT NULL,                     -- compra | dobro | entrada | aniversario | indicacao | uso | estorno | expira | ajuste
  pontos INTEGER NOT NULL,
  ref TEXT NOT NULL,                      -- o que gerou (pedido, venda do PDV, ano, amigo): não deixa contar duas vezes
  nota TEXT,
  em TEXT NOT NULL,
  libera_em TEXT NOT NULL,
  por TEXT NOT NULL,
  UNIQUE (membro_id, tipo, ref)
);
CREATE INDEX clube_lanc_membro ON clube_lancamentos(membro_id, libera_em);
-- O que o clube precisa saber de cada pedido do site (só pedidos de quem participa ou veio por indicação).
CREATE TABLE clube_pedidos (
  pedido_id TEXT PRIMARY KEY,
  membro_id INTEGER REFERENCES clube_membros(id),
  indicado_por INTEGER REFERENCES clube_membros(id),
  usou INTEGER NOT NULL DEFAULT 0,        -- pontos usados
  credito INTEGER NOT NULL DEFAULT 0,     -- centavos de desconto
  dobro INTEGER NOT NULL DEFAULT 0,       -- pontos a mais prometidos no pedido
  aviso TEXT,                             -- algo para a loja conferir antes de confirmar
  resolvido INTEGER NOT NULL DEFAULT 0,   -- 1 = a apuração já terminou com este pedido
  em TEXT NOT NULL
);
CREATE INDEX clube_pedidos_abertos ON clube_pedidos(resolvido);
CREATE INDEX clube_pedidos_membro ON clube_pedidos(membro_id);
-- Crédito do clube mostrado ao cliente neste pedido, em centavos (total = subtotal - desconto - credito_clube - desconto_pix + frete).
ALTER TABLE pedidos ADD COLUMN credito_clube INTEGER NOT NULL DEFAULT 0;
-- O nome do clube desta loja (muda no painel); o resto vem do padrão do código, desligado.
INSERT INTO clube_regras (id, valor, atualizado_em, por) VALUES (1, '{"modo":"desligado","nome":"Clube Dr. Giga"}', '2026-12-23T17:00:00.000Z', 'sistema');
