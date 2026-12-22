# Acompanhamento da plataforma Dr. Giga

Atualizado: 21/12/2026. Ler antes de continuar o trabalho; não repetir o que está em "Concluído e validado".
Auditoria completa (não refazer): https://claude.ai/artifact/TyHMUoR5WGgcwRsBvJTbA7
Prévia clicável do painel: https://claude.ai/artifact/NRrpGUqWeC1KoKwrCcrM1o (fonte em /mnt/project-files/painel/previa-completa/)

## Situação das integrações
| Item | Situação | O que falta |
|---|---|---|
| Servidor + banco (Cloudflare Workers + D1) | Preparado e testado localmente | Conta Cloudflare (Fernando) e deploy |
| Login do painel | Preparado e testado | Deploy + SETUP_TOKEN |
| Pedido registrado com reserva de estoque | Preparado e testado | Deploy; site passar a chamar /api/pedido (sem mudar visual; pedir ok) |
| Asaas (Pix, cartão 3x, webhook, estorno) | Preparado; testado com Asaas simulado | Conta sandbox, chave nova, teste real no sandbox, depois produção |
| Olist (OAuth, leitura de produtos/estoque/preço) | Preparado; NÃO testado contra a API real | App no Olist (client id/secret), liberar hosts, 1ª conexão |
| Olist pelo TOKEN da API v2 (22/12, só leitura do estoque) | Pronto e testado com Olist simulado (src/olist-v2.ts, 94/94) | Fernando salvar o segredo OLIST_TOKEN no GitHub (copiar o token que já existe; não gerar outro) |
| Olist: enviar pedido | Aguardando | Precisa da conexão real para mapear contato, vendedor e forma de pagamento |
| Publicar painel → site (dados.json via GitHub) | Preparado e testado (mescla de 3 vias) | GITHUB_TOKEN e PUBLICAR_SITE=ligado |
| SuperFrete | Aguardando | Token e definição de embalagens |
| Telas do painel ligadas ao servidor | Aguardando | Hoje a prévia é só modelo; ligar tela por tela após o deploy |

## Concluído e validado
- 22/12: teste final de pagamento no servidor (POST /api/pedido/teste; Pix pela InfinitePay em src/infinitepay.ts, pago só após /payment_check; cartão do teste sempre no sandbox do Asaas). Falta o Fernando salvar INFINITEPAY_API_KEY e INFINITEPAY_HANDLE nos segredos do GitHub. Commit e2a3fd7.
- 22/12: com PAGAMENTO_ONLINE ligado, cartão só online (sem maquininha, nem na retirada). Commit 8c36cc0.
- 22/12: revisão do painel (2ª rodada): motivo da entrada/saída/balanço vai ao histórico; descrição mudada avisa que não vai ao site (publicar descrição = pendente); aba Lucro e estoque com aviso até o custo real; Início sem avaliação falsa e sem "Exemplo"; Venda no balcão (PDV) guardada até criar pedido junto com a baixa.
- [x] 20/12 Auditoria (16 problemas, matriz Olist, plano 5 etapas, revisão dos 16 módulos) — doc acima.
- [x] 20/12 Prévia: 8 bugs corrigidos (QA-01 a QA-08) e bateria de 12 testes x 2 telas (24/24). Ver painel-previa/qa/registro-qa.md.
- [x] 20/12 Servidor (`plataforma/servidor`), 20/20 testes:
  - preco.ts: cálculo igual ao do site (teste diferencial com 503 carrinhos reais).
  - catalogo.ts: banco ↔ dados.json idêntico byte a byte (dados de 18/12 e de 20/12).
  - mesclar.ts: publicação não atropela o projeto de estoque nem a página /ajustes; conflito bloqueia.
  - auth.ts: PBKDF2, cookie HttpOnly/SameSite, bloqueio após 5 erros, instalação com código único, proteção CSRF.
  - pedidos.ts: reserva de estoque garantida pelo banco (último pote não vende duas vezes), transições de situação, baixa ao separar, devolução ao cancelar/expirar.
  - asaas.ts: checkout sandbox, webhook com senha e sem processar duas vezes, estorno registrado.
  - validar.ts: cupom, frete e produto validados no servidor.

