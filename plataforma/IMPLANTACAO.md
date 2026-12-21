# Checklist de implantação definitiva

Legenda: [F] só o Fernando pode fazer (conta, pagamento, senha); [C] Claude faz depois que o [F] estiver pronto.
Nenhuma chave vai no chat: o Fernando cola direto no painel da Cloudflare (Workers > drgiga-plataforma > Settings > Variables > Secrets).

## Etapa 1 — Servidor no ar (custo zero no plano grátis)
- [ ] [F] Criar conta grátis na Cloudflare.
- [ ] [C] Criar banco D1 "drgiga" e KV; preencher os ids no wrangler.toml; aplicar migrações; deploy.
- [ ] [F] Criar o segredo SETUP_TOKEN (Claude gera um sugerido) e CHAVE_CRIPTO.
- [ ] [C] Importar o catálogo do site para o banco (botão no painel); conferir: banco → dados.json idêntico.
- [ ] [F] Criar o login do dono (e-mail + senha forte) pela tela de instalação.
- [ ] [C] Ligar a prévia às rotas reais, tela por tela, com testes.

## Etapa 2 — Olist
- [ ] [F] No Olist: criar um aplicativo (Configurações > aplicativos/API), anotar client id e secret, colocar como URL de retorno a URL de /api/olist/retorno.
- [ ] [F] Colar OLIST_CLIENT_ID e OLIST_CLIENT_SECRET como segredos.
- [ ] [F] Liberar na rede do ambiente do Claude: accounts.tiny.com.br, api.tiny.com.br, erp.olist.com (para testes).
- [ ] [F] Clicar em "Conectar Olist" no painel e autorizar.
- [ ] [C] Rodar a comparação em modo simular; listar SKUs sem par; só depois aplicar (grava no banco, não no Olist).
- [x] [F] Decidido 20/12: estoque e promoção nos dois sentidos, com opção "só no site" por ajuste.
- [ ] [F] Ligar OLIST_ESCRITA=ligado para os ajustes do painel (estoque e promoção) irem ao Olist. Antes: [C] testar 1 entrada, 1 saída e 1 promoção num produto combinado e desfazer.
- [ ] [C] Conferir no Olist real: precoUnitario da entrada (usamos o custo do Olist) e como tirar promoção (mandamos precoPromocional 0).
- [ ] [F] Desligar a gravação de estoque do outro projeto quando este assumir (KV dono:estoque=plataforma).
- [ ] [C] Cadastrar SKU/EAN por sabor a partir do Olist (hoje o site não tem).
- [ ] [F] Autorizar envio de pedidos ao Olist (OLIST_ESCRITA=ligado) depois de testar com um pedido de teste combinado.
- [ ] [F] (Opcional, plano com webhooks) Instalar o app Webhooks no Olist e apontar estoque/vendas para /api/olist/webhook/<segredo>.

## Etapa 3 — Pagamento online (Asaas)
- [ ] [F] Criar conta no sandbox do Asaas; gerar chave de API do sandbox.
- [ ] [F] Colar ASAAS_API_KEY (sandbox) e ASAAS_WEBHOOK_TOKEN; no sandbox, criar webhook para /api/asaas/webhook com essa senha (eventos de checkout e estorno).
- [ ] [C] Teste ponta a ponta no sandbox: Pix pago, cartão 3x, expirado, estorno.
- [ ] [F] Aprovar a tela de pagamento no site (mudança visual do checkout: botão "Pagar agora").
- [ ] [F] Produção: gerar chave NOVA na conta real (não mexer na do Vendizap), trocar ASAAS_ENV=producao, PAGAMENTO_ONLINE=ligado.
- [ ] [C] Primeiro pedido real de valor baixo, conferir conciliação (valor, taxa, pedido pago no painel).

## Etapa 4 — Publicação e site
- [ ] [F] Token fine-grained do GitHub só com Contents no repo da loja → segredo GITHUB_TOKEN.
- [ ] [C] Publicar em modo simular, mostrar diferenças; depois PUBLICAR_SITE=ligado.
- [ ] [F] Aprovar o site chamar /api/pedido ao fechar pedido (visual igual; pedidos passam a ser registrados).
- [ ] [F] Política de privacidade (texto preparado pelo Claude para aprovação) — LGPD.

## Etapa 5 — Fretes, domínio, rotina
- [ ] [F] Token SuperFrete; [C] cotação real e etiqueta.
- [ ] [F] (Opcional) domínio drgiga.com.br no registro.br; [C] apontar para o site e para o servidor.
- [ ] [C] Backup: exportação diária do banco (D1 Time Travel cobre 30 dias; mais um export semanal para o GitHub privado).
- [ ] [C] Alertas: e-mail/aviso no painel quando Olist desconectar, webhook falhar ou publicação der conflito.
