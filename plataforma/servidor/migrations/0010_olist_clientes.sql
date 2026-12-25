-- 22/12: clientes e histórico de compras do Olist (API v2, só leitura) para o CRM do painel.
CREATE TABLE olist_contatos (
  olist_id INTEGER PRIMARY KEY,
  codigo TEXT, nome TEXT, fantasia TEXT, tipo TEXT, cpf_cnpj TEXT,
  fone TEXT, celular TEXT, email TEXT,
  cep TEXT, endereco TEXT, numero TEXT, complemento TEXT, bairro TEXT, cidade TEXT, uf TEXT,
  nascimento TEXT,            -- dd/mm/aaaa (só pessoa física, pode faltar)
  sexo TEXT, situacao TEXT, vendedor TEXT, obs TEXT, criado TEXT,
  detalhe_ok INTEGER NOT NULL DEFAULT 0,
  lido_em TEXT NOT NULL
);
CREATE INDEX olist_contatos_doc ON olist_contatos(cpf_cnpj);
CREATE TABLE olist_pedidos (
  olist_id INTEGER PRIMARY KEY,
  numero TEXT, data TEXT,     -- data ISO (aaaa-mm-dd)
  nome TEXT, valor INTEGER,   -- centavos
  situacao TEXT,
  cliente_codigo TEXT, cliente_doc TEXT, cliente_fone TEXT, cliente_email TEXT,
  forma TEXT, canal TEXT, vendedor TEXT,
  itens TEXT,                 -- JSON [{sku, nome, q, v(centavos)}]
  itens_ok INTEGER NOT NULL DEFAULT 0,
  lido_em TEXT NOT NULL
);
CREATE INDEX olist_pedidos_doc ON olist_pedidos(cliente_doc);
CREATE INDEX olist_pedidos_itens ON olist_pedidos(itens_ok);
