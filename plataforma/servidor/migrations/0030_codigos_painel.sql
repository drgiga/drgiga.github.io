-- 23/12 (Fernando): código de barras cadastrado pelo painel (leitor da câmera ou digitado). Fica por cima do que vem do Olist,
-- sem mexer nele; rotulo '' = produto sem sabores.
CREATE TABLE IF NOT EXISTS codigos_painel (
  produto_id INTEGER NOT NULL,
  rotulo TEXT NOT NULL DEFAULT '',
  ean TEXT NOT NULL,
  em TEXT NOT NULL,
  por TEXT,
  PRIMARY KEY (produto_id, rotulo)
);
