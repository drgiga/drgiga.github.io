# Relatório final da auditoria integral (21/12/2026)

Branch `claude/project-thread-9thjkr` (não publicada). Pontos de restauração: loja no ar `67f6bee`, servidor antes da auditoria `9067f75`.
Detalhes: falhas em `FALHAS.md`, matriz em `INVENTARIO.md`, testes em `../TESTES.md`, produção em `../PRODUCAO.md`.

## Classificação final

**Preparada para homologação.**

- A **loja pública** segue apta como está (pedido pelo WhatsApp), e as correções desta auditoria estão prontas para publicar com aparência idêntica comprovada por print.
- O **servidor** está completo e coberto por 68 testes automáticos, incluindo concorrência, repetição e falhas de rede. Pode subir em ambiente de teste com chaves de sandbox.
- **Não está pronta para produção** porque: o painel é uma prévia com dados de exemplo e ainda não está ligado ao servidor; Olist e Asaas nunca foram exercitados contra
  o serviço real (bloqueado neste ambiente e sem contas); falta definir onde o painel fica (cookie de login) e as regras R1–R5.
  Nenhum desses itens foi testado aqui, então nenhum é apresentado como aprovado.

## Resumo executivo

- 21 falhas encontradas: 1 crítica, 8 altas, 8 médias, 4 baixas. **19 corrigidas com teste**; 2 aguardam decisão (F-005 CSS, F-016 chave do GitHub).
- A falha crítica (F-009): dois cliques simultâneos ao mudar a situação do pedido baixavam o estoque duas vezes. Corrigida dentro da transação do banco.
- Outras de impacto: número de pedido repetido em compras simultâneas (F-007), pedido duplicado por clique duplo (F-008), webhook do Asaas processando 2x
  ou perdendo pagamento fora do prazo (F-010), lançamento de estoque no Olist que podia duplicar (F-019), páginas "Produto não encontrado" no Google (F-013).
- Identidade visual: nenhuma mudança. Prova por comparação pixel a pixel em celular, tablet e PC.
- Nenhum serviço externo foi chamado e nenhuma cobrança foi feita. As correções da loja (aparência igual) foram publicadas depois, com ok do Fernando (21/12, Pages `a791c9d`).

## Números

| Item | Quantidade |
|---|---|
| Funcionalidades inventariadas | 46 (loja 17, servidor 20, painel 9 módulos) + 8 integrações |
| Com teste automático aprovado | 23 (loja 7 em navegador, servidor 16) |
| Conferidas por inspeção/navegador | 6 |
| Só na prévia (simuladas) | 8 módulos do painel |
| Não implementadas | 4 (estoque da loja baixar com pedido, pagamento online na loja, papéis, tela de "incertos") |
| Testes do servidor | 68 aprovados, 0 reprovados (eram 51 antes) |
| Loja × servidor (preço final em compra real no navegador) | 8/8 em celular, tablet e PC |
| Jornada do cliente | aprovada em celular e PC (só avisos do ViaCEP bloqueado no ambiente) |
| Prévia do painel | 46/46 |
| Aparência | 12/12 telas iguais |

## Falhas por gravidade

| Gravidade | Falhas | Situação |
|---|---|---|
| Crítica | F-009 | Corrigida |
| Alta | F-001, F-004, F-007, F-008, F-010, F-017, F-019 | Corrigidas (F-017: regra do cupom de frete ainda pendente, R1) |
| Alta | F-016 | **Decisão do Fernando** |
| Média | F-002, F-006, F-011, F-013, F-018, F-020, F-021 | Corrigidas |
| Média | F-005 | **Decisão do Fernando** |
| Baixa | F-003, F-012, F-014, F-015 | Corrigidas |

## Arquivos modificados (fora as 348 páginas geradas de produto/categoria)

- Servidor: `src/pedidos.ts`, `src/index.ts`, `src/asaas.ts`, `src/olist.ts`, `src/estoque.ts`, `src/preco.ts`, `src/util.ts`, `migrations/0006_idempotencia.sql`,
  `package.json`/lock, `vitest.config.ts`, testes novos `auditoria.test.ts`, `olist-escrita.test.ts`, `sem-rede.ts`.
- Loja: fonte agora no repositório (`plataforma/loja/`), `App.tsx` (h1 invisível, foto sob demanda), `shim/local-api.ts` (cupom sem regra), `app.js`, `index.html` (`?v=`),
  `_ferramentas/gerar-paginas.mjs`, `sitemap.xml`, `404.html`, testes de navegador em `plataforma/loja/testes/`.
- Prévia do painel: fonte no repositório (`plataforma/painel-previa/fonte`), caminho do `qa/regressao.js`.
- Documentação: `docs/` inteiro, `plataforma/ACOMPANHAMENTO.md`, `plataforma/IMPLANTACAO.md`.

## Melhorias implementadas (sem mudar o que o cliente vê)

Build da loja reproduzível e verificável; testes de navegador permanentes (preço, jornada, aparência, páginas, desempenho); suíte do servidor sem internet;
pedidos com número atômico e repetição segura; webhooks idempotentes; Olist sem duplicar lançamento; SEO (sitemap só com produtos visíveis, h1); −28% de imagens na abertura.

## Pendências (decisões do Fernando)

1. Onde o painel vai morar (mesmo endereço do servidor ou domínio próprio): bloqueia o login do painel.
2. R3 pagamento depois do prazo; R1 cupom de frete; R2 cancelamento depois de separado; R4 desconto de combo; R5 primeira compra por telefone.
3. F-016 chave do GitHub do `/ajustes`; F-005 publicar o CSS do fonte.
4. ~~Publicar as correções~~: autorizado e publicado em 21/12 (Pages `a791c9d`, build ok).
5. ~~Retenção dos registros~~: Olist 30 dias, Asaas 1 ano, no cron (`src/retencao.ts`, teste `retencao.test.ts`; servidor 69/69).
6. R4 (desconto de combo) já tinha sido decidido em 17/12: sem desconto. Fica desligado.

## Riscos residuais e dependências externas

Ver `../PRODUCAO.md` (riscos) e `../INTEGRACOES.md` (Olist, Asaas, GitHub, SuperFrete). Dependências de conta: Cloudflare, Olist, Asaas sandbox, token do GitHub.

## Checklist de implantação

`plataforma/IMPLANTACAO.md` (revisado nesta auditoria).
