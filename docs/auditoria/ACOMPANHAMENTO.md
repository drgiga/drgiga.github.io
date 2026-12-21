# Acompanhamento da auditoria técnica integral

> **Para retomar:** leia esta página do começo ao fim, depois `METODOLOGIA.md`. A seção "Onde parou" diz o próximo passo exato.
> Estado do produto (fora da auditoria): `plataforma/ACOMPANHAMENTO.md`. Regras permanentes: `/CLAUDE.md`.

Branch: `claude/project-thread-9thjkr` · Início: 21/12/2026 · Responsável: sessão Claude do tópico "Auditar plataforma e preparar produção".

## Onde parou
- Etapa atual: **E6 (prévia do painel) e E7 (integrações)**.
- Próximo passo exato: rodar a regressão da prévia (`plataforma/painel-previa/build.sh` + `qa/regressao.js`), inventariar telas simuladas × reais,
  depois `docs/INTEGRACOES.md` (Olist/Asaas contra a documentação oficial).

## Etapas
| Etapa | Situação | Data |
|---|---|---|
| E0 Preparação (branch, restauração, docs) | Concluída | 21/12 |
| E1 Mapeamento | Concluída (`docs/ARQUITETURA.md`) | 21/12 |
| E2 Linha de base | Concluída (ver Testes) | 21/12 |
| E3 Storefront no navegador | Concluída (jornada, preços, varredura, aparência) | 21/12 |
| E4 Regras comerciais | Concluída (`docs/REGRAS-DE-NEGOCIO.md`; 5 decisões pendentes) | 21/12 |
| E5 Servidor e banco | Em andamento | |
| E6 Painel | Não iniciada | |
| E7 Integrações | Não iniciada | |
| E8 Segurança | Em andamento (segredos no histórico: ok) | |
| E9 Desempenho | Não iniciada | |
| E10 Correções | Em andamento | |
| E11 Produção | Não iniciada | |
| E12 Relatório final | Não iniciada | |

## Linha de base (21/12, antes das correções)
| Item | Resultado |
|---|---|
| Servidor `npm ci` | **Falhou** (F-001) |
| Servidor `npm install && npm test` | 51/51 passaram |
| Servidor `tsc --noEmit` | Sem erros |
| Servidor `npm audit` | 3 vulnerabilidades (F-002) |
| Loja: fonte no repositório | Não existia (F-004) |
| Loja: build do fonte = publicado | `app.js` igual byte a byte; `app.css` diferente (F-005) |
| Segredos no histórico git (todas as branches, 85 commits) | Nenhum padrão de token/chave encontrado |
| Dados pessoais no repositório | Só e-mails fictícios de teste |

## Fila de trabalho (próximos itens, em ordem)
1–6. (feitos 21/12: F-006 a F-012)
7. Login: cookie `SameSite=Strict` não chega ao servidor se o painel ficar em outro site (github.io × workers.dev) → definir onde o painel é servido.
8. Papel `equipe` existe no banco, mas não há controle por papel nem rota para criar usuário.
9–10. (feitos 21/12: F-013 a F-018, testes de navegador, REGRAS-DE-NEGOCIO)
11. Prévia do painel: regressão, telas simuladas × ligadas ao servidor, permissões.
12. Integrações: Olist v3 e Asaas contra documentação oficial; o que falta para produção.
13. Desempenho: tamanho dos arquivos, tempo de carga (medir antes/depois), imagens.
14. PRODUCAO.md + revisão do IMPLANTACAO.md; relatório final.

## Correções realizadas
| Data | Falha | Commit | Testes |
|---|---|---|---|
| 21/12 | F-001, F-002 | (ver git log) | npm ci ok, 51/51, audit 0 |
| 21/12 | F-004 | (ver git log) | build --verificar: app.js igual |
| 21/12 | F-003, F-006 a F-012 | (ver git log) | servidor 63/63 (12 novos em `testes/auditoria.test.ts`; 10 falhavam no código antigo); migrações 0001–0006 aplicam em banco novo |
| 21/12 | F-013 a F-015 | (ver git log) | gerador: 99 páginas noindex, sitemap 254; varredura; aparência 12/12 igual |
| 21/12 | F-017, F-018 | (ver git log) | servidor 64/64; loja × servidor 8/8; aparência igual |

## Decisões técnicas
- 21/12: branch da auditoria = merge de x532q3 (servidor) + 3nnckl (loja no ar). Merge sem conflito (x532q3 só adicionava `plataforma/` e `CLAUDE.md`).
- 21/12: `overrides @types/node ^22` (só tipos) para `npm ci` funcionar no npm 10.
- 21/12: vitest 5 em vez de 4 (a 4 quebra o `npm install` do npm 10).
- 21/12: a loja no ar não é tocada; correções visuais ficam em "Aguardando decisão".
- 21/12: número do pedido por contador atômico (`UPDATE ... RETURNING`), não por MAX+1. Pode deixar buracos na numeração quando um pedido falha (aceitável).
- 21/12: idempotência por cabeçalho `Idempotency-Key` gravado no mesmo lote do pedido (garantia do banco, não do KV).
- 21/12: `GET /api/pedido/:id` passa a exigir o código do link Acompanhar (contrato novo; nenhuma página usava a rota sem código).

## Testes executados
Ver `docs/TESTES.md` (comandos e resultados por data).

## Interrupções
- Nenhuma até agora.
