# Arquitetura da plataforma Dr. Giga

Mapa verificado contra o código em 21/12/2026 (auditoria, etapa E1). Atualize quando a estrutura mudar.

## 1. Visão geral

```
                 Cliente (celular/PC)
                        │ HTTPS
        ┌───────────────▼────────────────┐
        │ Loja pública (GitHub Pages)     │  drgiga.github.io  ← branch claude/project-thread-3nnckl
        │ index.html + app.js + app.css   │  React 19 compilado (fonte: plataforma/loja/src)
        │ dados.json  descricoes.json     │  catálogo + configuração (fonte da verdade HOJE)
        │ combos.json  c/ g/ cep/         │  fotos, galerias base64, base de CEP da RMR
        │ produto/ categoria/ ...         │  páginas estáticas p/ SEO (_ferramentas/gerar-paginas.mjs)
        │ /ajustes (painel de frete)      │  grava dados.json direto no GitHub com token do Fernando
        └───────┬─────────────────────────┘
                │ pedido = mensagem pronta no WhatsApp (wa.me, mesma aba)
                ▼
          WhatsApp da loja ──► Fernando lança no Olist (manual ou skill "lançar pedido")

  ┌───────────────────────── PREPARADO, NÃO IMPLANTADO ─────────────────────────┐
  │ Servidor plataforma/servidor (Cloudflare Workers + D1 + KV)                  │
  │  /api/pedido (preço recalculado no servidor, reserva de estoque)             │
  │  /api/admin/* (login, produtos, cupons, frete, pedidos, estoque, Olist)      │
  │  Asaas (checkout + webhook), Olist v3 (OAuth, leitura; escrita c/ flag),     │
  │  publicar → dados.json no GitHub (mescla de 3 vias)                          │
  │ Painel (prévia clicável, artifact) — telas ainda NÃO ligadas ao servidor     │
  │ Páginas plataforma/paginas/acompanhar e /entregador (sobem com o servidor)   │
  └──────────────────────────────────────────────────────────────────────────────┘
```

Projeto paralelo (fora deste repositório): "controle de estoque Olist" grava o estoque no `dados.json` da branch publicada.
Por isso o `dados.json` do repositório pode estar mais novo que qualquer cópia local: **sempre puxar antes de publicar**.

## 2. Módulos e onde estão

| Módulo | Pasta / arquivo | Tecnologia | Estado |
|---|---|---|---|
| Loja (storefront) compilada | `/index.html`, `/app.js`, `/app.css`, `/404.html` | React 19, TanStack Query 5, lucide-react, Tailwind 4 | No ar |
| Fonte da loja | `plataforma/loja/src/` (App.tsx = liga as telas; Vitrine.tsx = página inicial e listas; Inicio.tsx, Combos.tsx e Parceria.tsx = seções; Topo.tsx = menu e barras; Filtros.tsx; Marcas.tsx = carrossel e páginas de marca; navegacao.tsx = objetivos e endereços; Produto.tsx = página do produto; cartao.tsx = cartão do produto; Carrinho.tsx = carrinho e finalização; contas.ts = preço, cupom, Pix e frete; comum.tsx = o que várias telas usam; `shim/` com a "API local") | TS/React, build com bun | Versionada a partir desta auditoria |
| Dados da loja | `/dados.json` (produtos `id,sku,n,b,c,pr,pp,st,v[]...` + `config`), `/descricoes.json`, `/combos.json` | JSON estático | No ar |
| Imagens | `/c/N.webp` (fotos), `/g/N.json` (galerias em base64), `/cat/` | WebP | No ar |
| Base de CEP | `/cep/{50a..54b}.json` (RMR 50000–54999, com coordenadas) | JSON | No ar |
| Páginas de SEO | `/produto/<slug>/`, `/categoria/<chave>/`, `/ofertas/`, `/mais-vendidos/`, `/favoritos/`, `sitemap.xml`, `robots.txt` | HTML gerado por `_ferramentas/gerar-paginas.mjs` | No ar |
| Painel de frete | `/ajustes/index.html` | HTML+JS, API do GitHub com token fine-grained digitado pelo Fernando | No ar |
| Páginas de teste | `/teste-entrega/` (mapa do motoboy, Leaflet), `/teste-leitor/` (código de barras, ZXing) | HTML | No ar, não indexadas |
| Servidor | `plataforma/servidor/src/*.ts`, `migrations/*.sql`, `wrangler.toml` | Cloudflare Workers, D1 (SQLite), KV | Testado localmente, sem deploy |
| Painel admin (prévia) | `plataforma/painel-previa/` (fonte) + `qa/` (testes Playwright) | HTML/JS único | Modelo clicável (dados de exemplo) |
| Páginas do servidor | `plataforma/paginas/acompanhar`, `plataforma/paginas/entregador` | HTML | Não publicadas |
| Registro de mudanças da loja | `plataforma/loja-mudancas/` | diffs | Histórico |