- [x] 20/12 Prazo da reserva do pedido pelo WhatsApp: 24 h (decisão do Fernando), ajustável no painel (Configurar > Pedido e checkout; servidor: GET/PUT /api/admin/ajustes/reserva, 1–168 h, no KV, com histórico). Depois do prazo só libera o estoque, não cancela. Testes: servidor 21/21, prévia R13 (26/26).

- [x] 20/12 Estoque e promoção nos dois sentidos com o Olist (regra final do Fernando: "sincronizado indo e voltando, com opção de mexer no site sem alterar no Olist").
  - Ajuste de estoque no painel vai ao Olist como ENTRADA/SAÍDA (POST /estoque/{id}), soma com o que acontece lá; nunca sobrescreve.
  - "Só no site": vira ajuste_local por cima do número do Olist (loja = Olist + ajuste_local + ajustes na fila). Desfazer volta ao Olist.
  - Promoção igual: mudou no painel vai ao Olist (PUT /produtos/{id}/preco), salvo "só no site" (promo_local=1); preço normal vem do Olist.
  - Sem OLIST_ESCRITA ou sem Olist conectado, os ajustes ficam na fila e a leitura do Olist não os apaga. Cron 3/3 h: envia fila e lê estoque+preço+promoção.
  - Código: migrations/0002, src/estoque.ts, sincronizarDoOlist. Testes: estoque-olist.test.ts (14). Servidor 35/35.

- [x] 20/12 Extras dos sabores (aprovados pelo Fernando): esconder só no site (variacoes.ativo=0, some do dados.json, estoque e Olist iguais), ordem (variacoes.ordem), foto própria (img do sabor; arquivo sobe ao GitHub antes do dados.json na publicação). Rotas PATCH /api/admin/produtos/:id/variacoes e PUT .../variacoes/foto. Testes variacoes.test.ts (4). Servidor 39/39. Prévia: tela "Ordem, fotos e esconder", regressão 32/32.
  - Atenção: se o outro projeto (estoque Olist) reconstruir a lista de sabores no dados.json, pode trazer de volta um sabor escondido. Resolver quando a plataforma assumir o estoque.

- 20/12 23h Pedidos na prévia: filtros com etiquetas, ações em vários pedidos, alertas na linha, cartões no celular (prévia 1797805617-cec1, R18, 36/36). Depois (Fernando): abas salvas, linha do tempo/notas, ordenar e escolher colunas no PC. No servidor: filtros/seleção/situação em massa usam as rotas de pedidos já existentes; alertas vêm de pago/reserva/data da última mudança.

