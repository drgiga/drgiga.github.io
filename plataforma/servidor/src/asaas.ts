// Asaas: checkout (Pix e cartão até 3x) e aviso de pagamento (webhook).
// Só funciona com PAGAMENTO_ONLINE=ligado e a chave ASAAS_API_KEY configurada como segredo.
// Usa uma chave NOVA do Asaas (a da conta já usada pelo Vendizap não é tocada).
import type { Env, Raw } from "./tipos";
import { ErroUsuario, agora, iguaisSeguro, json } from "./util";
import { avisarPagoEmDobro, mudarSituacao } from "./pedidos";
import { jaDevolvido } from "./devolvidos";

// Duas contas (25/12): a de testes (sandbox, ASAAS_API_KEY) continua para o teste do painel e a página de teste;
// a REAL (ASAAS_API_KEY_PRODUCAO) só vale com ASAAS_ENV=producao, para os clientes.
const SANDBOX = "https://api-sandbox.asaas.com/v3", PRODUCAO = "https://api.asaas.com/v3";
export function contaAsaas(env: Env, teste = false): { base: string; chave?: string } {
  if (!teste && env.ASAAS_ENV === "producao") return { base: PRODUCAO, chave: env.ASAAS_API_KEY_PRODUCAO };
  return { base: SANDBOX, chave: env.ASAAS_API_KEY };
}
export const asaasBase = (env: Env) => contaAsaas(env).base;
// ligado = a chave PAGAMENTO_ONLINE e alguma empresa (InfinitePay ou Asaas) com chave; a escolhida no painel é conferida no pedido
export const pagamentoOnlineAtivo = (env: Env) => env.PAGAMENTO_ONLINE === "ligado" && (!!contaAsaas(env).chave || !!env.INFINITEPAY_API_KEY || (!!env.MERCADOPAGO_ACCESS_TOKEN && !!env.MERCADOPAGO_PUBLIC_KEY));
const PIXEL = "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+ip1sAAAAASUVORK5CYII="; // o Asaas exige imagem por item

// testeReal (27/12): página de teste com a conta REAL (compra de poucos reais e estorno), só com ASAAS_ENV=producao,
// sem ligar o pagamento para os clientes. O teste do painel continua no sandbox.
export async function criarCheckout(env: Env, pedido: { id: string; total: number; parcelas: number; forma: string; nome: string; telefone: string; resumo: string }, maxParcelas: number, testeSandbox = false, retornoBase?: string, testeReal = false) {
  // teste do painel (22/12): só no sandbox, com a chave, sem ligar o pagamento para os clientes
  if (testeReal) testeSandbox = false;
  const conta = contaAsaas(env, testeSandbox);
  const testeOk = (testeSandbox || (testeReal && env.ASAAS_ENV === "producao")) && !!conta.chave;
  if (!testeOk && !pagamentoOnlineAtivo(env)) throw new ErroUsuario("O pagamento online ainda não está ligado. Mande o pedido pelo WhatsApp.", 503);
  // pedido de cliente pelo Asaas só na conta real (com o servidor no sandbox, o cliente cairia na conta de testes)
  if (!conta.chave || (!testeSandbox && env.ASAAS_ENV !== "producao")) throw new ErroUsuario("O pagamento pelo Asaas ainda não está configurado. Mande o pedido pelo WhatsApp.", 503);
  const back = (s: string) => `${retornoBase ?? env.SITE_URL + "/"}#pagamento-${s}-${pedido.id}`;
  const cartao = pedido.forma === "cartao";
  const body: Raw = {
    billingTypes: [cartao ? "CREDIT_CARD" : "PIX"],
    chargeTypes: cartao && maxParcelas > 1 ? ["DETACHED", "INSTALLMENT"] : ["DETACHED"],
    minutesToExpire: 60,
    externalReference: pedido.id,
    callback: { successUrl: back("ok"), cancelUrl: back("cancelado"), expiredUrl: back("expirado") },
    items: [{ name: `Pedido Dr. Giga ${pedido.id}`.slice(0, 30), description: pedido.resumo.slice(0, 150), quantity: 1, value: pedido.total / 100, imageBase64: PIXEL }],
    // sem customerData: o Asaas valida tudo (CPF, e-mail, endereço) quando vai pela metade; sem ele, o pagador preenche na página do Asaas (22/12)
  };
  if (cartao && maxParcelas > 1) body.installment = { maxInstallmentCount: maxParcelas };
  const r = await fetch(`${conta.base}/checkouts`, { method: "POST", headers: { "Content-Type": "application/json", access_token: conta.chave!, "User-Agent": "drgiga-plataforma" }, body: JSON.stringify(body) });
  const out: Raw = await r.json().catch(() => ({}));
  if (!r.ok || !out.link) {
    console.log("asaas erro", r.status, JSON.stringify(out).slice(0, 500));
    // teste do painel: o motivo do Asaas fica no histórico do pedido e aparece para o dono (cliente nunca vê)
    const motivo = `Asaas ${r.status}: ${(out.errors ?? []).map((e: Raw) => e?.description ?? e?.code).filter(Boolean).join("; ") || JSON.stringify(out).slice(0, 200)}`;
    if (testeSandbox || testeReal) {
      await env.DB.prepare("INSERT INTO pedido_eventos (pedido_id, de, para, nota, por, em) VALUES (?,?,?,?,?,?)").bind(pedido.id, null, "aguardando_pagamento", motivo.slice(0, 500), "asaas", agora()).run();
      throw new ErroUsuario("O Asaas recusou o teste. " + motivo.slice(0, 300), 502);
    }
    throw new ErroUsuario("O pagamento online está fora do ar agora. Mande o pedido pelo WhatsApp que a gente resolve.", 502);
  }
  await env.DB.prepare("UPDATE pedidos SET asaas_checkout_id=?, atualizado_em=? WHERE id=?").bind(out.id, agora(), pedido.id).run();
  return out.link as string;
}