## 3. Loja: fluxo interno

- `main.tsx` monta o app; `shim/local-api.ts` substitui o servidor original do Muse: lê `dados.json`, calcula cupom, Pix,
  "leve mais, pague menos", frete por faixa (distância em linha reta CEP→loja pela base `cep/`, depois ViaCEP/BrasilAPI) e monta o pedido.
- O pedido **não é gravado em servidor**: vai como texto para `wa.me/<número da config>` na mesma aba; o aparelho guarda
  histórico em `localStorage` (`drgiga-pedidos`, `drgiga-carrinho`, `drgiga-cupom`, `drgiga-favoritos`, `drgiga-cep`, `drgiga-vistos`).
- Rotas: caminhos reais (`/produto/<slug>/`), com compatibilidade para links antigos com `#`.
- Efeitos (`shim/banner-fx.ts`, `cart-fly.ts`, `delight*.ts`, `novidades*.ts`, `pull-to-refresh.ts`) são módulos independentes.
- Build: `plataforma/loja/build.sh` (bun build → `app.js`; Tailwind CLI → `app.css`). Ver FALHAS F-004/F-005 sobre reprodutibilidade.

## 4. Servidor: rotas

Públicas: `GET /api/saude` · `POST /api/pedido` (cabeçalho opcional `Idempotency-Key`) · `GET /api/pedido/:id?c=<código do link Acompanhar>` · `GET /api/acompanhar/:token[/foto]` ·
`GET|POST /api/entregador/:token` · `POST /api/asaas/webhook` · `POST /api/olist/webhook/:segredo` · `GET /api/olist/retorno` ·
`POST /api/admin/instalar` (SETUP_TOKEN) · `POST /api/admin/entrar`.

Painel (cookie `dg_sessao` HttpOnly/Secure/SameSite=Strict ou `Authorization: Bearer`; escrita exige `Origin` permitido):
`sair`, `eu`, `importar`, `produtos` (GET, PATCH, variações, foto do sabor, desfazer promo só no site), `cupons` (GET/PUT),
`config/frete` (PUT), `pedidos` (lista, detalhe, situação, rastreio, entrega), `ajustes/mensagens-entrega`, `ajustes/reserva`,
`auditoria`, `integracoes`, `olist/conectar`, `olist/sincronizar`, `estoque` (ajuste, desfazer só no site, enviar pendentes, histórico), `publicar`.

Cron (`17 */3 * * *`): expira reservas, renova token do Olist, envia fila de ajustes, sincroniza Olist→banco.

## 5. Banco (D1) — migrações `0001`–`0005`
`categorias`, `produtos` (CHECK `reservado <= estoque`), `variacoes`, `config`, `clientes` (1 por telefone), `pedidos`,
`pedido_itens`, `pedido_eventos`, `cupom_usos`, `admins` (papel dono/equipe), `sessoes` (hash do token), `tentativas_login`,
`auditoria`, `eventos_externos` (idempotência de webhooks), `integracoes`; 0002 fila de sincronização/ajustes; 0003 entregas;
0004 rastreio; 0005 posição do motoboy; 0006 `pedido_chaves` (idempotência) e `contadores` (número do pedido atômico).

## 6. Variáveis e segredos (servidor)
Variáveis (`wrangler.toml`): `SITE_URL`, `ALLOWED_ORIGINS`, `ASAAS_ENV`, `PAGAMENTO_ONLINE`, `OLIST_ESCRITA`, `PUBLICAR_SITE`,
`GITHUB_REPO`, `GITHUB_BRANCH`, `OLIST_REDIRECT_URI`. Segredos (só na Cloudflare): `SETUP_TOKEN`, `CHAVE_CRIPTO`, `ASAAS_API_KEY`,
`ASAAS_WEBHOOK_TOKEN`, `OLIST_CLIENT_ID`, `OLIST_CLIENT_SECRET`, `OLIST_WEBHOOK_SEGREDO`, `GITHUB_TOKEN`.
A loja estática não tem variáveis de ambiente: tudo vem de `dados.json` → `config`.

## 7. Dependências entre módulos (o que quebra o quê)
- `dados.json` é lido pela loja, pelo `/ajustes`, pelo projeto de estoque e (no futuro) pelo servidor → mudança de formato quebra todos.
- `preco.ts` (servidor) replica `local-api.ts` (loja); o teste diferencial `testes/preco.test.ts` usa a cópia em `testes/referencia/local-api.site.ts`
  — **se a loja mudar uma regra, atualizar a referência e o servidor juntos**.
- `catalogo.ts` garante banco ↔ `dados.json` byte a byte; `mesclar.ts` evita atropelar o projeto de estoque e o `/ajustes`.
- Páginas de SEO dependem de rodar `_ferramentas/gerar-paginas.mjs` quando entra produto novo.
