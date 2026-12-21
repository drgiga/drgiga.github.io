# Registro de qualidade do painel Dr. Giga

Registro permanente de bugs, causas, correções e testes. Cada bug corrigido ganha um teste em `regressao.js`; a bateria inteira roda antes de toda atualização da prévia.

Como rodar: `node regressao.js /caminho/index.html` (celular 390 e PC 1366). Varredura de botões mortos: `node crawl-botoes.js <telas> cel|pc`.

## Método (para cada problema)
1. Reproduzir. 2. Causa raiz. 3. O que mais pode ser afetado. 4. Correção definitiva. 5. Teste de regressão. 6. Conferir no navegador (print). 7. Rodar a bateria inteira.

## Bugs

| Id | Data | Problema | Causa raiz | Também afetava | Correção | Teste | Situação |
|---|---|---|---|---|---|---|---|
| QA-01 | 20/12 | Ficha do produto: "Salvar" só fechava a janela; descrição, categoria, objetivo, peso, medidas, mínimo/máximo, características e vídeo se perdiam sem aviso | Botão era `data-close` (fechar), não havia rotina de salvar; campos sem identificação | Toda tela com formulário sem rotina própria | Campos com `data-pf`, rotina `pSave` que valida e grava; reabre com os valores | R03, R05 | Corrigido (prévia 1797800853-28a3) |
| QA-02 | 20/12 | Criar cupom/oferta ignorava o que era digitado (sempre 15%, datas 26/11–29/11) e não validava nada | Rotina gravava valores fixos de exemplo | Cupom duplicado, código com espaço, desconto maior que o pedido | Formulário novo com validação: código 3–20 letras/números, sem repetido, % até 90, valor fixo < pedido mínimo, data futura, limite inteiro | R08 | Corrigido |
| QA-03 | 20/12 | Depois de criar cupom/oferta, o painel pulava para uma página antiga escondida (Mais > Vendas) | `go('mais','vendas')` sobrou da versão antiga | Regra "botão não tira da tela" | Fica na tela onde estava | R08 | Corrigido |
| QA-04 | 20/12 | "399.90" digitado com ponto virava R$ 39.990; "1.1" kg virava 11 kg | `num()` tratava todo ponto como separador de milhar | Todos os campos de preço, peso e desconto | Ponto com 1–2 casas no fim e sem vírgula = decimal; "1.500" continua mil e quinhentos | R02 | Corrigido |
| QA-05 | 20/12 | Fechar (X, Cancelar, fundo, Esc) com alterações não salvas perdia tudo sem perguntar (o Vendizap também tem esse defeito) | Nenhuma guarda de alterações | Ficha, cupom, oferta | Guarda: compara os campos; pergunta "Sair sem salvar?" com Continuar editando | R07 | Corrigido |
| QA-06 | 20/12 | Erro de campo aparecia só no aviso; o campo errado podia estar fora da tela | Validação só por toast | Todos os formulários novos | Campo fica vermelho, a tela rola até ele e põe o cursor | Visual (qa-err.png) | Corrigido |
| QA-07 | 20/12 | Oferta nova podia cair em cima de outra nas mesmas datas sem aviso | Sem checagem de conflito | Promoções | Aviso amarelo listando a oferta em conflito e regra "vale o maior"; exige "Salvar mesmo assim" | R09 | Corrigido |
| QA-08 | 20/12 | Ficha: peso, medidas e vídeo aceitavam qualquer coisa | Sem validação | Cálculo de frete SuperFrete | Peso > 0 e ≤ 30 kg, medidas 1–100 cm, vídeo com https://, característica sem nome barrada | R04, R06 | Corrigido |

## Falsos positivos conhecidos da varredura
- "Produtos", "Todos", "Em oferta" em Produtos aparecem como "NOTHING": aba já ativa, ou todos os produtos de exemplo estão em oferta (a lista não muda).

## Pendências e limites
- A prévia não salva de verdade: tudo some ao recarregar a página. Persistência real só com servidor e banco (etapa 1). O teste de "persistência após recarregar" entra na bateria quando houver banco.
- Reflexo na loja e consistência com o Olist só são testáveis com o servidor no ar.
- Testes R10–R12 cobrem correções anteriores (promoção 12,5%, variações sem Sim/Não, SKU repetido).

