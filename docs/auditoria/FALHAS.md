# Registro de falhas da auditoria

Formato: ID · gravidade · módulo · status. Cada falha tem reprodução, causa raiz, impacto, solução e evidência.
Status: Aberta · Corrigida e validada · Aguardando decisão (Fernando) · Bloqueada (dependência externa) · Aceita (risco documentado).
Falhas da auditoria anterior (20/12, Claude Doc) que já foram resolvidas não são repetidas aqui.

| ID | Grav. | Módulo | Resumo | Status |
|---|---|---|---|---|
| F-001 | Alta | Servidor / build | `npm ci` falhava: lock fora de sincronia (`@types/node`) | Corrigida e validada |
| F-002 | Média | Servidor / dependências | 3 vulnerabilidades (2 críticas) em ferramentas de teste (vitest/tinypool) | Corrigida e validada |
| F-003 | Baixa | Servidor / scripts | `npm run e2e` aponta para `testes/e2e.mjs`, que não existe | Aberta |
| F-004 | Alta | Loja / versionamento | Código-fonte da loja e da prévia do painel fora do repositório | Corrigida e validada |
| F-005 | Média | Loja / CSS publicado | `app.css` no ar não é reproduzível e não tem 13 classes usadas pelo código | Aguardando decisão (muda visual) |
| F-006 | Média | Servidor / pedidos | Falha de rede ao buscar a base de CEP derruba o pedido inteiro (500) | Aberta |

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
- `package.json` tem `"e2e": "node testes/e2e.mjs"`; o arquivo não existe. Tratamento: substituir pela bateria de navegador criada nesta auditoria (ver TESTES).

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
- **Status:** a corrigir na etapa E5.
