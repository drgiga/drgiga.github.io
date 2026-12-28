-- CRM, parte 1 (28/12): anotações, lembretes e mensagens de cada cliente. O cliente é achado pelo número da ficha ou, se a ficha
-- mudar de número (contatos juntados no Olist, 1ª compra pelo site), pelo celular.
CREATE TABLE IF NOT EXISTS crm_registros (
  id TEXT PRIMARY KEY,            -- criado no painel: mandar duas vezes não duplica
  tipo TEXT NOT NULL,             -- nota | lembrete | msg (mensagem de venda) | conversa (WhatsApp aberto pela ficha) | neg (negociação) | pular ("agora não" até um dia)
  cliente TEXT NOT NULL,
  fone TEXT,                      -- 8 últimos números do celular
  nome TEXT NOT NULL,
  texto TEXT NOT NULL,            -- anotação, o que lembrar ou o motivo da mensagem (nunca a conversa)
  quando TEXT,                    -- lembrete: dia (aaaa-mm-dd); pular: até que dia
  avisar_em TEXT,                 -- lembrete: hora do aviso no celular; vazio = não avisa
  avisado_em TEXT,
  tentativas INTEGER NOT NULL DEFAULT 0,
  feito_em TEXT,
  etapa TEXT,                     -- negociação: perg | preco | pagar | fechou | nao
  etapa_em TEXT,                  -- quando entrou nesta etapa
  valor INTEGER,                  -- centavos; vazio = ainda não sabe
  motivo TEXT,                    -- por que não fechou
  por TEXT NOT NULL,
  criado_em TEXT NOT NULL,
  atualizado_em TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS crm_registros_criado ON crm_registros(criado_em);
CREATE INDEX IF NOT EXISTS crm_registros_avisar ON crm_registros(avisar_em) WHERE avisar_em IS NOT NULL AND avisado_em IS NULL AND feito_em IS NULL;
