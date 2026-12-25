-- Banco da plataforma Dr. Giga (Cloudflare D1 / SQLite).
-- Valores em centavos (INTEGER). Datas em ISO 8601 UTC (TEXT).
-- Responsabilidades: Olist manda em SKU, EAN, preço base e estoque; o painel manda no que é da loja
-- (visibilidade, categoria do site, textos, fotos, regras de venda, cupons, ofertas, configurações).

CREATE TABLE categorias (
  chave TEXT NOT NULL,                  -- ex.: "proteinas-zero-lactose" (mesma chave do dados.json)
  nome TEXT NOT NULL,
  pai TEXT NOT NULL DEFAULT '',         -- '' = categoria principal; uma sub pode ter a mesma chave do pai (ex.: acessorios)
  ordem INTEGER NOT NULL DEFAULT 0,
  visivel INTEGER NOT NULL DEFAULT 1,
  foto TEXT,
  seo_titulo TEXT, seo_descricao TEXT,
  extra TEXT NOT NULL DEFAULT '{}',     -- JSON original (arte, chips, foto da bolinha...)
  atualizado_em TEXT NOT NULL,
  PRIMARY KEY (pai, chave)
);

CREATE TABLE produtos (
  id INTEGER PRIMARY KEY,               -- mesmo id do dados.json (links do site usam)
  sku TEXT NOT NULL UNIQUE,
  olist_id INTEGER UNIQUE,
  nome TEXT NOT NULL,
  marca TEXT,
  categoria TEXT,                       -- chave da subcategoria (validada pela API)
  preco INTEGER NOT NULL CHECK (preco >= 0),          -- vem do Olist
  preco_promo INTEGER CHECK (preco_promo IS NULL OR (preco_promo > 0 AND preco_promo < preco)),
  estoque INTEGER,                                    -- produto sem variação; NULL = sem controle
  reservado INTEGER NOT NULL DEFAULT 0 CHECK (reservado >= 0 AND (estoque IS NULL OR reservado <= estoque)), -- reserva nunca passa do estoque
  ean TEXT,
  ativo INTEGER NOT NULL DEFAULT 1,                   -- some do site quando 0
  descricao_html TEXT,
  ordem INTEGER NOT NULL DEFAULT 0,                   -- posição no dados.json
  extra TEXT NOT NULL DEFAULT '{}',                   -- JSON: o produto original do dados.json (campos que o painel ainda não edita, na ordem original)
  regras TEXT NOT NULL DEFAULT '{}',                  -- JSON: min, max por pedido, peso, medidas, embalagem, tags
  atualizado_em TEXT NOT NULL
);
CREATE INDEX produtos_categoria ON produtos(categoria);

CREATE TABLE variacoes (
  produto_id INTEGER NOT NULL REFERENCES produtos(id) ON DELETE CASCADE,
  rotulo TEXT NOT NULL,                 -- ex.: "Chocolate"
  sku TEXT UNIQUE,                      -- SKU da variação no Olist (hoje o dados.json não tem)
  olist_id INTEGER UNIQUE,
  ean TEXT,
  preco INTEGER, preco_promo INTEGER,
  estoque INTEGER,
  reservado INTEGER NOT NULL DEFAULT 0 CHECK (reservado >= 0 AND (estoque IS NULL OR reservado <= estoque)), -- reserva nunca passa do estoque
  ativo INTEGER NOT NULL DEFAULT 1,
  ordem INTEGER NOT NULL DEFAULT 0,
  foto TEXT,
  extra TEXT NOT NULL DEFAULT '{}',
  PRIMARY KEY (produto_id, rotulo)
);

CREATE TABLE config (
  chave TEXT PRIMARY KEY,               -- ex.: "frete", "pagamento", "loja", "cupons"... (mesmas chaves do dados.json config)
  valor TEXT NOT NULL,                  -- JSON
  atualizado_em TEXT NOT NULL,
  atualizado_por TEXT
);

CREATE TABLE clientes (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  telefone TEXT NOT NULL UNIQUE,        -- só dígitos
  nome TEXT NOT NULL,
  email TEXT,
  olist_contato_id INTEGER,
  primeira_compra_em TEXT,
  criado_em TEXT NOT NULL,
  apagado_em TEXT                       -- LGPD: dados pessoais apagados, pedidos mantidos anonimizados
);

