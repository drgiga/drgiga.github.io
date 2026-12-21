# Acompanhamento da auditoria técnica integral

> **Para retomar:** leia esta página do começo ao fim, depois `METODOLOGIA.md`. A seção "Onde parou" diz o próximo passo exato.
> Estado do produto (fora da auditoria): `plataforma/ACOMPANHAMENTO.md`. Regras permanentes: `/CLAUDE.md`.

Branch: `claude/project-thread-9thjkr` · Início: 21/12/2026 · Responsável: sessão Claude do tópico "Auditar plataforma e preparar produção".

## Onde parou
- Etapa atual: **E1/E2 concluídas → E5 (servidor: pedidos, idempotência, concorrência)**.
- Próximo passo exato: corrigir F-006 e os achados de concorrência/idempotência do servidor listados em "Fila de trabalho".

## Etapas
| Etapa | Situação | Data |
|---|---|---|
| E0 Preparação (branch, restauração, docs) | Concluída | 21/12 |
| E1 Mapeamento | Concluída (`docs/ARQUITETURA.md`) | 21/12 |
| E2 Linha de base | Concluída (ver Testes) | 21/12 |
| E3 Storefront no navegador | Em andamento | |
| E4 Regras comerciais | Não iniciada | |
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
1. F-006 base de CEP: falha de rede não pode derrubar o pedido; teste sem rede.
2. Número do pedido em concorrência (`MAX(numero)+1`): dois pedidos ao mesmo tempo → erro com mensagem errada ("último item").
3. Pedido repetido por clique duplo / reenvio: `POST /api/pedido` sem chave de idempotência.
4. Mudança de situação concorrente: duas confirmações ao mesmo tempo podem baixar o estoque duas vezes.
5. Webhook do Asaas: checagem de repetido não é atômica; pagamento que chega com pedido já expirado é ignorado em silêncio.
6. `GET /api/pedido/:id` público com número sequencial expõe situação e total de qualquer pedido.
7. Login: cookie `SameSite=Strict` não chega ao servidor se o painel ficar em outro site (github.io × workers.dev) → definir onde o painel é servido.
8. Papel `equipe` existe no banco, mas não há controle por papel nem rota para criar usuário.
9. Storefront: bateria de navegador (celular/tablet/PC), jornada até a mensagem do WhatsApp, cupons, frete, estoque.
10. Regras comerciais: conferir `local-api.ts` × `preco.ts` × textos da loja; cancelamento depois de separar não devolve estoque (regra a definir).

## Correções realizadas
| Data | Falha | Commit | Testes |
|---|---|---|---|
| 21/12 | F-001, F-002 | (ver git log) | npm ci ok, 51/51, audit 0 |
| 21/12 | F-004 | (ver git log) | build --verificar: app.js igual |

## Decisões técnicas
- 21/12: branch da auditoria = merge de x532q3 (servidor) + 3nnckl (loja no ar). Merge sem conflito (x532q3 só adicionava `plataforma/` e `CLAUDE.md`).
- 21/12: `overrides @types/node ^22` (só tipos) para `npm ci` funcionar no npm 10.
- 21/12: vitest 5 em vez de 4 (a 4 quebra o `npm install` do npm 10).
- 21/12: a loja no ar não é tocada; correções visuais ficam em "Aguardando decisão".

## Testes executados
Ver `docs/TESTES.md` (comandos e resultados por data).

## Interrupções
- Nenhuma até agora.
