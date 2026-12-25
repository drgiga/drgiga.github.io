# Registro de falhas da auditoria

Formato: ID · gravidade · módulo · status. Cada falha tem reprodução, causa raiz, impacto, solução e evidência.
Status: Aberta · Corrigida e validada · Aguardando decisão (Fernando) · Bloqueada (dependência externa) · Aceita (risco documentado).
Falhas da auditoria anterior (20/12, Claude Doc) que já foram resolvidas não são repetidas aqui.

| ID | Grav. | Módulo | Resumo | Status |
|---|---|---|---|---|
| F-001 | Alta | Servidor / build | `npm ci` falhava: lock fora de sincronia (`@types/node`) | Corrigida e validada |
| F-002 | Média | Servidor / dependências | 3 vulnerabilidades (2 críticas) em ferramentas de teste (vitest/tinypool) | Corrigida e validada |
| F-003 | Baixa | Servidor / scripts | `npm run e2e` aponta para `testes/e2e.mjs`, que não existe | Corrigida e validada |
| F-004 | Alta | Loja / versionamento | Código-fonte da loja e da prévia do painel fora do repositório | Corrigida e validada |
| F-005 | Média | Loja / CSS publicado | `app.css` no ar não é reproduzível e não tem 13 classes usadas pelo código | Corrigida em 24/12 sem mudar o visual (pedaço 2 da divisão da loja) |
| F-006 | Média | Servidor / pedidos | Falha de rede ao buscar a base de CEP derruba o pedido inteiro (500) | Corrigida e validada |
| F-007 | Alta | Servidor / pedidos | Dois pedidos ao mesmo tempo pegam o mesmo número: um falha com "acabou o último item" | Corrigida e validada |
| F-008 | Alta | Servidor / pedidos | Sem idempotência: clique duplo/reenvio cria dois pedidos e reserva o estoque duas vezes | Corrigida e validada |
| F-009 | Crítica | Servidor / estoque | Mudança de situação simultânea (2 cliques, painel + cron) baixa/devolve estoque duas vezes | Corrigida e validada |
| F-010 | Alta | Servidor / Asaas | Webhook: aviso repetido simultâneo processado 2x; pagamento após expirar ignorado em silêncio; falha no meio perdia o aviso | Corrigida e validada |
| F-011 | Média | Servidor / segurança | `GET /api/pedido/DGn` público e sequencial expõe situação e valor de qualquer pedido | Corrigida e validada |
| F-012 | Baixa | Servidor / testes | Testes dependiam de internet (buscavam drgiga.github.io) | Corrigida e validada |
| F-013 | Média | Loja / SEO | 99 produtos fora da vitrine (sem foto/sem categoria) tinham página indexável e estavam no sitemap, mas abrem "Produto não encontrado" | Corrigida e validada (falta publicar) |
| F-014 | Baixa | Loja / SEO e acessibilidade | Página inicial sem título h1 | Corrigida e validada (falta publicar) |
| F-015 | Baixa | Loja / SEO | Gerador de páginas copiava o `canonical` da home para o `404.html` quando rodado de novo | Corrigida e validada |
| F-016 | Alta | `/ajustes` / segurança | Chave do GitHub (escrita no repositório) guardada sem prazo no `localStorage` do mesmo domínio da loja | Aguardando decisão |
| F-017 | Alta | Regras / cupons | Cupom tipo "frete" (o painel permite cadastrar) dava total `NaN` ou desconto inventado na loja e no servidor | Corrigida e validada (regra R1 pendente) |
| F-018 | Média | Testes / duplicidade | Teste diferencial de preço usava uma cópia antiga do código da loja (já faltavam e-mail e aviso de carrinho) | Corrigida e validada |

---

