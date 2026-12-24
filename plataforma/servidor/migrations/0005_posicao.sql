-- Mapa ao vivo do motoboy próprio (Fernando, 20/12): a página do entregador manda a posição enquanto está aberta;
-- a do cliente mostra o ponto andando. No "Entreguei", o GPS é comparado com o CEP do cliente.
ALTER TABLE entregas ADD COLUMN pos_lat REAL;
ALTER TABLE entregas ADD COLUMN pos_lng REAL;
ALTER TABLE entregas ADD COLUMN pos_em TEXT;
ALTER TABLE entregas ADD COLUMN distancia_entrega_m INTEGER; -- distância entre o "Entreguei" e o CEP do cliente
