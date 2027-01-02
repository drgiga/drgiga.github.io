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
| QA-09 | 28/12 | Pagamento devolvido aparecia como "aguardando" e entrava no "a receber" | O painel não conhecia a situação "estornado", que o servidor já gravava | Financeiro, Início, impressão, mudança em lote | Situação própria, fora do "a receber", em "Resolver agora"; em lote não anda | `pedidos-dia.test.ts` | Corrigido |
| QA-10 | 28/12 | Registrar pagamento e tocar logo em outra situação podia fazer o pagamento sumir da tela sem gravar | A lista era recarregada antes de o pagamento chegar ao servidor | Qualquer anotação feita segundos antes | Mudar a situação espera a gravação pendente | `pedidos-dia.test.ts` (servidor lento) | Corrigido |
| QA-11 | 28/12 | Pedido nos Correios mostrava botão "undefined" | "Postado" sem nome de próximo passo | Só envio pelos Correios | Nome do passo definido | Visual | Corrigido |
| QA-12 | 28/12 | Pagamento que caiu depois do cancelamento, ou em dobro, só aparecia no histórico | O aviso do servidor não chegava à lista | Cancelados | Aviso no cartão, na ficha e em cima da fila | `pedidos-dia.test.ts` | Corrigido |
| QA-13 | 28/12 | (antes de publicar) os três pontinhos do produto abriam o menu de Pedidos; a conferência voltava depois de o pedido sair da bancada | Mesmo atributo em dois botões; duas leituras do servidor, só uma limpava | Menu de Produtos | Atributo próprio (`data-pdmenu`); uma rotina só (`juntarConferidos`) | R10, R11, `pedidos-dia.test.ts` | Corrigido |
| QA-14 | 28/12 | Internet caindo na hora de registrar: o segundo toque lançava o mesmo recebimento outra vez | Sem resposta era tratado como "não gravou"; o servidor aceitava repetido e acima do total | "Registrar pagamento" do Financeiro | Chave por tentativa, limite no servidor e releitura do pedido antes de liberar o botão | `pedidos-dia.test.ts` | Corrigido |
| QA-15 | 28/12 | Pagamento já devolvido voltava a "pago", ou derrubava o pagamento novo | O aviso atrasado não sabia que aquele pagamento já tinha sido devolvido | InfinitePay, Asaas, Mercado Pago | Tabela `pagamentos_devolvidos`, consultada antes de aplicar qualquer aviso | `asaas-producao.test.ts`, `mercadopago.test.ts` | Corrigido |
| QA-16 | 28/12 | Botão Mapa abria outro bairro (Candeias caiu na Várzea) | O link levava só o texto; há ruas de mesmo nome nos dois bairros e o Google ignora o CEP do texto (reproduzido) | Ficha do pedido, página do entregador | O link leva o ponto da rua, pelo CEP (`src/mapa.ts`) | `entrega.test.ts`, `pedidos-dia.test.ts` |
| QA-17 | 29/12 | Pedido entregue, retirado ou na rua perdia o botão Cancelar | A situação só permitia cancelar antes de sair da loja, a não ser com o Olist ligado | Pedido que volta para a loja | Cancela em toda etapa, perguntando se o produto voltou | R26, `cancelar-olist.test.ts` | Corrigido |
| QA-18 | 29/12 | (antes de publicar) botão vermelho travado parecia liberado | Sem estilo próprio quando desabilitado | Todas as janelas com botão vermelho | Fica apagado; com impedimento, nem aparece | `pedidos-dia.test.ts` | Corrigido |
| QA-19 | 29/12 | (antes de publicar) pedido com parte já recebida cancelava sem aviso, e o recebimento ficava ativo | Só o caminho do Olist conferia o recebimento; a mudança de situação não | Cancelar um pedido, vários de uma vez e a tela antiga aberta | O servidor barra e a janela diz o valor e leva ao Financeiro | `pedidos-dia.test.ts` | Corrigido |
| QA-20 | 29/12 | (antes de publicar) sem a migração nova, a lista de Pedidos não abria | A coluna nova estava na consulta principal | Subida em que a migração falha | Sai só a coluna que falta | `painel-impressao.test.ts` | Corrigido |
| QA-21 | 30/12 | Voltar difícil de achar nos pedidos de teste; tocar em "Pedidos" não saía dos testes | Setinha pequena sem contorno; o menu mantinha o filtro | Todas as telas com a setinha | Botão com nome da tela; menu e bloco voltam à fila | R28 |
| QA-22 | 30/12 | Com a etapa vazia, todo filtro de Pedidos dava zero e parecia que os pedidos sumiram | O filtro só olhava a etapa aberta | Celular e computador; versões antigas também | Filtro procura em todas as etapas | R29 |
| QA-23 | 30/12 | Filtro escolhido saía da tela; "Ver todos" sumia e a lista não recolhia; "Ver mais" do histórico não abria no computador | Redesenhar a tela zerava a rolagem das fileiras; o botão só existia com a lista fechada; o toque supunha a ficha em janela | Todas as fileiras e listas cortadas do painel | `filas`, `maisBt` e `recolher`, usados por todas | R30 |
| QA-24 | 30/12 | A data de aniversário informada no clube não chegava a Clientes, e a loja não tinha onde anotar a data | `juntarPromoClube` só levava o aceite de promoções; a ficha só mostrava o que vinha do Olist | Aniversariantes, fila do CRM e ficha | Data do clube ligada e data anotada na ficha, sem o ano | `aniversario.test.ts` |
| QA-25 | 31/12 | Filtrar Pedidos por Pix, Cartão ou Dinheiro deixava de fora as vendas do Olist | O filtro comparava o texto da forma com "Pix", "Cartão" e "Dinheiro"; o Olist manda o texto dele | A origem escolhida e pedidos marcados fora da tela seguiam valendo | Usa a forma traduzida; trocar a origem desmarca; Pedidos abre em Todos | R31 |
| QA-26 | 01/01 | Em "Todos", com Novos aberto, as vendas do Olist não apareciam e parecia defeito | A lista juntava as duas origens, mas só da etapa aberta; venda do Olist fica quase sempre em Concluídos | Números das etapas e avisos misturavam as origens | Pedidos do site (com etapas) ou Vendas do Olist (lista só), um de cada vez; a busca olha os dois | R31, `painel-real` |

## Falsos positivos conhecidos da varredura
- "Produtos", "Todos", "Em oferta" em Produtos aparecem como "NOTHING": aba já ativa, ou todos os produtos de exemplo estão em oferta (a lista não muda).

## 02/01/2027: leitor só lia com o celular muito perto
- Causa: cada ajuste da câmera (foco, zoom, luz) era enviado sozinho e apagava o anterior, e a imagem pedida era pequena. Correção: os ajustes vão juntos, imagem maior e três forças de nitidez. Teste: `painel-leitor.test.ts`, "longe e fora de foco". Falta confirmar no iPhone.

## Pendências e limites
- A prévia não salva de verdade: tudo some ao recarregar a página. Persistência real só com servidor e banco (etapa 1). O teste de "persistência após recarregar" entra na bateria quando houver banco.
- Reflexo na loja e consistência com o Olist só são testáveis com o servidor no ar.
- Testes R10–R12 cobrem correções anteriores (promoção 12,5%, variações sem Sim/Não, SKU repetido).