## F-001 · Alta · `npm ci` do servidor falhava
- **Reprodução:** `cd plataforma/servidor && npm ci` → `EUSAGE ... lock file's @types/node@18.19.130 does not satisfy @types/node@26.6.12`.
- **Causa raiz:** o pacote `cloudflare` (dependência do wrangler) pede `@types/node ^18` como dependência aninhada, e o npm 10 grava o lock de um jeito que o próprio `npm ci` recusa.
- **Impacto:** instalação limpa (CI/CD, novo profissional) impossível; só `npm install` funcionava.
- **Solução:** `overrides: { "@types/node": "^22" }` no `package.json` (só tipos; não muda código em execução) e lock regenerado.
- **Evidência:** `rm -rf node_modules && npm ci` → ok; `npm test` 51/51; `npx tsc --noEmit` sem erros (21/12).

## F-002 · Média · vulnerabilidades nas ferramentas de teste
- **Reprodução:** `npm audit` → tinypool ≤2.1.1 (crítica, prototype pollution → RCE), @vitest/mocker (moderada).
- **Impacto:** só ambiente de desenvolvimento/CI (não vai para o Worker em produção), mas roda em máquina com acesso ao repositório.
- **Solução:** vitest `^3` → `^5.1.2` (a 4.x não instala no npm 10 por bug do arborist com peer deps).
- **Evidência:** `npm audit` → 0 vulnerabilidades; `npm test` 51/51.

## F-003 · Baixa · script `e2e` sem arquivo
- `package.json` tinha `"e2e": "node testes/e2e.mjs"`; o arquivo não existia. Removido; `db:local` virou `migrar:local`. Testes de navegador da loja: ver `docs/TESTES.md`.

## F-004 · Alta · fonte da loja e da prévia fora do repositório
- **Reprodução:** a raiz do repositório só tinha `app.js`/`app.css` compilados; o fonte (`App.tsx`, `shim/`) e a prévia do painel existiam só na pasta de arquivos do projeto do Claude.
- **Impacto:** uma cópia limpa do repositório não permitia recompilar, revisar ou testar a loja; risco de perda do fonte.
- **Solução:** fonte versionado em `plataforma/loja/` (com `build.sh --verificar`) e prévia em `plataforma/painel-previa/fonte/` (com `build.sh`).
- **Evidência:** `plataforma/loja/build.sh --verificar` → `IGUAL app.js` (byte a byte com o publicado em 67f6bee).

## F-005 · Média · `app.css` publicado não sai do fonte
- **Reprodução:** `plataforma/loja/build.sh --verificar` → `DIFERENTE app.css`. O publicado (279 KB) é o CSS do Muse com regras coladas à mão no fim; o build gera 71 KB.
- **Achado:** faltam no CSS publicado 13 classes que o código usa: `left-2`, `fill-[#f5b301]`, `ease-in`, `ease-in-out`, `h-0`, `lg:w-[23%]`, `sm:grid`,
  `sm:max-w-[480px]`, `sm:overflow-visible`, `sm:w-[30%]`, `sm:w-full`, `z-[4]`, `mb-1` (fora da camada). Exemplo visível: o selo "Fórmula limpa"
  dos cartões fica colado na borda esquerda (sem `left-2`), 8 px fora do lugar previsto no código. Comparação de prints (home, categoria, produto;
  celular 390 px e PC 1366 px): só o selo muda nas telas testadas.
- **Impacto:** cada mudança futura exige colar CSS à mão; estilos do código podem não aparecer no ar sem ninguém notar.
- **Solução proposta:** publicar o `app.css` gerado pelo build (corrige os 13 estilos). **Muda a aparência (pouco)** → precisa do ok do Fernando (regra 1 do CLAUDE.md).
  Enquanto isso, quem publicar a loja deve publicar só o `app.js` e manter o `app.css` atual.

## F-006 · Média · base de CEP do servidor sem tratamento de falha de rede
- **Onde:** `plataforma/servidor/src/pedidos.ts` (`contexto().coordsCep`): `fetch(SITE_URL/cep/...)` sem `try/catch`.
- **Impacto:** se o GitHub Pages oscilar, o `POST /api/pedido` com entrega devolve erro 500 em vez de seguir com "frete a combinar". Os testes também
  dependem de rede (tentam buscar drgiga.github.io).
- **Solução:** `try/catch` em volta do `fetch`; sem a base, o frete fica "a combinar" (mesmo comportamento de CEP desconhecido).
- **Evidência:** `testes/auditoria.test.ts` "F-006" (rede derrubada → 200 com `shippingStatus: to-confirm`); falhava antes.

