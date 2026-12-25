# Acompanhamento da auditoria técnica integral

> **Para retomar:** leia esta página do começo ao fim, depois `METODOLOGIA.md`. A seção "Onde parou" diz o próximo passo exato.
> Estado do produto (fora da auditoria): `plataforma/ACOMPANHAMENTO.md`. Regras permanentes: `/CLAUDE.md`.

Branch: `claude/project-thread-9thjkr` · Início: 21/12/2026 · Responsável: sessão Claude do tópico "Auditar plataforma e preparar produção".

## Onde parou
- Etapa atual: **auditoria concluída (E12)**, classificação "Preparada para homologação" (`RELATORIO-FINAL.md`).
- Próximo passo exato: esperar as decisões do Fernando (lista em `RELATORIO-FINAL.md` > Pendências). Com o ok para publicar, levar `app.js`, `index.html` e páginas geradas
  desta branch para a branch do Pages, conferindo antes `comparar-visual.cjs` (igual) e `precos-loja-x-servidor.cjs` (8/8). Com a conta Cloudflare, seguir `plataforma/IMPLANTACAO.md`.

## Etapas
| Etapa | Situação | Data |
|---|---|---|
| E0 Preparação (branch, restauração, docs) | Concluída | 21/12 |
| E1 Mapeamento | Concluída (`docs/ARQUITETURA.md`) | 21/12 |
| E2 Linha de base | Concluída (ver Testes) | 21/12 |
| E3 Storefront no navegador | Concluída (jornada, preços, varredura, aparência) | 21/12 |
| E4 Regras comerciais | Concluída (`docs/REGRAS-DE-NEGOCIO.md`; 5 decisões pendentes) | 21/12 |
| E5 Servidor e banco | Concluída (F-006 a F-012, F-019, F-020) | 21/12 |
| E6 Painel | Concluída: prévia 46/46; toda simulada, não ligada ao servidor (`INVENTARIO.md`) | 21/12 |
| E7 Integrações | Concluída por documentação e simulador (`../INTEGRACOES.md`); real não validado | 21/12 |
| E8 Segurança | Concluída (segredos ok; F-011, F-016; cookie e papéis em `../PRODUCAO.md`) | 21/12 |
| E9 Desempenho | Concluída (F-021: −28% imagens na abertura) | 21/12 |
| E10 Correções | Concluída: 19 de 21 corrigidas, 2 aguardam decisão | 21/12 |
| E11 Produção | Concluída (`../PRODUCAO.md`, IMPLANTACAO revisado) | 21/12 |
| E12 Relatório final | Concluída (`RELATORIO-FINAL.md`) | 21/12 |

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
11–14. (feitos 21/12: INVENTARIO, INTEGRACOES, F-019 a F-021, PRODUCAO, RELATORIO-FINAL)
15. Depois de produção aprovada: tela dos lançamentos "incertos" no painel; papéis; retenção dos registros de webhook; carrossel do topo sob demanda.

## Correções realizadas
| Data | Falha | Commit | Testes |
|---|---|---|---|
| 21/12 | F-001, F-002 | (ver git log) | npm ci ok, 51/51, audit 0 |
| 21/12 | F-004 | (ver git log) | build --verificar: app.js igual |
| 21/12 | F-003, F-006 a F-012 | (ver git log) | servidor 63/63 (12 novos em `testes/auditoria.test.ts`; 10 falhavam no código antigo); migrações 0001–0006 aplicam em banco novo |
| 21/12 | F-013 a F-015 | (ver git log) | gerador: 99 páginas noindex, sitemap 254; varredura; aparência 12/12 igual |
| 21/12 | F-017, F-018 | (ver git log) | servidor 64/64; loja × servidor 8/8; aparência igual |
| 21/12 | F-019, F-020 | 87218ff | servidor 68/68; tsc ok |
| 21/12 | F-021 | 9bde5ef | aparência 12/12 igual; loja × servidor 8/8; jornada cel e PC ok |
| 21/12 | Publicação na loja (ok do Fernando) | Pages a791c9d | só app.js, index.html, páginas geradas, sitemap, 404, gerador; Actions success |
| 21/12 | Retenção de registros (Olist 30 d, Asaas 1 ano) | (ver git log) | servidor 69/69 |

## Decisões técnicas
- 21/12: Olist POST (lançamento que soma) nunca é repetido sozinho em falha de rede/5xx; fica "incerto" para a loja conferir (F-019).
- 21/12: `comparar-visual.cjs` rola a página antes do print, para comparar com as fotos sob demanda carregadas.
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
- Nenhuma.