- 20/12 23h Entrega por motoboy (Fernando: tudo que NÃO depende da API oficial do WhatsApp): servidor src/entrega.ts + migração 0003 (link "Acompanhe seu pedido" por pedido; link do entregador sem app para Saí / Entreguei / Não consegui, foto e localização opcionais, vence em 3 dias ou 24 h após entregue, "gerar outro link" invalida o antigo; link de app de entrega; mensagens wa.me prontas e editáveis com {link} obrigatório). Páginas novas em plataforma/paginas/acompanhar e /entregador (NÃO publicadas: mostrar ao Fernando antes; preencher meta api-base na implantação). Prévia: cartão "Entrega por motoboy" no pedido + Configurar > Pedido e checkout > mensagens. Testes: entrega.test.ts (6), npm test 45/45; prévia R21 (42/42). Prints: /mnt/project-files/entrega-motoboy/.
- 20/12 23h20 Acompanhar pedido para TODAS as entregas (Fernando gostou das etapas "estilo iFood"): migração 0004 (pedidos.rastreio_empresa/url + tabela rastreio_eventos), situação nova em_transito, src/rastreio.ts (lê frases do rastreio → postado/transito/saiu/entregue/problema; grava sem repetir; Postado → Em trânsito → Entregue sozinho; "problema" só avisa). Rotas admin POST /api/admin/pedidos/:id/rastreio e PUT .../rastreio-info; POST /api/pedido devolve acompanharUrl (botão "Acompanhar meu pedido" da tela final: o shim do site deve mapear acompanharUrl → result.trackUrl). Página do cliente: etapas de 6 passos p/ transportadora, código + empresa + link, "Por onde passou", aviso de problema. FALTA: consulta automática ao provedor (SuperFrete/Melhor Envio, conta do Fernando) e, no painel, campos empresa/link ao marcar Postado + "Lançar rastreio". Testes rastreio.test.ts (4), npm test 50/50. Teste real sem servidor no ar: drgiga.github.io/teste-entrega/ (Pages 353e3a1).
- 20/12 23h50 Mapa ao vivo do motoboy próprio (Fernando): migração 0005 (entregas.pos_lat/lng/em, distancia_entrega_m). Página do entregador manda a posição a cada ~15 s enquanto aberta e "Saiu para entrega" (watchPosition + leitura a cada 20 s; aviso verde "O cliente vê você no mapa", Desligar/Ligar); servidor aceita 1 a cada 10 s. Página do cliente: mapa Leaflet 1.9.4 local (/leaflet/, publicar junto) + OpenStreetMap (exige Referer: referrerPolicy no tileLayer; volume alto → trocar por provedor de mapas pago/grátis com chave), "Chega em uns N min" (linha reta x1,35 a 22 km/h até o CEP), atualiza a cada 15 s sem redesenhar; posição some após 15 min ou ao entregar; o endereço/posição do cliente não vai para a página. Entreguei: GPS marcado por padrão; a mais de 1 km do CEP grava alerta no histórico e entregaDoPedido.entregueLonge (falta mostrar no painel). Testes 51/51. Teste sem servidor: /teste-entrega/ (posição no link) e /teste-entrega/?v=demo (simulação).

- [x] 21/12 DIRETRIZ: sistema será revendido, ERP opcional (CLAUDE.md regra 1c). Prévia: Configurar > "Estoque e integração" com "Central do estoque: Olist / Este sistema" (troca com confirmação e registro no histórico; sem ERP somem os cartões do Olist e o "Só no site").
- [x] 21/12 Entrada por nota na prévia (Gerenciar > Estoque > Dar entrada, e no Criar): XML da NF-e lido de verdade no navegador (nfeProc/NFe, emitente, itens, cEAN/cEANTrib, caixa fechada pelo qTrib, lote e validade do rastro), chave de acesso com dígito módulo 11, nota de exemplo no formato oficial. Liga item por código de barras, caixa fechada ou ligação lembrada por fornecedor (CNPJ + código do fornecedor); itens sem par travam "Dar entrada" até ligar ou ignorar. Confere quantidade, custo, margem no Pix e validade (alerta < 90 dias); confirmação antes/depois; custo médio, último ou não mudar; bloqueia nota repetida; desfazer com confirmação. Destino conforme a central (Olist, fila se o Olist cair, ou este sistema). Teste: painel-previa/qa/entrada-nota-teste.js (39 x 2 telas). Prévia 1797827227-9139, regressão 46/46.
  - Falta no servidor: baixar a nota pela chave e listar notas emitidas contra o CNPJ (Distribuição DF-e da SEFAZ com certificado A1 da loja, guardado só em segredo); gravar entrada no Olist (POST /estoque tipo E com custo) quando a central for o Olist; tabela de notas e de ligações fornecedor→SKU no D1.