## F-007 · Alta · número do pedido em compras simultâneas
- **Reprodução:** 8 `POST /api/pedido` em paralelo → alguns 500/409 `UNIQUE constraint failed: pedidos.numero`, cliente lia "Alguém acabou de comprar o último item".
- **Causa raiz:** `SELECT MAX(numero)+1` seguido de `INSERT` em passos separados (condição de corrida).
- **Solução:** migração `0006` cria `contadores`; `UPDATE contadores SET valor=... RETURNING valor` é atômico; se o número já existir, tenta o próximo (até 5x).
  A mensagem de "último item" agora só aparece quando é falta de estoque (CHECK).
- **Evidência:** teste "8 pedidos simultâneos" (falhava antes; passa depois).

## F-008 · Alta · pedido repetido por clique duplo / reenvio
- **Causa raiz:** `POST /api/pedido` não tinha chave de idempotência.
- **Solução:** cabeçalho `Idempotency-Key` (opcional, 8–100 caracteres; liberado no CORS). A chave entra no mesmo lote do pedido (tabela `pedido_chaves`,
  chave primária): repetição devolve a 1ª resposta (`repetido: true`); simultânea recebe 409 "já está sendo registrado"; se o pagamento online falhar ao abrir,
  a chave é apagada para o cliente tentar de novo. **Pendente para quando o site chamar o servidor:** o site deve gerar uma chave por tentativa de compra.
- **Evidência:** 3 testes em `auditoria.test.ts` (mesma chave em sequência e em paralelo; chave inválida).

## F-009 · Crítica · estoque baixado/devolvido duas vezes
- **Reprodução:** `mudarSituacao(id,"separando")` duas vezes em paralelo → estoque −4 para pedido de 2; o mesmo com cancelar (reserva devolvida 2x, roubando
  reserva de outro pedido) e com o cron expirando a reserva enquanto a loja confirma.
- **Causa raiz:** as instruções de estoque eram montadas com o estado lido antes do lote e rodavam sem condição; só o `UPDATE pedidos ... WHERE situacao=?` era condicional.
- **Solução:** toda instrução de estoque do lote só age se o pedido ainda está na situação lida e se a reserva ainda está ativa (subconsulta dentro da transação);
  evento e uso de cupom só são gravados se a mudança aconteceu; quem perde a corrida recebe 409 "pedido acabou de ser alterado".
- **Evidência:** 3 testes de concorrência em `auditoria.test.ts` (falhavam antes).

## F-010 · Alta · webhook do Asaas
- **Problemas:** (1) checagem "já processado" e gravação eram passos separados → dois avisos iguais ao mesmo tempo processavam 2x; (2) `CHECKOUT_PAID` com pedido já
  expirado/cancelado era marcado "ignorado" — dinheiro recebido sem ninguém saber; (3) se o processamento quebrasse no meio, o aviso ficava marcado e a nova tentativa do Asaas era descartada.
- **Solução:** marca atômica (`INSERT OR IGNORE` antes de processar); pagamento fora do prazo grava `pagamento_status='pago'` + evento "ATENÇÃO ... estornar ou reativar"
  (não inventa regra: só registra e alerta); em erro a marca é apagada para o reenvio funcionar.
- **Não verificado (depende do sandbox real):** o valor pago no aviso não é conferido com o total do pedido — o formato exato do evento `CHECKOUT_PAID` precisa ser confirmado no sandbox (ver INTEGRACOES).
- **Evidência:** 2 testes em `auditoria.test.ts` + os testes antigos do Asaas.

## F-011 · Média · consulta pública de pedido
- **Reprodução:** `GET /api/pedido/DG1001`, `DG1002`... devolvia situação, pagamento e total de qualquer pedido.
- **Solução:** exige `?c=<código do link Acompanhar>` (o mesmo devolvido em `acompanharUrl` ao criar o pedido); sem código ou errado → 404.
- **Evidência:** teste "consulta pública de pedido"; testes antigos atualizados para mandar o código.