/** Aviso do Asaas. Confere a senha do header, ignora repetidos e só muda situações permitidas. */
export async function webhookAsaas(env: Env, req: Request) {
  // aceita o aviso da conta de testes e o da conta real, cada um com a sua senha
  const recebido = req.headers.get("asaas-access-token") ?? "";
  const deTeste = !!env.ASAAS_WEBHOOK_TOKEN && iguaisSeguro(recebido, env.ASAAS_WEBHOOK_TOKEN);
  const daReal = !!env.ASAAS_WEBHOOK_TOKEN_PRODUCAO && iguaisSeguro(recebido, env.ASAAS_WEBHOOK_TOKEN_PRODUCAO);
  if (!deTeste && !daReal) return json({ ok: false }, 401);
  // cada conta só mexe nos seus pedidos: a de testes nos de teste (e nos de clientes só enquanto eles também usam o sandbox);
  // a real sempre nos de clientes, mesmo se o servidor voltar para o sandbox com um link real ainda aberto
  // a real também nos de teste (27/12: a página de teste usa a conta real com ASAAS_ENV=producao); os checkouts são de contas diferentes
  const tipos = [...new Set([...(deTeste ? [1, ...(env.ASAAS_ENV === "producao" ? [] : [0])] : []), ...(daReal ? [0, 1] : [])])];
  const doTipo = `AND teste IN (${tipos.length ? tipos.join(",") : "-1"})`;
  const ev: Raw = await req.json().catch(() => null);
  if (!ev?.event) return json({ ok: false }, 400);
  const evId = String(ev.id ?? `${ev.event}:${ev.checkout?.id ?? ev.payment?.id}`);
  // Marca o aviso ANTES de processar (INSERT OR IGNORE é atômico): dois avisos iguais ao mesmo tempo não processam duas vezes.
  const marca = await env.DB.prepare("INSERT OR IGNORE INTO eventos_externos (origem, id, recebido_em, resultado) VALUES ('asaas',?,?,'processando')").bind(evId, agora()).run();
  if (!marca.meta.changes) return json({ ok: true, repetido: true });
  let resultado = "ignorado";
  try {
    const ped = ev.checkout?.id
      ? await env.DB.prepare(`SELECT id, situacao, pagamento_status, asaas_checkout_id FROM pedidos WHERE asaas_checkout_id=? ${doTipo}`).bind(ev.checkout.id).first<Raw>()
      : ev.payment?.externalReference ? await env.DB.prepare(`SELECT id, situacao, pagamento_status, asaas_checkout_id FROM pedidos WHERE id=? ${doTipo}`).bind(ev.payment.externalReference).first<Raw>() : null;
    // a loja já devolveu este pagamento: aviso atrasado ou repetido não marca pago de novo nem derruba um pagamento novo. O aviso de
    // pagamento nem sempre traz a página de cobrança; cada pedido tem uma só, então vale a do pedido
    if (ped && await jaDevolvido(env, ev.payment?.id && "asaas:" + ev.payment.id, ped.asaas_checkout_id && "asaas-link:" + ped.asaas_checkout_id)) resultado = "ja_devolvido";
    else if (ped) {
      if (ev.event === "CHECKOUT_PAID" && ped.situacao === "aguardando_pagamento") {
        try { await mudarSituacao(env, ped.id, "pago", "asaas", { sistema: true }); } catch (e) {
          // outra conferência (cliente tentando de novo, prazo) mexeu no mesmo instante: pago está certo; expirado vira o ATENÇÃO abaixo
          const agoraPed = await env.DB.prepare("SELECT situacao, pagamento_status FROM pedidos WHERE id=?").bind(ped.id).first<Raw>();
          if (agoraPed?.pagamento_status === "pago") { resultado = "pago"; ped.situacao = "pago"; }
          else if (agoraPed && agoraPed.situacao !== "aguardando_pagamento") { ped.situacao = agoraPed.situacao; ped.pagamento_status = agoraPed.pagamento_status; }
          else throw e;
        }
        if (ped.situacao === "aguardando_pagamento") resultado = "pago";
      }
      if (ev.event === "CHECKOUT_PAID" && resultado !== "pago" && ped.pagamento_status !== "pago") {
        // Dinheiro entrou, mas o pedido já tinha expirado/cancelado (reserva devolvida). Não some em silêncio:
        // registra o pagamento e deixa um alerta no histórico para a loja decidir (estornar ou reativar).
        await env.DB.batch([
          env.DB.prepare("UPDATE pedidos SET pagamento_status='pago', atualizado_em=? WHERE id=?").bind(agora(), ped.id),
          env.DB.prepare("INSERT INTO pedido_eventos (pedido_id, de, para, nota, por, em) VALUES (?,?,?,?,?,?)").bind(ped.id, ped.situacao, ped.situacao, "ATENÇÃO: pagamento confirmado pelo Asaas com o pedido já " + ped.situacao + ". Confira o estoque e fale com o cliente (estornar ou reativar).", "asaas", agora()),
        ]);
        await avisarPagoEmDobro(env, ped.id);
        resultado = "pago_fora_do_prazo";
      }
      else if ((ev.event === "CHECKOUT_EXPIRED" || ev.event === "CHECKOUT_CANCELED") && ped.situacao === "aguardando_pagamento") {
        try { await mudarSituacao(env, ped.id, "expirado", "asaas", { sistema: true }); resultado = "expirado"; } catch { resultado = "mudou_antes"; } // pago ou encerrado no mesmo instante
      }
      else if (ev.event === "PAYMENT_REFUNDED") {
        await env.DB.batch([
          env.DB.prepare("UPDATE pedidos SET pagamento_status='estornado', asaas_pagamento_id=COALESCE(asaas_pagamento_id, ?), atualizado_em=? WHERE id=?").bind(ev.payment?.id ?? null, agora(), ped.id),
          env.DB.prepare("INSERT INTO pedido_eventos (pedido_id, de, para, nota, por, em) VALUES (?,?,?,?,?,?)").bind(ped.id, ped.situacao, ped.situacao, "Pagamento estornado no Asaas", "asaas", agora()),
        ]);
        resultado = "estornado";
      }
    }
  } catch (e) {
    // Falhou no meio: apaga a marca para o Asaas poder reenviar (ele tenta de novo quando a resposta não é 200).
    await env.DB.prepare("DELETE FROM eventos_externos WHERE origem='asaas' AND id=?").bind(evId).run();
    throw e;
  }
  await env.DB.prepare("UPDATE eventos_externos SET resultado=? WHERE origem='asaas' AND id=?").bind(resultado, evId).run();
  return json({ ok: true, resultado });
}