## 20/12 noite: Olist nos dois sentidos + extras dos sabores (prévia 1797803736-c2ed e seguinte)
- Mudança de regra (não bug): com Olist ligado o estoque travava ("o estoque muda pelo Olist"). Regra final do Fernando: dois sentidos + "Só no site". Destravado e coberto por R14.
- Novo: tela "Ordem, fotos e esconder" dos sabores. Risco achado ao escrever o teste: reordenar p.v desalinhava p.ean e p.va (guardados por posição). Corrigido com vsReorder; R15 confere EAN e valor a mais seguindo o sabor.
- R16: "Atualizar do Olist" avisa sem conexão, lista diferenças e só aplica ao confirmar; textos antigos ("a cada 5 minutos") removidos.
- Resultado: 32/32 (cel 390 e pc 1366).
- 20/12 22h: Compartilhar mostrava só as 9 categorias principais (Fernando perguntou). Agora Categorias tem setinha com as 37 subcategorias reais (dados.json) e o filtro de Produtos agrupa por principal. Links do painel passaram ao formato sem # (/produto/…/, /categoria/…/, /ofertas/), igual ao site. R17. Resultado 34/34.
- 20/12 22h30 refinamento visual 1 (prévia seguinte a 1797804770): busca + filtro empilham no celular quando não cabem (placeholder cortado), abas que rolam de lado esmaecem na borda (mostra que tem mais), "Criar" da barra de baixo alinhado (texto estava 7 px abaixo; medido no DOM), linha de preço/estoque/SKU não quebra no meio, números tabulares. Antes/depois em /mnt/project-files/painel/refino/. 34/34.
- 20/12 23h Pedidos (Fernando escolheu 1, 2, 4 e 7): filtros (pagamento, entrega, período, cupom) com etiquetas e X, busca por número/nome/telefone que filtra de verdade, aba "Com alerta", seleção múltipla + barra (Situação em vários com lista de → para e "Ficam como estão" com motivo; Imprimir lista de separação somada ou um por pedido; Exportar = aviso na prévia), alertas na linha (Pix não pago ≥2 h, reserva vence ≤6 h, parado ≥1 dia), cartões no celular (tabela no PC). Achado no print: badges esticados e nome quebrando na confirmação do celular; data quebrando na tabela do PC. Corrigido (.pbr, nowrap). R18. Resultado 36/36. Prévia 1797805617-cec1.
- 20/12 23h40 Compartilhar > Produtos e kits (pedidos do Fernando com print): (a) tocar no resumo "N produtos · R$" abre "Conferir produtos" com foto, preço, sabor (opcional; esgotado desabilitado), − n + (limite = estoque do sabor) e X para tirar; total + Pix e Compartilhar no rodapé. Bug achado no print dele: no celular o resumo escondia a 3ª foto mas o "+1" contava 3 (4 produtos pareciam 3); agora mostra 3 fotos + "+1" menores. (b) Filtro de categoria virou janela com categorias recolhidas: toque no nome = categoria toda, setinha abre as subcategorias (igual aba Categorias). R17 atualizado, R19 novo. 38/38. Prévia 1797806407-10e8.
- 20/12 23h50 (Fernando): (a) Compartilhar > Produtos: categorias em pílulas abaixo da busca, sem abrir outra tela; tocar numa mostra 2ª fileira com as subcategorias dela (com contagem); tocar de novo volta a Todas. R17 atualizado. (b) Relatórios: a setinha de cada gráfico abria a lista de TODOS os relatórios (só com ele marcado) e repetia o Exportar de cima. Agora abre "Exportar relatório" só daquele (período + formato), com link "Exportar junto com outros relatórios". Achado junto: o aviso dizia "Baixando…" mas a prévia não baixa; agora diz que na prévia não baixa. R20. 40/40. Prévia 1797806985-3415.
- 21/12 00h (Fernando): (a) tirado o "Voltar" de baixo onde já há voltar em cima (Compartilhar subpáginas, "Voltar para Configurar" no celular, 3 folhas com Voltar = mesmo que o X). Voltar de etapa (ex.: confirmação de situação) ficou. R17 atualizado. (b) Entrega por motoboy no pedido (R21). (c) Loja > Computador = foto real da loja (antes era desenho). 42/42. Prévia 1797807xxx.

## 20/12 23h20 · Variações próprias de cada produto (pedido do Fernando: "como no Olist")
- Mudança: removida a lista de variações da loja (Cadastrar > Sabores e tamanhos). Cada produto cria o tipo (Sabor, Tamanho, Cor ou outro) e as opções dele, com código SKU-01, SKU-02…; opção com estoque não sai (cadeado); repetida avisa "Essa opção já existe neste produto".
- Teste: R22 (sem lista da loja, duplicada, códigos, renomear/adicionar/remover em produto existente, produto único → Balanço). Bateria 44/44. Prévia 1797808932-0d46.