## F-012 · Baixa · testes dependiam de internet
- `testes/sem-rede.ts` (setup do Vitest) serve a base de CEP do repositório e bloqueia qualquer outra chamada externa. A suíte não abre mais conexões.

## F-013 · Média · páginas "Produto não encontrado" no Google
- **Reprodução:** abrir `/produto/riot-dose-bs005/` (ou `/produto/whey-1kg-level-up-lev01/`) → tela "Produto não encontrado"; a página está no `sitemap.xml` e sem `noindex`.
- **Causa raiz:** `_ferramentas/gerar-paginas.mjs` gerava página para todo produto ativo; o app só mostra produto com foto, com categoria (`pc` falso) e de categoria visível
  (`storefrontBlockReason` no App.tsx). 99 de 304 produtos caem fora da vitrine (a maioria sem foto).
- **Impacto:** Google indexa ~100 páginas vazias ("soft 404"), o que derruba a qualidade do site na busca; cliente que chega pelo Google vê "não encontrado".
- **Solução:** o gerador usa a mesma regra da vitrine (inclusive fotos embutidas do App.tsx): produto fora da vitrine continua com página (link antigo abre o app),
  mas com `noindex` e fora do sitemap. Quando o produto ganhar foto, rodar o gerador de novo e ele volta ao sitemap.
- **Evidência:** gerador → "304 produtos (99 fora da vitrine...)", sitemap 353 → 254 endereços; `integridade-arquivos.py` ok. Só muda o `<head>` (sem mudança visual).
- **Atenção ao Fernando:** 99 produtos ativos estão invisíveis na loja por falta de foto/categoria (lista: `python3 plataforma/loja/testes/integridade-arquivos.py` + regra acima). Não é falha técnica; é cadastro.

## F-014 · Baixa · página inicial sem h1
- **Solução:** `<h1 class="sr-only">` com o nome da loja (vem de `config.loja.nome`, nada fixo no código), só para leitor de tela e Google.
- **Evidência:** `comparar-visual.cjs js` → 12/12 telas iguais; varredura: home com 1 h1; loja × servidor 8/8 depois do build.

## F-015 · Baixa · `canonical` no 404
- Rodar o gerador duas vezes colocava `<link rel="canonical" href="/">` no `404.html` (sinal contraditório com `noindex`). O gerador agora tira o canonical do 404.

## F-016 · Alta · chave do GitHub no navegador (`/ajustes`)
- **Achado (inspeção + leitura do código):** `/ajustes/index.html` guarda a chave fine-grained do GitHub em `localStorage['drgiga-painel-token']` sem prazo.
  A chave tem escrita no repositório que **publica a loja**. Qualquer script que rode em `drgiga.github.io` (mesma origem da loja, das páginas de teste,
  de bibliotecas como Leaflet e ZXing) consegue lê-la. Isso contradiz a regra 3 do `CLAUDE.md` ("nunca no navegador").
- **Verificado:** não achei XSS na loja: o único HTML inserido vem de `descricoes.json` (conteúdo da própria loja); o cupom de impressão
  (`#cupom-...`) converte todos os campos para texto/número antes de montar a página (`receipt.ts`). O risco é de exposição, não de exploração conhecida.
- **Opções (decisão do Fernando, muda o uso do `/ajustes`):** (a) guardar só durante a aba aberta (`sessionStorage`) e pedir a chave a cada uso;
  (b) manter, mas criar a chave com validade curta (30 dias) e só "Contents" deste repositório; (c) desligar o `/ajustes` quando o painel com servidor entrar.
  Recomendação: (b) já, (c) na implantação.

## F-017 · Alta · cupom de frete grátis sem regra
- **Reprodução:** cupom `{codigo:"FRETEZERO", tipo:"frete"}` (aceito por `validarCupons` e oferecido na prévia do painel) → `Math.min(undefined, subtotal)` = **NaN**
  no servidor; na loja virava desconto fixo de `valor`.
- **Solução:** loja e servidor só aceitam `percent` e `fixed`; outro tipo é recusado com "Esse cupom ainda não vale no site...". Cadastro continua possível.
  Falta o Fernando definir a regra (REGRAS-DE-NEGOCIO R1).