/** Antes de encerrar um pedido sem pagamento (prazo vencido ou cliente tentando de novo): se ele foi pelo Asaas,
 *  confere lá (27/12). "pago" = estava pago (marcado agora); "erro" = não deu para conferir; "nao" = pode encerrar. */
function contaDoPedido(env: Env, ped: Raw) {
  return ped.teste === 1 && env.ASAAS_ENV !== "producao" ? contaAsaas(env, true) : contaAsaas(env);
}
/** Deixa uma nota no pedido (uma vez só) quando a consulta ao Asaas é recusada (ex.: chave trocada ou apagada). */
async function notaConsultaRecusada(env: Env, pedidoId: string, situacao: string, status: number) {
  const nota = `ATENÇÃO: o Asaas recusou a consulta do pagamento (HTTP ${status}). Confira a chave da conta no GitHub; enquanto isso o pedido não vence sozinho.`;
  console.error("asaas consulta recusada", pedidoId, status);
  await env.DB.prepare("INSERT INTO pedido_eventos (pedido_id, de, para, nota, por, em) SELECT ?,?,?,?,?,? WHERE NOT EXISTS (SELECT 1 FROM pedido_eventos WHERE pedido_id=? AND nota=?)").bind(pedidoId, situacao, situacao, nota, "asaas", agora(), pedidoId, nota).run().catch(() => {});
}
/** Confere no Asaas se o pedido foi pago (pagamentos da página de cobrança do pedido: filtro checkoutSession).
 *  "analise" = pagamento em análise de risco: não encerrar nem abrir outro. */
