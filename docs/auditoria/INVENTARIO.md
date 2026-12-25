# Inventário e matriz de rastreabilidade

Cada funcionalidade com onde mora, situação e evidência. Atualizado em 21/12/2026 (branch `claude/project-thread-9thjkr`, commit `87218ff`).

**Situação**
- **OK-T**: funciona e tem teste automático que passou nesta auditoria.
- **OK-I**: funciona, conferido por inspeção ou navegador, sem teste permanente.
- **CORR**: tinha falha, foi corrigida e tem teste (número da falha em `FALHAS.md`).
- **NV**: implementado, mas **não validado contra o serviço real** (sem conta/rede neste ambiente).
- **SIM**: só existe na prévia do painel, com dados de exemplo; não salva nem fala com o servidor.
- **NI**: não implementado.
- **DEC**: depende de decisão do Fernando (`REGRAS-DE-NEGOCIO.md` / `ACOMPANHAMENTO.md`).

**Evidência**: T = teste automático (arquivo), N = teste em navegador real (script), I = inspeção do código/documentação.

## 1. Loja pública (no ar em drgiga.github.io; React compilado; regras em `shim/local-api.ts`)

| Funcionalidade | Situação | Evidência |
|---|---|---|
| Catálogo, categorias, tipos, busca (2 letras, esgotados no fim) | OK-T | N `qa-jornada.cjs`, `varredura-paginas.cjs` |
| Página do produto, sabores, galeria, descrição em menus | OK-T | N `qa-jornada.cjs`, `comparar-visual.cjs` |
| Carrinho (salvo no aparelho), "Ofertas para você", "Turbine seu resultado" | OK-T | N `qa-jornada.cjs` |
| Preço Pix/dinheiro 5%, cartão 3x, leve mais pague menos, cupom (vale o maior) | OK-T | T `preco.test.ts` (diferencial), N `precos-loja-x-servidor.cjs` 8/8 |
| Cupom de tipo desconhecido (ex.: frete grátis) | CORR F-017 | T `auditoria.test.ts`; regra pendente DEC R1 |
| Frete por faixas de distância, frete grátis pelos produtos após cupom | OK-T | N `precos-loja-x-servidor.cjs` (entrega e retirada) |
| CEP: base própria (RMR) + ViaCEP/BrasilAPI | OK-I | N (ViaCEP bloqueado aqui: base própria usada); `integridade-arquivos.py` |
| Checkout e mensagem para o WhatsApp (mesma aba) | OK-T | N `qa-jornada.cjs`, `precos-loja-x-servidor.cjs` (captura wa.me) |
| Combos ("Monte seu combo") | OK-I | N `qa-jornada.cjs` (abre e adiciona) |
| Endereços sem `#`, páginas estáticas, sitemap, 404 | CORR F-013, F-015 | N `varredura-paginas.cjs`; gerador |
| h1 na página inicial | CORR F-014 | N `varredura-paginas.cjs`, `comparar-visual.cjs` |
| Fonte versionado e build reproduzível | CORR F-004 | `build.sh --verificar` (app.js idêntico) |
| `app.css` publicado diferente do fonte (13 classes faltando) | DEC F-005 | `build.sh --verificar`; publicar muda o visual |
| Estoque da loja baixar com pedido | NI | Só com servidor ligado (reserva no D1) |
| Avaliações de clientes | OK-I | Aprovadas em `dados.json`; envio via WhatsApp |
| Pagamento online (Asaas) na loja | NI (loja) | Botão só aparece se o servidor estiver ligado |
| `/ajustes` (frete via chave do GitHub) | DEC F-016 | I: chave no `localStorage` |

## 2. Servidor (`plataforma/servidor`, Cloudflare Workers + D1 + KV; **não está no ar**)

68 testes, 10 arquivos, todos passando (`npm test`). Instalação e testes: F-001 (`npm ci`), F-002 (vulnerabilidades), F-003 (script quebrado), F-012 (testes sem internet), F-018 (teste diferencial usa o código real da loja).

