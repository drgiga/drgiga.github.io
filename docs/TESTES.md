# Testes da plataforma

Tudo roda a partir de uma cópia limpa do repositório. Nenhum teste usa internet, cobra dinheiro ou escreve em sistema externo
(Olist, Asaas, GitHub, WhatsApp são simulados ou interceptados).

## Como rodar
| Bateria | Comando | O que cobre |
|---|---|---|
| Servidor (unidade + integração, D1 local) | `cd plataforma/servidor && npm ci && npm test` | preço (diferencial contra a loja), catálogo banco↔dados.json, mescla, login, pedidos, reserva, Asaas simulado, Olist simulado, entrega, rastreio, variações, **auditoria** (concorrência, idempotência, webhook) |
| Tipos do servidor | `cd plataforma/servidor && npx tsc --noEmit` | compilação TypeScript |
| Migrações em banco novo | `cd plataforma/servidor && npm run migrar:local` | 0001–0006 aplicam do zero |
| Build da loja | `plataforma/loja/build.sh --verificar` | compila do fonte e compara com `/app.js` e `/app.css` publicados |
| Integridade dos arquivos da loja | `python3 plataforma/loja/testes/integridade-arquivos.py` | ids/SKUs únicos, preços/promoções válidos, fotos e pacotes existem, descrições, sitemap, páginas de produto, SKUs citados em cupons/leve mais/combos/selos |
| Loja × servidor (navegador) | `python3 -m http.server 8080` na raiz e `node plataforma/loja/testes/precos-loja-x-servidor.cjs cel\|tablet\|pc` | compra real no Chromium até a mensagem do WhatsApp; o TOTAL tem de ser igual ao do `preco.ts` (8 cenários: Pix, cartão, dinheiro, PRIMEIRA10, leve mais, cupom × leve mais, frete pago, frete grátis) |
| Jornada do cliente (navegador) | `node plataforma/loja/testes/qa-jornada.cjs cel\|pc` | menus, busca, filtros, favoritos, sabor, quantidade, carrinho, validações do checkout, CEP, voltar do celular, envio, recarregar |
| Varredura de páginas | `node plataforma/loja/testes/varredura-paginas.cjs pc\|cel [N]` | erro de JS, arquivo 404, imagem quebrada, alt, nome acessível, h1, links internos |
| Aparência igual | `node plataforma/loja/testes/comparar-visual.cjs js\|css\|ambos` | prints da loja publicada × recém-compilada, pixel a pixel (celular, tablet, PC) |
| Desempenho | `node plataforma/loja/testes/medir-desempenho.cjs` | página inicial: arquivos, KB por tipo, FCP e LCP (celular 4G simulado e PC) |
| Prévia do painel | `plataforma/painel-previa/build.sh && node plataforma/painel-previa/qa/regressao.js plataforma/painel-previa/dist/index.html` | 46 testes × 2 telas da prévia |

Observação: no ambiente do Claude o ViaCEP/BrasilAPI são bloqueados; a loja cai na base própria de CEP e mostra "preencha o endereço" para CEP fora dela.
Os avisos `ERR_TUNNEL_CONNECTION_FAILED` na jornada vêm disso, não da loja.

## Histórico de execuções
| Data | Bateria | Resultado |
|---|---|---|
| 21/12 | Servidor, antes das correções | `npm ci` falhou (F-001); com `npm install`: 51/51 |
| 21/12 | Servidor, depois de F-001 a F-012 | 63/63; `tsc` ok; `npm audit` 0 |
| 21/12 | Testes novos da auditoria contra o código ANTIGO | 10 de 12 falharam (reprodução das falhas) |
| 21/12 | Migrações em banco novo | 0001–0006 ok |
| 21/12 | Build da loja | `app.js` igual byte a byte ao publicado; `app.css` diferente (F-005) |
| 21/12 | Loja × servidor | cel 8/8, tablet 8/8, pc 8/8 |
| 21/12 | Jornada do cliente (cel) | 43 passos ok; cupom no carrinho foi trocado por "cupom só no pagamento" (regra vigente) |
| 21/12 | Integridade dos arquivos | 304 produtos, 0 problemas |
| 21/12 | Varredura (pc 88 páginas, cel 64) | 0 erro de JS, 0 imagem quebrada, 0 arquivo 404; h1 ausente na home (corrigido) e nas páginas de produto fora da vitrine (F-013) |
| 21/12 | Aparência igual (app.js com F-014) | 12/12 telas iguais (1 diferença de 3×9 px no carrossel, não repetiu em 2 novas rodadas: animação) |
| 21/12 | Servidor depois de F-019/F-020 | 68/68; `tsc` ok |
| 21/12 | Desempenho home (`medir-desempenho.cjs`, celular 4G) | antes 55 arquivos/3.249 KB/LCP 3,2 s; depois 37/2.642 KB/LCP 2,7 s (F-021) |
| 21/12 | Aparência com F-021 (rolando a página) | 12/12 iguais (carrossel do PC oscilou 1 vez, igual na repetição) |
| 21/12 | Loja × servidor e jornada com F-021 | cel 8/8; jornada cel e PC ok (só avisos ViaCEP/BrasilAPI bloqueados) |
