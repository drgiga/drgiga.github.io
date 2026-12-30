# Regras de negócio (comerciais e financeiras)

Fonte da verdade das regras **em vigor**: decisões do Fernando (registradas em `/CLAUDE.md` §6 e na memória do projeto).
Configuração: `dados.json` → `config`. Cálculo: loja `plataforma/loja/src/shim/local-api.ts` (`checkCoupon`, `placeOrder`, `quoteShipping`)
e servidor `plataforma/servidor/src/preco.ts` (`validarCupom`, `calcularPedido`, `cotarFrete`). Os dois são comparados por:
`plataforma/servidor/testes/preco.test.ts` (600 carrinhos aleatórios, código real da loja) e `plataforma/loja/testes/precos-loja-x-servidor.cjs` (navegador).

**Não mudar nenhuma regra sem o Fernando.** Valores em centavos; arredondamento `Math.round` (meio centavo sobe).

## 1. Ordem de cálculo do pedido
1. **Preço unitário** = promoção do sabor › preço do sabor › promoção do produto › preço do produto (`pp` só vale se `0 < pp < pr`).
2. **Leve mais, pague menos** (`config.descontoQuantidade`): só SKUs listados; faixas por quantidade **do mesmo produto somando sabores**
   (hoje 2 un = 5%, 3+ = 8%, provisório); `acumulaComPromocao: false` = não vale em item já em promoção. Unitário arredondado por item.
3. **Cupom** (`config.cupons`): calculado sobre o subtotal **cheio** (sem leve mais). **Não soma com leve mais: vale o maior** — se o cupom
   der mais desconto, o subtotal volta ao preço cheio e aplica o cupom; senão o cupom é ignorado.
4. **Pix e dinheiro: 5%** (`pagamento.condicoes.descontoPixPercentual`, editável em Configurar > Pagamento; **0 desliga**, sem chave separada)
   sobre (subtotal − cupom). Cartão: sem desconto. **Cupom com `somaComPix: false`** (Fernando 22/12; sem o campo = soma) não soma com o
   Pix/dinheiro: à vista vale o que deixar os produtos mais baratos, o cupom sozinho ou o resto sem ele (empate = cupom). No cartão nada muda.
5. **Frete** (só entrega): faixa pela distância em linha reta CEP → loja (`frete.origemLat/Lng`). **Frete grátis compara o valor dos produtos
   depois do cupom, sem tirar o Pix** (decisão 17/12). Sem faixa (longe, CEP desconhecido): "a combinar no WhatsApp".
6. **Total** = subtotal − cupom − Pix + frete. **Parcelas**: cartão até `parcelasSemJurosMaximas` (3) sem juros; o valor da parcela é
   `round(total/parcelas)` e é só informativo (a maquininha divide).

Exemplo conferido no navegador e no servidor (21/12): Whey R$ 249,90 + PRIMEIRA10 + Pix = 249,90 − 24,99 − 11,25 = **R$ 213,66**.

## 2. Regras em vigor
| Regra | Valor | Onde | Garantida por |
|---|---|---|---|
| Desconto Pix/dinheiro | 5% | `config.pagamento.condicoes` | loja e servidor |
| Cartão | até 3x sem juros | idem | loja e servidor |
| Formas aceitas | Pix, cartão, dinheiro (troco) | `config.pagamento.metodosAceitos` | loja e servidor |
| Pagamento online (Asaas) | desligado | `asaasLinkPagamento` vazio / `PAGAMENTO_ONLINE` | servidor (não implantado) |
| PRIMEIRA10 | 10%, só 1ª compra | `config.cupons` | **loja: por aparelho** (burlável); servidor: por telefone com pedido pago/confirmado |
| PSYCHO7K4Q | R$ 42,02 off, mínimo R$ 299,90 | `config.cupons` | loja e servidor (uso único **não** é travado na loja) |
| Validade / mínimo de cupom | por cupom | `validade`, `min` | loja e servidor |
| Limite de usos | por cupom | `limite` | **só servidor** |
| Leve mais, pague menos | 2 un 5%, 3+ 8% (provisório), 20 SKUs | `config.descontoQuantidade` | loja e servidor |
| Frete por faixa | ≤5 km R$5 (grátis ≥R$100); ≤10 km R$10 (≥R$150); ≤20 km R$15 (≥R$200); ≤30 km R$30 (≥R$350); >30 km WhatsApp | `config.frete.faixasKm` (editável em `/ajustes`) | loja e servidor |
| Reserva de estoque do pedido WhatsApp | 24 h, depois só libera a reserva (não cancela) | KV `ajuste:reservaWhatsappHoras` | só servidor |
| Reserva do pedido online | 60 min (checkout Asaas) | `RESERVA_ONLINE_MIN` | só servidor |
| Baixa de estoque | ao ir para "Separando" | `mudarSituacao` | só servidor |
| Selo de desconto do cartão | % sobre o preço Pix, inteiro, arredondado para baixo | cartao.tsx | loja |

## 3. Limites conhecidos do modelo atual (loja sem servidor)
- O pedido é calculado no aparelho do cliente e vai como **texto** no WhatsApp: o cliente pode editar a mensagem antes de mandar.
  **Conferir o valor ao lançar no Olist** até o site chamar `POST /api/pedido` (o servidor recalcula tudo e ignora valores do navegador).
- Estoque da loja é uma cópia (`dados.json`); pedido não baixa estoque no site. Duas pessoas podem pedir o último pote.
- Cupom de primeira compra e uso único não têm como ser garantidos sem servidor.

## 4. Decisões pendentes do Fernando (não decidir sem ele)
| # | Pergunta | Opções | Situação técnica hoje |
|---|---|---|---|
| R1 | Como funciona o **cupom de frete grátis** (tipo "frete", o painel já deixa cadastrar)? | (a) zera o frete de qualquer faixa com taxa; (b) zera só até X km; (c) desconto em R$ no frete | Recusado com mensagem clara na loja e no servidor (F-017), para não dar total errado |
| R2 (DECIDIDO 28/12: sim, com confirmação) | Pedido **cancelado depois de separado** devolve o estoque? | (a) sim, sempre; (b) sim, com confirmação no painel; (c) não (ajuste manual) | Devolve o que o site baixou; pedido do WhatsApp não mexe no estoque do site e depende do Olist |
| R3 | **Pagamento confirmado com pedido já expirado** (cliente pagou depois do prazo) | (a) reativar o pedido se houver estoque; (b) estornar sempre; (c) decidir caso a caso | Registra pago + alerta no histórico (F-010) |
| R4 (DECIDIDO 17/12: sem desconto) | **Desconto de combo** (`combos.json` → `descontoCombo`) | ligar com regra de soma (com Pix? com cupom?) ou manter desligado | Existe desligado e **não** é aplicado no checkout |
| R5 | Primeira compra e limite de usos valem **por telefone** quando o servidor entrar? | sim (recomendado) / por CPF / por aparelho | Servidor já faz por telefone |
