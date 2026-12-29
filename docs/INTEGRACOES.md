# Integrações externas

Situação de cada serviço externo, o que o código usa e o que falta para produção. Nenhuma integração foi validada contra o serviço real nesta auditoria:
o ambiente bloqueia Olist/Tiny, Cloudflare e o site no ar, e não há contas de teste. O que está escrito aqui foi conferido **no código** e na **documentação oficial** (links abaixo).
Segredos: só nomes de variáveis; os valores moram nos segredos da Cloudflare/GitHub (`plataforma/IMPLANTACAO.md`).

| Serviço | Para quê | Situação | Ligado por |
|---|---|---|---|
| Olist ERP (API v3 do Tiny) | estoque, preço, promoção, pedido do site | Implementado; testado com simulador; **não validado no real** | `OLIST_ESCRITA` (estoque e promoção) e `PEDIDOS_OLIST` (pedidos), padrão desligado |
| Asaas | pagamento online (Pix/cartão) | Implementado; testado com simulador; **não validado no sandbox** | `PAGAMENTO_ONLINE` (padrão desligado), `ASAAS_ENV` |
| GitHub (API de conteúdo) | publicar `dados.json` na loja | Implementado; testado com simulador | `PUBLICAR_SITE` (padrão desligado) |
| WhatsApp (wa.me) | pedido, avisos de entrega | No ar (loja); servidor monta links | sempre |
| CEP (base própria + ViaCEP/BrasilAPI) | frete por distância | No ar (loja); servidor usa a base própria | sempre |
| Mapas (OpenStreetMap/Leaflet, Google Maps em link) | retirada, entregador | No ar / páginas do servidor | sempre |
| Correios (link de rastreio) | rastreio manual | Implementado (só link) | sempre |
| SuperFrete / Melhor Envio | cotação e rastreio automático | **Não implementado** (depende da conta do Fernando) | — |

## Olist ERP

- **Documentação:** https://api-docs.erp.olist.com
- **Autenticação:** OAuth2 (código), `https://accounts.tiny.com.br/realms/tiny/protocol/openid-connect`. Token de acesso dura 4 h e o de renovação 1 dia, por isso o cron renova a cada 3 h.
  Tokens guardados **cifrados** no KV (`CHAVE_CRIPTO`). Variáveis: `OLIST_CLIENT_ID`, `OLIST_CLIENT_SECRET`, `OLIST_REDIRECT_URI`, `OLIST_WEBHOOK_SEGREDO`.
- **Chamadas usadas** (base `https://api.tiny.com.br/public-api/v3`):
  - `GET /produtos?situacao=A&limit=100&offset=N`: lista para sincronizar.
  - `GET /estoque/{id}`: saldo.
  - `POST /estoque/{id}` com `tipo` (E entrada / S saída), `quantidade`, `precoUnitario`: lança diferença. **Soma**, não substitui. Doc: https://api-docs.erp.olist.com/api-reference/estoque/atualizar-o-estoque-de-um-produto
  - `PUT /produtos/{id}/preco` com `preco` e `precoPromocional` (`null` tira a promoção). Doc: https://api-docs.erp.olist.com/api-reference/produtos/atualizar-preço-do-produto
- **Novas tentativas:** GET e PUT repetem em erro de rede, 429 e 5xx (até 3 vezes). POST só repete em 429; em rede/5xx fica **incerto** e a loja confere no Olist antes de reenviar (F-019).
- **Webhook:** `POST /api/olist/webhook/{segredo}`. O Olist não assina o webhook, então o segredo vai na URL.
- **Falta para produção:**
  1. Fernando criar o app no Olist e passar as chaves para os segredos.
  2. Primeiro teste só de leitura (`OLIST_ESCRITA` desligado): conectar, sincronizar em modo "simular", comparar com o Olist.
  3. Confirmar no real: formato da resposta de `/estoque/{id}`, `tipo` aceito, `null` em `precoPromocional`, limites de chamadas.
  4. Escrita só com ok expresso do Fernando, começando por 1 produto de teste.
  5. Definir com o outro projeto do Fernando (controle de estoque) quem sincroniza, para não atropelar.
  6. Tela dos lançamentos "incertos" no painel.

## Asaas

- **Documentação:** https://docs.asaas.com (eventos de checkout: https://docs.asaas.com/docs/eventos-para-checkout)
- **Chamada usada:** `POST {base}/checkouts` (`base` = `https://api-sandbox.asaas.com/v3` ou `https://api.asaas.com/v3` conforme `ASAAS_ENV`), cabeçalho `access_token` = `ASAAS_API_KEY`.
- **Webhook:** `POST /api/asaas/webhook`, conferido pelo cabeçalho do token (`ASAAS_WEBHOOK_TOKEN`). Eventos tratados: `CHECKOUT_PAID`, `CHECKOUT_CANCELED`, `CHECKOUT_EXPIRED`.
  O payload traz só `checkout.id`, `status` e os itens (sem valor pago nem referência externa): o pedido é achado pelo id do checkout guardado na criação.
- **Garantias testadas:** evento repetido não processa duas vezes; erro no meio libera nova tentativa; pagamento depois do prazo fica marcado "pago" com alerta, sem reativar o pedido (F-009, F-010).
- **Falta para produção:**
  1. Conta **sandbox** e chave nova (nunca a chave nem o webhook do Vendizap).
  2. Testar no sandbox: criar checkout, pagar Pix e cartão, cancelar, expirar; conferir o payload real contra o código.
  3. Definir a regra de pagamento fora do prazo (REGRAS-DE-NEGOCIO R3).
  4. Só depois: chave de produção e `PAGAMENTO_ONLINE=ligado`, com ok do Fernando.

## GitHub (publicar na loja)

- `GET/PUT https://api.github.com/repos/{GITHUB_REPO}/contents/{caminho}` na branch `GITHUB_BRANCH`, com `GITHUB_TOKEN` (fine-grained, só Contents deste repositório).
- Mescla de 3 vias: o estoque que o outro projeto escreveu no `dados.json` é preservado (`mesclar.test.ts`).
- **Falta:** token próprio do servidor (não reaproveitar a chave do `/ajustes`, ver F-016), primeiro publicar em modo "simular".

## WhatsApp, CEP e mapas

- Links `https://wa.me/<número>?text=...` abrem na mesma aba (regra da loja). Número vem da configuração da loja.
- CEP: a loja leva base própria (34.925 CEPs da RMR, `cep/*.json`); fora dela consulta ViaCEP/BrasilAPI. O servidor usa a mesma base e, se o CEP não estiver nela, segue sem coordenadas (F-006): o pedido não cai.
- Mapas: OpenStreetMap (Leaflet) nas páginas de entregador/retirada; Google Maps só como link.

## SuperFrete / Melhor Envio

Não implementado. `rastreio.ts` já traduz os textos de rastreio para etapas fixas; a consulta automática entra quando o Fernando escolher o serviço e criar a conta.
