-- 28/12: devolução depois da entrega e compra do próprio parceiro. O crédito continua calculado dos pedidos; aqui fica só o que muda a conta.
-- devolvido = quanto dos produtos daquela venda voltou, em centavos. proprio: 1 = compra dele, 0 = não é, NULL = o sistema decide pelo telefone.
CREATE TABLE parceiro_ajustes (
  parceiro_id INTEGER NOT NULL REFERENCES parceiros(id) ON DELETE CASCADE,
  pedido_id TEXT NOT NULL REFERENCES pedidos(id) ON DELETE CASCADE,
  devolvido INTEGER NOT NULL DEFAULT 0 CHECK (devolvido >= 0),
  proprio INTEGER CHECK (proprio IN (0, 1)),
  por TEXT NOT NULL,
  em TEXT NOT NULL,
  PRIMARY KEY (parceiro_id, pedido_id)
);