## Pontos de restauração
- a5e12a4 (Pages, 22/12): preço do item não corta mais no carrinho do celular (?v=c49f; volta: cbedb37). A correção está em loja/src/App.tsx desta entrega: não gerar a loja sem ela.
- 66a1396 (20/12): servidor + CLAUDE.md + QA da prévia, 20/20 testes.
- cf97bc2 (20/12): estoque e promoção nos dois sentidos, 35/35.
- (22/12) Clientes, Financeiro, Início e Relatórios reais; publicar cupons/frete/pagamento/letreiro/loja/cores (servidor 86/86, prévia 46/46).
- 44817b0 (22/12): painel real (login, produtos, estoque, pedidos) + pedido do site no painel; servidor 77/77. Loja no Pages 986ded6 (?v=1264).

## Em andamento
- (22/12) Pedido de teste: faixa do painel > "Pedido de teste" (criar, marcar nº como teste, apagar). Teste fica fora de vendas/relatórios/clientes, sem estoque, sem Olist (migração 0011, src/pedido-teste.ts). Olist: categorias fora do "Aplicar" (KV olist2:fora; Dr. Giga = acessorios, Fernando 22/12), escolhidas na janela "Estoque do Olist". Balanço do Olist TERMINADO (Fernando 22/12).
- (22/12) Clientes e compras do Olist pelo token (src/olist-v2-clientes.ts, migração 0010; só leitura). Etapas: contatos → pedidos → itens de cada pedido (1 consulta por pedido, mais novos primeiro, cancelado pulado) → ficha (celular, aniversário; quem comprou primeiro) → depois o que mudou a cada 10 min. Cron a cada minuto, até 15 consultas por minuto (estoque primeiro). /api/admin/clientes junta Olist + site (mesmo celular ou e-mail vira uma ficha; pedido do site já lançado no Olist, até 3 dias e valor parecido, conta 1 vez). Andamento na janela "Estoque do Olist". Fernando autorizou usar o token (22/12 03h58 UTC).
- (22/12) Estoque do Olist pelo token da API v2 (o app da v3 travou no Olist): o servidor lê aos poucos (lista → sabores → saldo; depois só o que mudou, a cada 5 min; até 25 consultas por vez), guarda em olist_itens e NÃO muda a loja. Painel: botão "Estoque do Olist" na faixa mostra o que muda, o que fica igual e o que não tem par (sabor casado pelo nome da grade; SKU aprendido ao aplicar). "Aplicar" pede confirmação; na 1ª vez o painel vira o dono do estoque (cópia do site para, loja usa /api/estoque na hora) e liga "Seguir o Olist sozinho". TEMPO REAL: aviso "Atualização de estoque" do Olist (Webhooks) em /api/olist/estoque/<segredo do KV olist2:aviso; só o dono copia no painel>; o aviso só dispara a leitura (conteúdo não é usado). Com isso ligado, + / − do painel só com "Só no site". Antes de aplicar: Fernando confere (balanço do Olist não terminado). Depois: avisar o outro projeto para parar de gravar estoque no site.
- (22/12, decidido pelo Fernando) Estoque: Olist → PAINEL → site. Passo 1 no ar (3be4d5f): painel copia o dados.json do site a cada 10 min (src/espelho-site.ts; só quando muda; + / − do painel recusa com aviso enquanto a cópia está ativa). Passo 2: Fernando cria o app no Olist e salva OLIST_CLIENT_ID/OLIST_CLIENT_SECRET nos segredos do GitHub (o workflow sobe); botão "Conectar Olist" na faixa do painel (3013a54). Passo 3: segredo LOJA_GITHUB_TOKEN → painel publica estoque no site, KV dono:estoque=plataforma, e o outro projeto PARA de gravar estoque (Fernando confirmou "Sim").