CREATE TABLE pedidos (
  id TEXT PRIMARY KEY,                  -- ex.: "DG-7K3QX2"
  numero INTEGER NOT NULL UNIQUE,
  cliente_id INTEGER REFERENCES clientes(id),
  situacao TEXT NOT NULL,               -- ver src/pedidos.ts (SITUACOES)
  pagamento_forma TEXT NOT NULL,        -- pix | cartao | dinheiro
  pagamento_status TEXT NOT NULL DEFAULT 'pendente', -- pendente | pago | estornado | cancelado | expirado
  parcelas INTEGER NOT NULL DEFAULT 1,
  entrega TEXT NOT NULL,                -- entrega | retirada
  endereco TEXT,                        -- JSON
  subtotal INTEGER NOT NULL, desconto INTEGER NOT NULL, cupom TEXT,
  desconto_pix INTEGER NOT NULL, frete INTEGER NOT NULL, total INTEGER NOT NULL,
  observacao TEXT,
  asaas_checkout_id TEXT UNIQUE, asaas_pagamento_id TEXT,
  olist_pedido_id INTEGER, olist_numero TEXT, olist_erro TEXT,
  rastreio TEXT,
  reserva_expira_em TEXT,               -- reserva de estoque some se não pagar até aqui
  reserva_ativa INTEGER NOT NULL DEFAULT 1, -- 1 = os itens ainda estão somados em 'reservado'
  criado_em TEXT NOT NULL, atualizado_em TEXT NOT NULL
);
CREATE INDEX pedidos_situacao ON pedidos(situacao);
CREATE INDEX pedidos_criado ON pedidos(criado_em);

CREATE TABLE pedido_itens (
  pedido_id TEXT NOT NULL REFERENCES pedidos(id) ON DELETE CASCADE,
  linha INTEGER NOT NULL,
  produto_id INTEGER NOT NULL,
  variacao TEXT,
  sku TEXT, nome TEXT NOT NULL,
  quantidade INTEGER NOT NULL CHECK (quantidade > 0),
  unitario INTEGER NOT NULL,            -- já com leve mais, pague menos
  PRIMARY KEY (pedido_id, linha)
);

CREATE TABLE pedido_eventos (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  pedido_id TEXT NOT NULL REFERENCES pedidos(id) ON DELETE CASCADE,
  de TEXT, para TEXT, nota TEXT, por TEXT NOT NULL, em TEXT NOT NULL
);

CREATE TABLE cupom_usos (
  cupom TEXT NOT NULL, pedido_id TEXT NOT NULL, telefone TEXT NOT NULL, em TEXT NOT NULL,
  PRIMARY KEY (cupom, pedido_id)
);

CREATE TABLE admins (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  email TEXT NOT NULL UNIQUE,
  nome TEXT NOT NULL,
  senha_hash TEXT NOT NULL,             -- pbkdf2-sha256$iteracoes$sal$hash
  papel TEXT NOT NULL DEFAULT 'dono',   -- dono | equipe
  ativo INTEGER NOT NULL DEFAULT 1,
  criado_em TEXT NOT NULL
);

CREATE TABLE sessoes (
  token_hash TEXT PRIMARY KEY,          -- só o hash do token fica no banco
  admin_id INTEGER NOT NULL REFERENCES admins(id) ON DELETE CASCADE,
  expira_em TEXT NOT NULL,
  criado_em TEXT NOT NULL
);

CREATE TABLE tentativas_login (
  chave TEXT PRIMARY KEY,               -- ip ou e-mail
  falhas INTEGER NOT NULL, bloqueado_ate TEXT
);

-- Histórico de tudo que muda (quem, quando, antes, depois): base do "desfazer" do painel.
CREATE TABLE auditoria (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  em TEXT NOT NULL, por TEXT NOT NULL,
  entidade TEXT NOT NULL, chave TEXT NOT NULL,
  acao TEXT NOT NULL, antes TEXT, depois TEXT
);
CREATE INDEX auditoria_entidade ON auditoria(entidade, chave);

-- Avisos externos já processados (Asaas, Olist): evita processar duas vezes.
CREATE TABLE eventos_externos (
  origem TEXT NOT NULL, id TEXT NOT NULL, recebido_em TEXT NOT NULL, resultado TEXT,
  PRIMARY KEY (origem, id)
);

-- Estado das integrações (última sincronização, erros) — nunca guarda segredo aqui.
CREATE TABLE integracoes (
  nome TEXT PRIMARY KEY,                -- olist | asaas | superfrete | github
  estado TEXT NOT NULL,                 -- desligada | aguardando_credencial | conectada | erro
  detalhe TEXT, ultima_execucao TEXT, atualizado_em TEXT NOT NULL
);
