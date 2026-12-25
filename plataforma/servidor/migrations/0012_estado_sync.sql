-- 22/12: estado das leituras do Olist (fase, página, horários). Antes ficava no KV, mas o KV grátis aceita poucas
-- gravações por dia e 1 por segundo na mesma chave: a leitura a cada minuto estourava (erro 429).
CREATE TABLE estado_sync (chave TEXT PRIMARY KEY, valor TEXT NOT NULL, em TEXT NOT NULL);