## 20/12 noite — pente fino (prévia 1797811657-19f9)
- Varredura de todas as telas (celular 390px e PC) com rolagem + robô que abre todos os botões/janelas.
- Corrigido: rolagem lateral de 394px no celular (.ltabs), linhas de transportadora apertadas, valor quebrando no Início.
- Corrigido: fundo rolando atrás de janela aberta (trava body; volta à mesma posição ao fechar, conferido 500→500).
- Janelas abertas a partir de menu (⋮, categorias, exportar) ganham seta de voltar em cima; Exportar relatório → todos volta pela seta.
- Novo: Filtrar pedidos redesenhado (contagens, seções), aba "A receber", Situação da loja (aberta/fechada/manutenção c/ confirmação), botão "Ver relatórios".
- Categorias: criar, criar subcategoria e excluir (com confirmação) funcionando.
- Regressão 44/44 + novos.js sem erro de JS.
- Ainda "em breve" (dependem do servidor/integração): planilha, Puxar do Olist, regras atacado/combo, convidar equipe, conectar, Avise-me WhatsApp, Google.

## 21/12 — Editor da loja estilo Shopify (prévia 1797812802-bf04)
- Aba Loja refeita: lista de partes (Topo, Página inicial com seções, Rodapé e fixos, Tema) + editor próprio de cada parte + prévia ao vivo (celular/computador); páginas Produto, Categoria e Carrinho.
- 14 tipos de seção (banners, faixa, vitrine, categorias, combo, objetivos, explorar, parcerias, imagem, texto, contagem, marcas, avaliações, perguntas); adicionar, duplicar, esconder, excluir c/ confirmação, segurar e arrastar.
- Banners: imagem PC/celular, texto opcional, destino, agendamento. Tema: paletas, cores c/ aviso de contraste, fontes, botões, cartão de produto, selos, efeitos (cada efeito aprovado com liga/desliga), ícone.
- Desfazer/refazer, Descartar volta ao publicado, Publicar barrado com aviso quando falta algo (imagem, produtos, data).
- Sem duplicar: redes, endereço, pagamento, frete, checkout e cupons continuam nos lugares deles (links).
- Teste R23 novo; regressão 46/46.

## 21/12 — Editor fiel ao site + A receber completo (prévia 1797813623-f086)
- Editor abre com a configuração real (dados.json); novidades começam desligadas.
- A receber: parcial, troco, entregador/acerto, data combinada/vencidos, recebidos c/ líquido e desfazer. Testado por script (ed/t3.js efêmero); regressão 46/46.

## 21/12 Financeiro + resumo premium (prévia 1797815310-d6f4)
- "A receber" virou **Financeiro**; abas de cima viraram blocos com ícone (Pedidos/Financeiro/Clientes/Relatórios).
- Filtros trazidos do Contas a receber do Olist: situação (Em aberto/Atrasadas/Recebidas/Canceladas/Todas com contagem), período por vencimento/emissão/pagamento, forma, conta (Caixa/Itaú/Infinite Pay, editável), valor de/até, busca, rodapé com quantidade e total, imprimir lista ou agrupado por cliente. Conta escolhida ao registrar pagamento.
- Resumo do topo premium (cartão escuro + blocos clicáveis + busca com filtro dentro) em Clientes e Financeiro.
- Bug achado: com a amostra de pedido cancelado, o filtro "Aguardando" de Pedidos mostrava cancelado. Causa: filtro só olhava p.pg. Correção: cancelado não entra em "Aguardando". R18 atualizado (amostras do Financeiro agora existem em toda a área de Pedidos).
- Regressão 46/46.

## 21/12 Clientes/Financeiro por objetivo, blocos nos menus, Lucro e estoque (prévia "Lucro e estoque")
- Clientes e Financeiro abrem com "O que você quer fazer?" (sem listão); lista só ao escolher, com seta.
- Blocos com ícone em Gerenciar, Compartilhar e fileira Loja/Cadastrar/Gerenciar/Configurar (Fernando aprovou pela imagem).
- Nova aba Lucro: estoque a custo/venda, margem por produto (Pix, cartão sem taxa, cupom 10%), lucro do período, ABC do lucro, parados, repor, margem baixa (mínimo editável), lista "sem custo no Olist" com copiar. Custo só vem do Olist (não edita no painel).
- Regressão 46/46.