## Pendente (ordem de execução)
1. Deploy na Cloudflare (depende da conta) → importar catálogo → criar login do dono.
2. Ligar as telas do painel ao servidor: Pedidos, Cupons, Frete, Produtos (visibilidade, categoria, regras).
3. Olist: conectar, rodar comparação em modo "simular", conferir SKUs sem par, depois "aplicar".
4. Quando a plataforma assumir o estoque: o outro projeto (estoque Olist) para de gravar estoque no dados.json (KV dono:estoque=plataforma), senão os dois brigam.
4b. Pedido do site precisa ir ao Olist (OLIST_ESCRITA) para a baixa aparecer lá; até lá, a leitura do Olist pode devolver ao site o que a loja já baixou ao separar.
5. Asaas sandbox ponta a ponta; depois produção.
6. (FEITO 22/12, modo espelho) O site manda cópia de cada pedido do WhatsApp para POST /api/pedido/site (shim/painel-pedido.ts, <meta name="painel-servidor">; keepalive, text/plain, nunca bloqueia). Pedido espelho: controla_estoque=0 (não reserva nem baixa, porque o estoque ainda é do outro projeto/Olist), ref_site = nº da mensagem. Quando a plataforma assumir o estoque, trocar para /api/pedido completo:
   Site chamar /api/pedido no fechamento (sem mudar aparência) → pedidos e relatórios reais. Mandar `Idempotency-Key` (uma por tentativa de compra) e usar `?c=` do acompanharUrl para consultar o pedido (auditoria 21/12, docs/auditoria/FALHAS.md F-008/F-011).
7. SuperFrete, SEO (páginas com endereço próprio — muda URLs, pedir ok), gerenciador de imagens.

## Decisões pendentes do Fernando (regra comercial)
- (resolvido 20/12) Estoque e promoção: dois sentidos + "só no site".
- Confirmar com o Fernando: entrada de estoque no Olist usa o preço de custo do Olist como valor unitário.
- Limite de usos e "primeira compra" passam a valer por telefone quando o site usar o servidor.

## Para aprovação (melhorias visuais da loja pública — NÃO aplicar sem ok)
- 22/12: MODO MANUTENÇÃO (Fernando: "site realmente fora do ar"; a faixa de fora do horário foi DESCARTADA). Botão No ar / Em manutenção em Configurar > Dados da loja, com confirmação digitada; loja consulta o servidor e só fecha com "sim" explícito (servidor fora = loja no ar); servidor recusa pedidos em manutenção. Sai/volta em até 15 s (novas visitas) e 1 min (página aberta). Proposta e imagem: Claude Doc https://claude.ai/artifact/4RePrbJcxsKj8SMhW9owHu. Mesma doc: categorias Olist x loja e códigos de barras repetidos/faltando.

- 21/12 (prévia): carrinho abandonado no painel (Clientes > Carrinhos abandonados; Configurar > Mensagens automáticas). Para aprovação do Fernando (muda a loja): pedir e-mail opcional no checkout; faixa "seu carrinho está te esperando"; site enviar o carrinho ao servidor ao preencher nome e WhatsApp (atualizar política de privacidade). Servidor: tabela de carrinhos, cron da sequência de e-mail, serviço de e-mail, WhatsApp API só se ele decidir.
- (APROVADO 20/12) Tirar o # dos endereços (SEO), links antigos com # continuam abrindo, visual igual. Em andamento.