export async function pagoNoAsaas(env: Env, pedidoId: string): Promise<"pago" | "nao" | "erro" | "analise"> {
  const ped = await env.DB.prepare("SELECT situacao, pagamento_status, asaas_checkout_id, teste FROM pedidos WHERE id=?").bind(pedidoId).first<Raw>();
  if (!ped?.asaas_checkout_id) return "nao";
  if (ped.pagamento_status === "pago") return "pago";
  if (await jaDevolvido(env, "asaas-link:" + ped.asaas_checkout_id)) return "nao";
  const conta = contaDoPedido(env, ped);
  if (!conta.chave) return "nao";
  let out: Raw;
  try {
    const r = await fetch(`${conta.base}/payments?checkoutSession=${encodeURIComponent(String(ped.asaas_checkout_id))}&limit=20`, { headers: { access_token: conta.chave, "User-Agent": "drgiga-plataforma" } });
    if (r.status === 401 || r.status === 403) await notaConsultaRecusada(env, pedidoId, String(ped.situacao), r.status);
    if (!r.ok) return "erro";
    out = await r.json();
  } catch { return "erro"; }
  const lista: Raw[] = Array.isArray(out?.data) ? out.data : [];
  const pago = lista.find((x) => ["RECEIVED", "CONFIRMED", "RECEIVED_IN_CASH"].includes(String(x?.status)));
  if (!pago) return lista.some((x) => String(x?.status) === "AWAITING_RISK_ANALYSIS") ? "analise" : "nao";
  if (ped.situacao === "aguardando_pagamento") {
    try { await mudarSituacao(env, pedidoId, "pago", "asaas", { sistema: true, nota: `Pagamento confirmado no Asaas (${pago.id})` }); } catch {
      const agoraPed = await env.DB.prepare("SELECT pagamento_status FROM pedidos WHERE id=?").bind(pedidoId).first<Raw>();
      if (agoraPed?.pagamento_status !== "pago") return "erro";
    }
  }
  return "pago";
}

/** Fecha a página de cobrança antiga (cliente abriu outra): ela não aceita mais pagamento. Melhor esforço. */
export async function cancelarCheckoutAsaas(env: Env, pedidoId: string) {
  const ped = await env.DB.prepare("SELECT asaas_checkout_id, teste FROM pedidos WHERE id=?").bind(pedidoId).first<Raw>();
  if (!ped?.asaas_checkout_id) return;
  const conta = contaDoPedido(env, ped);
  if (!conta.chave) return;
  try {
    const r = await fetch(`${conta.base}/checkouts/${encodeURIComponent(String(ped.asaas_checkout_id))}/cancel`, { method: "POST", headers: { access_token: conta.chave, "User-Agent": "drgiga-plataforma" }, signal: AbortSignal.timeout(5000) }); // o cliente está esperando a confirmação do pedido
    if (!r.ok) console.error("asaas cancelar checkout", pedidoId, r.status);
  } catch (e) { console.error("asaas cancelar checkout", pedidoId, e); }
}
