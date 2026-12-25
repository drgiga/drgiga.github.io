-- Pedidos do site pelo WhatsApp registrados no painel como "espelho" (22/12).
-- Enquanto o estoque da loja for controlado fora do painel (Olist / outro projeto do Fernando), esses pedidos
-- NÃO reservam nem baixam estoque do banco: controla_estoque = 0. ref_site = número que o cliente vê na mensagem do WhatsApp.
ALTER TABLE pedidos ADD COLUMN controla_estoque INTEGER NOT NULL DEFAULT 1;
ALTER TABLE pedidos ADD COLUMN ref_site TEXT;
CREATE INDEX pedidos_ref_site ON pedidos(ref_site);