## Controles do painel (regra 1b do CLAUDE.md)
- 22/12 Cupom só em alguns produtos e página do parceiro (aprovado pelo Fernando; migração 0019): Clientes > Parceiros > Editar > "Onde o cupom vale" (uma linha de produtos ou a loja toda), marca, produtos marcados um a um, frase e nome da página. Ficha do parceiro: enviar no WhatsApp, copiar link, ver página. Grava em config.cupons[]: `skus` (onde desconta; sem o campo = loja toda) e `pagina` {nome, titulo, marca}. Link: `/?nutri=CUPOM` (guarda a indicação 30 dias no aparelho; preços da visita já com o cupom). Regra: o cupom soma com o Pix, não soma com outro cupom nem com o "leve mais" nos produtos que ele cobre; os outros produtos do carrinho seguem com o preço e o "leve mais" deles. Crédito do parceiro = só o pago nos produtos do cupom (pedidos.base_cupom, gravado na venda). Produto novo da marca começa fora do cupom. O cupom com página vai para o dados.json público CIFRADO com o próprio código ({selo, dados}; servidor/src/selo.ts cifra ao publicar, loja/src/shim/selo.ts abre): sem o link ou o código ninguém lê o desconto, o parceiro nem os produtos. No banco e no painel ele é normal. Quem abriu o link vê o preço com cupom também na loja completa (confirmado pelo Fernando 22/12). **ORDEM DE PUBLICAÇÃO: primeiro a loja (app.js), depois o servidor/painel.** A loja antiga ignora `skus` e daria o desconto na loja toda.
- 22/12 Desconto do Pix e cupom: Configurar > Pagamento e recebimento > Condições de pagamento (número inteiro 0 a 30; 0 desliga, sem chave) e Cadastrar > Cupons > "Soma com o Pix · mudar" (config.cupons[].somaComPix=false; sem o campo = soma). Mesma conta em loja/src/shim/local-api.ts, loja/src/App.tsx e servidor/src/preco.ts (teste diferencial). Corrigido junto: o liga/desliga do cupom na tela não mudava nada. Fica fixo em "5% OFF no Pix" só a descrição das páginas para Google/WhatsApp (_ferramentas/gerar-paginas.mjs): regerar se o percentual mudar. Observação: com o Pix DESLIGADO nas formas de pagamento, a loja não dá o desconto no dinheiro, mas preco.ts dá; hoje não afeta (o servidor só calcula pagamento online).
- 22/12 Parceiros (src/parceiros.ts, migração 0016): cadastro, desconto do cliente (= percentual do cupom, publica no site) e crédito do parceiro, os dois editáveis. O benefício é CRÉDITO NA LOJA em reais, nunca dinheiro (Fernando). Base = produtos pagos (subtotal − cupom − Pix), sem frete; libera com o pedido entregue ou retirado. Mudar o crédito só vale para vendas novas. Venda em que o "leve mais" venceu o cupom também conta (pedidos.cupom_digitado; pedidos do site dependem do app.js com typedCoupon).
- 22/12 Site no ar / Em manutenção: Configurar > Dados da loja (só o dono; confirmação digitada MANUTENÇÃO; link "abrir o site" com ?ver= para o dono ver o site normal). Loja: /manutencao.js em todas as páginas; GET /api/loja/estado; só fecha com manutencao:true.
- Mensagens da entrega por motoboy (cliente e entregador): Configurar > Pedido e checkout (KV ajuste:msgsEntrega, rota /api/admin/ajustes/mensagens-entrega).
- E-mail no checkout (21/12, NO AR: Pages 67f6bee ?v=ca9c, opcional por escolha do Fernando; cashback futuro vai precisar do e-mail): config.checkoutEmail {ativo, obrigatorio} no dados.json (sem a chave = ligado e opcional). Painel: Configurar > Pedido e checkout ("Pedir e-mail" + "E-mail obrigatório"). Vai na mensagem do WhatsApp ("E-mail: ...") e no placeOrder como customerEmail (servidor ainda precisa gravar esse campo no pedido/cliente).
- Cupom no link do Compartilhar (21/12, prévia 1797824652-193e): escolhe cupom já cadastrado; mensagem leva o código e o link ganha ?cupom=X antes do #lista- (testado: site de hoje ignora e abre a lista normal). FALTA no site/servidor: ler ?cupom= e aplicar sozinho (validar no servidor).
- Financeiro: baixa em lote só com a mesma forma de pagamento (21/12, prévia 1797824652-193e); dinheiro com entregador fica no "Acertar". Servidor: baixa no Olist em lote só com OLIST_ESCRITA e ok do Fernando.
- Aviso "Seu carrinho está te esperando" (21/12, NO AR: Pages 67f6bee): config.carrinhoEspera {ativo, minutos (padrão 30), titulo}. Painel: Configurar > Mensagens automáticas > "Aviso no site". Site usa localStorage drgiga-carrinho-ts e sessionStorage drgiga-lembrete-carrinho (1x por visita). Código e testes: /mnt/project-files/loja-email-carrinho/codigo/.
- (22/12) Painel publica no site: cupons (ligar/desligar, novo com % ou R$, mínimo, 1ª compra, validade), faixas de frete, retirada, Pix %, parcelas, formas de pagamento, letreiro (mensagens, ligado, velocidade), nome/WhatsApp/horário/endereço da loja, 3 cores. Botão Publicar grava e publica na hora (POST /api/admin/config/publicar; se não publicar, o banco volta). Bloqueados com aviso: cupom de frete grátis (R1 pendente) e limite de usos (site não controla). E-mail no checkout (pedir / obrigatório) e produtos (mostrar/esconder no site e promoção) também publicam (preço, produto novo e cópia não: o painel avisa). Editor da loja: banners (texto, botão, destino, ligado, ordem, tempo), faixa de benefícios, parcerias e objetivos (textos) publicam; imagem nova, banner/parceria/objetivo novo, agendamento, tema, seções, rodapé e páginas ainda não (o painel avisa). Ofertas, transportadoras, resto do checkout e mensagens ainda não publicam (o painel avisa). Precisa do segredo LOJA_GITHUB_TOKEN.
Toda mudança da loja precisa de um controle no painel. Pendentes:
- [REMOVIDO 22/12: Fernando desistiu do G no carregamento; loja voltou igual a antes, Pages e09c71a] G da logo no carregamento: config.carregamentoG {ativo} no dados.json (sem a chave = ligado; desligado volta o texto "Carregando o catálogo…" a partir da visita seguinte). A loja já lê; FALTA a chave no painel (Configurar) e aceitar `carregamentoG` na rota de publicar. Desenho no index.html (#g-carrega), código em src/shim/carregamento.ts, teste em plataforma/loja/testes/carregamento-g.cjs.
- Pedido do site no painel (22/12): falta chave "Registrar pedidos do site no painel" em Configurar > Pedido e checkout (hoje liga/desliga pelo <meta name="painel-servidor"> do index.html; trocar para config no dados.json).
- Mapa ao vivo (20/12): no pedido do painel, mostrar o ponto do motoboy (aoVivo) e o alerta "entregue longe do endereço" (entregueLonge/distanciaEntregaM).
- Rastreio de transportadora (20/12): no pedido, ao marcar Postado, campos "Transportadora" e "Link de rastreio" + botão "Lançar rastreio" (rotas prontas no servidor; falta a prévia/painel).
- Endereços sem # (20/12): nada a ajustar pelo painel; ao publicar dados.json com produto novo, o servidor deve rodar a geração das páginas (_ferramentas/gerar-paginas.mjs) ou o produto fica só no 404.html até a próxima geração.
- Estoque do Olist (22/12): faixa do painel > "Estoque do Olist" (ler agora, conferir, aplicar, seguir sozinho liga/desliga; KV olist2:auto).
- Central do estoque (Olist / Este sistema) e Entrada por nota: Configurar > Estoque e integração; Gerenciar > Estoque > Dar entrada.

## Dependências externas
Conta Cloudflare; app no Olist (client id/secret) e liberar accounts.tiny.com.br, api.tiny.com.br e erp.olist.com na rede do ambiente;
conta Asaas sandbox + chave nova de produção; token fine-grained do GitHub (Contents, só no repo da loja); token SuperFrete; domínio (opcional).

## Testes executados (20/12)
- `npm test` no servidor: 39/39 (atualizado 20/12 noite).
- Prévia: regressao.js 32/32 (R14–R16 novos).
- `wrangler dev --local`: /api/saude 200, /api/pedido 400 com mensagem clara, /api/admin/eu 401 sem login.
- Prévia: regressao.js 24/24; crawl-botoes em cadastrar e produtos sem botão morto (só falsos positivos conhecidos).
