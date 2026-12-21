# Prontidão para produção

Avaliação de 21/12/2026 (auditoria integral, branch `claude/project-thread-9thjkr`). **Nada foi implantado.** O passo a passo da implantação está em
`plataforma/IMPLANTACAO.md` ([F] = Fernando, [C] = Claude). Este documento diz o que está pronto, o que bloqueia e quais riscos ficam.

## Resumo

| Parte | Hoje | Pronto para produção? |
|---|---|---|
| Loja pública (drgiga.github.io) | No ar, pedidos pelo WhatsApp | **Sim**, como está. As correções desta auditoria (SEO, h1, cupom sem regra, fotos sob demanda) estão prontas na branch e esperam autorização para publicar |
| Servidor (Workers + D1 + KV) | Código completo e testado (68 testes), **não está no ar** | **Pronto para homologação** (subir com chaves de teste). Não para produção antes dos bloqueios abaixo |
| Painel admin | Prévia com dados de exemplo; servidor não ligado a ela | **Não.** Precisa ligar tela por tela às rotas reais |
| Olist | Código pronto, nunca falou com o Olist real | **Não.** Só depois de testar leitura e 1 escrita combinada |
| Asaas | Código pronto, nunca falou com o sandbox | **Não.** Só depois do roteiro completo no sandbox |

## Bloqueios (precisam ser resolvidos antes de produção)

1. **Contas e chaves (Fernando):** Cloudflare, app no Olist, sandbox do Asaas com chave nova, token do GitHub só para o servidor.
2. **Onde o painel vai morar (arquitetura, decisão do Fernando):** o login usa cookie `SameSite=Strict`, que o navegador não envia de `drgiga.github.io` para `*.workers.dev`
   (sites diferentes). Opções: (a) o próprio Worker serve o painel (mesmo endereço da API, nada a comprar); (b) domínio próprio com `painel.` e `api.` no mesmo `drgiga.com.br`.
   Afrouxar o cookie (`SameSite=None`) **não** é recomendado: o Safari bloqueia cookie de outro site e abre risco de CSRF.
3. **Painel ligado ao servidor:** hoje a prévia não salva nada. Cada tela precisa ser ligada e testada (incluindo a tela nova dos lançamentos "incertos" do Olist, F-019).
4. **Permissões por papel:** existe o papel `equipe`, mas nenhuma rota confere papel. Enquanto só houver o login do dono não há risco; antes de criar login de equipe, implementar.
5. **Validação real das integrações:** roteiros em `docs/INTEGRACOES.md` (Olist: leitura → 1 entrada/1 saída/1 promoção num produto combinado; Asaas: Pix, cartão, expirado, cancelado no sandbox).
6. **Decisões de regra comercial** em aberto (`docs/REGRAS-DE-NEGOCIO.md`, R1–R5): principalmente R3 (pagamento confirmado depois do prazo) antes de ligar o pagamento online.
7. **Um só sincronizador de estoque:** o outro projeto do Fernando também grava estoque no `dados.json`. Escolher um (a mescla de 3 vias protege, mas dois donos geram ruído).

## Riscos aceitos ou acompanhados

| Risco | Situação | O que fazer |
|---|---|---|
| Chave do GitHub do `/ajustes` no navegador (F-016) | Em aberto, decisão do Fernando | Recomendado: chave com validade curta já; desligar `/ajustes` quando o painel real entrar |
| `app.css` publicado não sai do fonte (F-005) | Em aberto | Publicar só `app.js` até o Fernando aprovar a troca do CSS |
| Webhook do Olist guarda até 2.000 caracteres do corpo, sem prazo de apagar | Registro técnico; pode conter dados de clientes | Definir prazo de retenção (sugestão: 30 dias) junto com a política de privacidade e apagar no cron |
| Estoque da loja não baixa com pedido do WhatsApp | Limite do modelo atual | Resolve quando o site chamar `/api/pedido` (reserva) |
| Pedido cancelado depois de separado não devolve estoque | Regra R2 em aberto | Decisão do Fernando |
| Valor da parcela é só informativo (`total/n` arredondado) | Igual ao Asaas no fim | Nenhum |
| Nome da loja fixo em `receipt.ts` ("DR. GIGA SUPLEMENTOS") | Só no recibo de impressão; contraria a regra 1c (revenda) | Trocar pelo nome da configuração quando mexer na loja de novo (muda texto público: precisa de ok) |
| Loja usa botões em vez de links para produtos/categorias | SEO: o Google acha as páginas pelo sitemap | Melhoria futura, muda comportamento do clique (precisa de ok) |

## Segurança (estado)

- Segredos: nenhum no código nem no histórico do git (varredura dos 85 commits em 21/12). Todos via segredos da Cloudflare (`docs/INTEGRACOES.md`).
- Login: PBKDF2, cookie `HttpOnly; Secure; SameSite=Strict`, bloqueio por tentativas (IP e e-mail). CORS só para `ALLOWED_ORIGINS`.
- Pedidos: preço sempre recalculado no servidor (teste diferencial contra o código da loja), número atômico, repetição segura (`Idempotency-Key`), consulta pública só com código do link.
- Webhooks: Asaas por token no cabeçalho (comparação em tempo constante) e idempotente; Olist por segredo na URL (o Olist não assina).
- `npm audit`: 0 vulnerabilidades (21/12).

## Desempenho (página inicial, celular 4G simulado)

| | Antes | Depois (branch) |
|---|---|---|
| Arquivos | 55 | 37 |
| Bytes (sem gzip) | 3.249 KB | 2.642 KB |
| Imagens | 2.162 KB | 1.554 KB |
| LCP | 3,2 s | 2,7 s |

`app.js` 703 KB (199 KB com gzip, o GitHub Pages comprime), `app.css` 279 KB (50 KB com gzip). Próximos ganhos possíveis, todos com conferência visual:
carrossel do topo baixar só a primeira arte, `app.css` do fonte (≈70 KB, depende de F-005), dividir o `app.js`.

## Como saber se está pronto (critério de entrada em produção)

- `cd plataforma/servidor && npm test` 100% e `npx tsc --noEmit` limpo.
- `node plataforma/loja/testes/precos-loja-x-servidor.cjs cel|tablet|pc` 8/8 e `comparar-visual.cjs` igual.
- Roteiros reais do Olist e do Asaas executados e registrados em `docs/TESTES.md`.
- Bloqueios 1–7 resolvidos ou aceitos por escrito pelo Fernando.