- **Evidência:** `auditoria.test.ts` "F-017"; loja × servidor 8/8; aparência igual.

## F-018 · Média · teste diferencial com cópia velha da loja
- `testes/referencia/local-api.site.ts` era cópia manual e já divergia da loja publicada. Agora o teste importa `plataforma/loja/src/shim/local-api.ts` (o código real) e a cópia foi apagada.

## F-019 · Alta · lançamento de estoque no Olist podia duplicar
- **Reprodução (teste):** `olist()` repetia qualquer pedido HTTP que desse erro de rede ou 5xx, inclusive o `POST /estoque/{id}`, que **soma** (entrada/saída).
  Quando o Olist grava mas a resposta se perde (502/queda), a nova tentativa lançava a mesma entrada duas vezes. Na fila (`enviarPendentes`) o item voltava para
  `erro` e o cron reenviava de novo.
- **Causa raiz:** a regra de nova tentativa não diferenciava leitura/substituição (GET/PUT, que podem repetir) de lançamento (POST, que não pode).
- **Solução:** GET e PUT continuam tentando de novo (rede, 429, 5xx). POST só repete em 429 (pedido recusado antes de processar); em rede/5xx vira
  `OlistIncerto` e o lançamento fica com `olist_status='incerto'`, fora do reenvio automático. A loja decide no painel:
  `GET /api/admin/estoque/incertos` lista; `POST /api/admin/estoque/incertos/:id` com `{acao:"ja_gravado"}` (fecha sem reenviar) ou `{acao:"reenviar"}` (volta para a fila). Tudo vai para a auditoria.
- **Pendente:** a prévia do painel ainda não tem a tela desses "incertos" (entra junto quando o painel for ligado ao servidor).
- **Evidência:** `testes/olist-escrita.test.ts` (3 testes: POST 502 = 1 chamada e `incerto`; "já gravado"/"reenviar"; GET 503 repete). Suíte 68/68.

## F-020 · Média · tirar promoção mandava `precoPromocional: 0`
- A documentação oficial (`PUT /produtos/{id}/preco`, https://api-docs.erp.olist.com/api-reference/produtos/atualizar-preço-do-produto) aceita `null` para o campo.
  Mandar `0` pode ser lido como "promoção a R$ 0,00". Agora vai `null`. O teste antigo que esperava `0` foi corrigido.
- **Evidência:** `olist-escrita.test.ts` "F-020" e `estoque-olist.test.ts`. **Não validado contra a API real** (sem acesso ao Olist neste ambiente).

## F-021 · Média · fotos de todos os produtos baixavam ao abrir a loja
- **Medição (Chromium, iPhone 13, rede 4G simulada 150 ms/16 Mbps, CPU 4x mais lenta, servidor local sem gzip):** a página inicial baixava 55 arquivos / 3.249 KB,
  dos quais 2.162 KB de imagens, porque só 9 de 67 imagens tinham `loading="lazy"`. O cartão de produto (`ProductCard`) não tinha.
- **Solução:** `loading="lazy" decoding="async"` na foto do cartão de produto. Nada mais muda.
- **Depois:** 37 arquivos / 2.642 KB (imagens 1.554 KB, −28%); FCP 1.328 → 1.036 ms; LCP 3.192 → 2.672 ms (uma medição cada, valores indicativos). PC: 60 → 52 arquivos.
- **Aparência:** `comparar-visual.cjs js` (agora rola a página para carregar as fotos antes do print, nos dois lados) → 12/12 telas iguais; uma diferença
  intermitente no carrossel do topo no PC (gira sozinho) sumiu na repetição. Loja × servidor 8/8; `qa-jornada` cel e PC ok (só os avisos do ViaCEP bloqueado aqui).
- **Não publicado** (vai junto com a próxima publicação aprovada). Script de medida: `plataforma/loja/testes/medir-desempenho.cjs`.
- **Fica para decisão:** o carrossel do topo baixa todas as artes de uma vez (≈410 KB no celular). Deixar só a primeira imediata muda o momento em que a
  próxima arte aparece; precisa de conferência visual antes.
