-- CPF opcional no checkout (Fernando, 23/12): só dígitos, só no banco. Nunca no dados.json, no WhatsApp ou em registro público.
-- cpf_outro = CPF diferente informado depois para o mesmo celular: não troca sozinho, fica para a loja conferir.
ALTER TABLE clientes ADD COLUMN cpf TEXT;
ALTER TABLE clientes ADD COLUMN cpf_outro TEXT;
CREATE INDEX IF NOT EXISTS clientes_cpf ON clientes(cpf);
