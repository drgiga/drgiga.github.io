# Metodologia, escopo e critérios de conclusão da auditoria

Texto integral do pedido: [`PROMPT-MESTRE.md`](PROMPT-MESTRE.md). Este arquivo diz **como** a auditoria é executada.
O estado do trabalho fica em [`ACOMPANHAMENTO.md`](ACOMPANHAMENTO.md).

## 1. Regras que valem acima da auditoria
As regras permanentes do repositório estão em [`/CLAUDE.md`](../../CLAUDE.md) e prevalecem. Resumo:
- A aparência da loja pública não muda sem autorização expressa do Fernando (inclui textos, banners, layout, checkout).
- Regra comercial (preço, desconto, frete, cupom, prazo de reserva) não é inventada nem alterada: ambiguidades viram pergunta.
- Nada vai para produção nesta auditoria. A branch publicada pelo GitHub Pages **não** recebe push.
- Nenhum segredo (token, chave, senha) em código, documento ou commit. O repositório é público.
- Nenhuma operação real em sistemas externos (Olist, Asaas, GitHub API de escrita, WhatsApp).

## 2. Estratégia de branches e pontos de restauração
| Branch | Papel | Pode receber push da auditoria? |
|---|---|---|
| `claude/project-thread-3nnckl` | Publicada pelo GitHub Pages (loja no ar em drgiga.github.io) | **Não** (push = publicar) |
| `claude/project-thread-x532q3` | Servidor/painel (`plataforma/`) desenvolvido em 20–21/12 | Não (preservada) |
| `claude/project-thread-9thjkr` | **Branch da auditoria**: merge das duas acima + docs + correções | Sim |

Versão inicial preservada (o ambiente recusa tags, então o ponto de restauração é o hash):
- Loja publicada: `67f6bee9e3487723129994d6c07c15e6b868e13b` (branch do Pages, 21/12 03:29 UTC).
- Servidor/painel: `9067f756c3891f547506b121ad4bdd8da32746ac` (branch x532q3, 21/12 05:03 UTC).
- Início da branch da auditoria (merge sem conflitos das duas): `6887dce`.

Levar correções para a loja no ar (merge na branch do Pages) **só com autorização do Fernando**, e só o que não muda a aparência.
Rollback: `git revert <commit>` na branch da auditoria; a loja no ar não é afetada por nada desta branch.

## 3. Etapas
| # | Etapa | Saída |
|---|---|---|
| E0 | Preparação: branch, pontos de restauração, docs | este diretório |
| E1 | Mapeamento completo (arquitetura, módulos, dependências, integrações) | [`../ARQUITETURA.md`](../ARQUITETURA.md) |
| E2 | Linha de base: build limpo e testes existentes, antes de qualquer correção | ACOMPANHAMENTO (seção Testes) |
| E3 | Storefront: navegador real (Playwright/Chromium), celular, tablet, PC | INVENTARIO + FALHAS |
| E4 | Regras comerciais e financeiras (preço, Pix, cupom, leve-mais, frete, reserva) | [`../REGRAS-DE-NEGOCIO.md`](../REGRAS-DE-NEGOCIO.md) |
| E5 | Back-end e banco (servidor Workers + D1, migrações, transações, idempotência) | INVENTARIO + FALHAS |
| E6 | Painel admin (prévia + /ajustes) | INVENTARIO + FALHAS |
| E7 | Integrações (Olist, Asaas, GitHub, CEP, mapas, WhatsApp, SuperFrete) | [`../INTEGRACOES.md`](../INTEGRACOES.md) |
| E8 | Segurança (OWASP, segredos no histórico, LGPD) | FALHAS |
| E9 | Desempenho (medições antes/depois) | FALHAS |
| E10 | Correções confirmadas, com teste e regressão | FALHAS (status) |
| E11 | Prontidão para produção | [`../PRODUCAO.md`](../PRODUCAO.md) + `plataforma/IMPLANTACAO.md` |
| E12 | Validação final e relatório de homologação | `RELATORIO-FINAL.md` |

## 4. Método por falha (obrigatório)
Módulo → reproduzir → causa raiz → dependências → impacto → gravidade → solução → implementar → teste específico →
regressão → validar módulos vizinhos → documentar em [`FALHAS.md`](FALHAS.md) com evidência (comando, saída, print).
Uma falha só vira "Corrigida e validada" com evidência de teste executado.

Gravidade:
- **Crítica**: perda de dinheiro/dados, vazamento, venda/cobrança errada em produção, invasão.
- **Alta**: quebra uma jornada de compra ou administrativa, ou impede implantação/reprodução do build.
- **Média**: erro com contorno, inconsistência que confunde, risco condicionado.
- **Baixa**: qualidade, manutenção, cosmético sem impacto funcional.

## 5. Classificação das funcionalidades (matriz em [`INVENTARIO.md`](INVENTARIO.md))
Aprovada · Corrigida e validada · Reprovada · Parcialmente funcional · Não implementada · Não testada · Bloqueada por dependência externa.
Cada linha diz se a evidência é **teste executado** (T) ou **inspeção de código** (I). Nada não testado aparece como aprovado.

Estado das integrações: Implementada e testada · Implementada, não validada · Parcialmente implementada · Estruturalmente preparada · Simulada · Não implementada.

## 6. Ferramentas
- Servidor: `cd plataforma/servidor && npm ci && npm test && npx tsc --noEmit` (Vitest + Miniflare/wrangler).
- Loja: `plataforma/loja/build.sh` (bun + Tailwind 4) e testes de navegador em `testes/` (Playwright + Chromium do ambiente).
- Painel (prévia): `node plataforma/painel-previa/qa/regressao.js <index.html>`.
- Rede do ambiente: drgiga.github.io, api.tiny.com.br e afins são bloqueados; a loja é testada servindo o repositório localmente.

## 7. Critérios de conclusão
A auditoria termina quando:
1. Todas as funcionalidades do inventário têm status e tipo de evidência.
2. Toda falha Crítica/Alta está corrigida e validada, ou registrada como dependente de decisão/infra externa com o que falta.
3. Build limpo do servidor e da loja funciona a partir do repositório, e todos os testes automatizados passam.
4. A identidade visual da loja foi conferida (comparação de prints antes/depois) sem diferença não autorizada.
5. Checklist de implantação e relatório final entregues, com classificação fundamentada de prontidão.

## 8. Decisões de escopo
- 21/12: a auditoria anterior (Claude Doc "Auditoria da plataforma Dr. Giga", 20/12) é usada como entrada; não é refeita, é verificada contra o código atual.
- 21/12: a branch da auditoria junta loja publicada + servidor para que uma cópia limpa contenha a plataforma inteira.