| Rota / função | Situação | Evidência |
|---|---|---|
| `GET /api/saude` | OK-T | T `servidor.test.ts` |
| `POST /api/pedido` (preço recalculado, reserva, número atômico, `Idempotency-Key`) | CORR F-007, F-008 | T `servidor.test.ts`, `auditoria.test.ts` |
| CEP fora do ar não derruba o pedido | CORR F-006 | T `auditoria.test.ts` |
| `GET /api/pedido/:id?c=` (só com código do link) | CORR F-011 | T `auditoria.test.ts` |
| `/api/acompanhar/:token`, `/api/entregador/:token` | OK-T | T `entrega.test.ts` |
| Rastreio de transportadora (manual) | OK-T | T `rastreio.test.ts`; automático depende de SuperFrete/Melhor Envio (NI) |
| `POST /api/asaas/webhook` (repetição, erro no meio, pago fora do prazo) | CORR F-010 | T `auditoria.test.ts`; NV contra o Asaas real |
| Login do painel (instalar, entrar, sair, eu), PBKDF2, bloqueio | OK-T | T `servidor.test.ts` |
| Papéis (`dono`/`equipe`) com permissões diferentes | NI | I: papel existe, nenhuma rota confere |
| `/api/admin/importar`, `/api/admin/produtos[...]`, sabores | OK-T | T `catalogo.test.ts`, `variacoes.test.ts` |
| Cupons e frete (`/api/admin/cupons`, `/config/frete`) com validação | OK-T | T `servidor.test.ts` |
| Pedidos no painel, mudança de situação (estoque não baixa 2x em cliques simultâneos) | CORR F-009 | T `auditoria.test.ts` |
| Reserva do WhatsApp 24h (ajustável) e expiração | OK-T | T `servidor.test.ts` |
| Estoque e promoção nos dois sentidos com Olist, "só no site" | OK-T | T `estoque-olist.test.ts`; NV contra o Olist real |
| Lançamento de estoque no Olist sem duplicar ("incerto") | CORR F-019 | T `olist-escrita.test.ts` |
| Tirar promoção no Olist (`null`) | CORR F-020 | T `olist-escrita.test.ts`; NV |
| Publicar no site (mescla 3 vias, GitHub) | OK-T | T `mesclar.test.ts`, `catalogo.test.ts`; NV contra o GitHub real |
| Auditoria (`/api/admin/auditoria`) | OK-I | I |
| Cron (expirar reservas, renovar token, sincronizar Olist) | OK-I | I `index.ts scheduled`; NV |
| Webhook do Olist (URL com segredo) | OK-I | I; grava até 2000 caracteres do corpo (retenção LGPD: ver ACOMPANHAMENTO) |

## 3. Prévia do painel (`plataforma/painel-previa`; um HTML com dados de exemplo)

**Toda a prévia é SIM**: não chama o servidor (`fetch` não aparece no código), nada persiste ao recarregar. Serve para aprovar telas e fluxos.
Bateria `qa/regressao.js`: 46/46 nesta auditoria (`docs/TESTES.md`).

| Módulo | Situação | Ligação com o servidor (quando ligar) |
|---|---|---|
| Início, Pedidos, Vendas/PDV | SIM | Pedidos e situação: rotas prontas (seção 2). PDV: NI no servidor |
| Produtos (ficha, sabores, ordem, fotos, estoque +/−, promoção) | SIM | Rotas prontas |
| Cupons e ofertas | SIM | Cupons: rota pronta; ofertas agendadas: NI no servidor |
| Entrega, pagamento, loja, mensagens, reserva | SIM | Frete, mensagens de entrega, reserva: prontas; demais: NI |
| Clientes / CRM, carrinho abandonado, e-mail | SIM | NI no servidor |
| Relatórios (Curva ABC, CMV, conversão...) | SIM | NI no servidor |
| Parceiros/afiliados, entrada por NF-e, leitor | SIM | NI no servidor |
| Lançamentos "incertos" do Olist (F-019) | NI | Rotas prontas, falta a tela |
| Equipe e login | SIM | Login pronto; papéis NI |

## 4. Integrações

Detalhe e o que falta para produção: `docs/INTEGRACOES.md`.
