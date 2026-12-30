// Mercado Pago dentro da loja (Fernando, 26/12: "checkout inteligente", sem o cliente sair da página; imagem aprovada).
// Pix: o servidor cria o pagamento e devolve o QR Code e o copia e cola, que a loja mostra na própria tela.
// Cartão: os campos são do Mercado Pago (Checkout Bricks, chave pública). O número do cartão vai direto para eles e volta
// só um "token" de uso único; o servidor cria o pagamento com esse token e com o valor DO SERVIDOR (o da loja é ignorado).
// O aviso (webhook) é assinado (x-signature, HMAC-SHA256 com a assinatura secreta) e, mesmo assim, o servidor sempre
// confere o pagamento no próprio Mercado Pago antes de marcar pago.
import type { Env, Raw } from "./tipos";
import { ErroUsuario, agora, iguaisSeguro } from "./util";
import { Est } from "./estado-sync";
import { avisarPagoEmDobro, mudarSituacao, RESERVA_ONLINE_MIN } from "./pedidos";
import { jaDevolvido } from "./devolvidos";

const API = "https://api.mercadopago.com";
export const TENTATIVAS_CARTAO = 5; // cartões recusados por pedido antes de pedir para falar com a loja

export const mercadoPagoPronto = (env: Env) => !!env.MERCADOPAGO_ACCESS_TOKEN && !!env.MERCADOPAGO_PUBLIC_KEY;

const reais = (centavos: number) => Math.round(centavos) / 100;
const emailValido = (e: unknown) => /^[^\s@]{1,64}@[^\s@]{1,190}\.[^\s@]{2,}$/.test(String(e ?? "").trim());
/** E-mail do pagador: o do cliente, se ele deu; senão um do pedido no domínio da loja (o Mercado Pago exige um no Pix). */
const emailPagador = (pedidoId: string, email?: unknown) => (emailValido(email) ? String(email).trim().toLowerCase() : `pedido-${pedidoId.toLowerCase()}@drgigasuplementos.com.br`);

function nomes(nome: string) {
  const p = nome.trim().split(/\s+/);
  return { first_name: (p[0] ?? "").slice(0, 60), last_name: p.slice(1).join(" ").slice(0, 60) };
}

async function mp(env: Env, metodo: "GET" | "POST" | "PUT", caminho: string, corpo?: Raw, idem?: string, limiteMs?: number) {
  const h: Record<string, string> = { Authorization: `Bearer ${env.MERCADOPAGO_ACCESS_TOKEN}`, "Content-Type": "application/json" };
  if (idem) h["X-Idempotency-Key"] = idem;
  let r: Response;
  try {
    r = await fetch(API + caminho, { method: metodo, headers: h, body: corpo ? JSON.stringify(corpo) : undefined, ...(limiteMs ? { signal: AbortSignal.timeout(limiteMs) } : {}) });
  } catch (e) {
    if (!limiteMs) throw e;
    return { ok: false, status: 0, out: { erro: "tempo esgotado" } as Raw }; // passou do limite: quem chamou trata como erro
  }
  const out: Raw = await r.json().catch(() => ({}));
  return { ok: r.ok, status: r.status, out };
}

/** Horário no formato que o Mercado Pago aceita (com fuso). */
const expiraEm = (min: number) => new Date(Date.now() + min * 60_000).toISOString().replace("Z", "+00:00");

export interface PedidoMp { id: string; total: number; nome: string; telefone: string; email?: string; cpf?: unknown; resumo: string }
const cpfValido = (c: unknown) => { const d = String(c ?? "").replace(/\D/g, ""); return d.length === 11 ? d : null; };

const base = (env: Env, origem: string, p: PedidoMp, email: string) => ({
  transaction_amount: reais(p.total),
  description: `Pedido Dr. Giga ${p.id}`,
  external_reference: p.id,
  statement_descriptor: "DRGIGA",
  notification_url: `${origem}/api/mercadopago/aviso`,
  payer: { email, ...(cpfValido(p.cpf) ? { identification: { type: "CPF", number: cpfValido(p.cpf) } } : {}) },
  additional_info: {
    items: [{ id: p.id, title: p.resumo.slice(0, 250) || `Pedido ${p.id}`, quantity: 1, unit_price: reais(p.total), category_id: "health" }],
    payer: { ...nomes(p.nome), phone: { area_code: p.telefone.slice(-11, -9), number: p.telefone.slice(-9) } },
  },
});

async function evento(env: Env, id: string, nota: string) {
  await env.DB.prepare("INSERT INTO pedido_eventos (pedido_id, de, para, nota, por, em) VALUES (?,?,?,?,?,?)").bind(id, null, "aguardando_pagamento", nota, "mercadopago", agora()).run();
}

/** Pix: cria (ou repete, pela chave de idempotência) o pagamento e devolve o QR Code. Vale o mesmo tempo da reserva. */
export async function criarPixMercadoPago(env: Env, origem: string, p: PedidoMp) {
  if (!mercadoPagoPronto(env)) throw new ErroUsuario("O Pix online ainda não está configurado. Mande o pedido pelo WhatsApp.", 503);
  const corpo = { ...base(env, origem, p, emailPagador(p.id, p.email)), payment_method_id: "pix", date_of_expiration: expiraEm(RESERVA_ONLINE_MIN) };
  // até 15 s (supervisor 29/12): se o Mercado Pago não responder, o pedido é encerrado e a chave do site é apagada, para o
  // cliente poder tentar de novo. Um Pix que tenha nascido lá não foi mostrado a ninguém.
  const r = await mp(env, "POST", "/v1/payments", corpo, `dg-pix-${p.id}`, 15_000);
  const td = r.out?.point_of_interaction?.transaction_data;
  if (!r.ok || !td?.qr_code) {
    console.log("mercadopago pix erro", r.status, JSON.stringify(r.out).slice(0, 400));
    throw new ErroUsuario("O Pix online está fora do ar agora. Mande o pedido pelo WhatsApp que a gente resolve.", 502);
  }
  await Promise.all([Est.put(env, `mp:pix:${p.id}`, String(r.out.id)), Est.put(env, `mp:usou:${p.id}`, "1"), evento(env, p.id, `Pix Mercado Pago criado (${reais(p.total).toFixed(2)})`)]);
  return { forma: "pix" as const, qr: String(td.qr_code), qrImagem: td.qr_code_base64 ? `data:image/png;base64,${td.qr_code_base64}` : null, expiraEm: Date.now() + RESERVA_ONLINE_MIN * 60_000 };
}

/** O pedido saiu de "aguardando pagamento" antes do prazo (o cliente refez o pedido): cancela o Pix dele no Mercado Pago, para o
 *  código que ficou copiado no banco não ser mais aceito (28/12). Se não der para cancelar, só anota: o pagamento que cair depois
 *  ainda é reconhecido e avisado no pedido. */
export async function cancelarPixMercadoPago(env: Env, pedidoId: string) {
  if (!mercadoPagoPronto(env)) return;
  const pg = await Est.get(env, `mp:pix:${pedidoId}`);
  if (!pg) return;
  const r = await mp(env, "PUT", `/v1/payments/${encodeURIComponent(pg)}`, { status: "cancelled" }, undefined, 5000).catch(() => null); // 5 s: não prende o pedido novo
  if (r?.ok && r.out?.status === "cancelled") await evento(env, pedidoId, "Pix antigo cancelado no Mercado Pago (o cliente refez o pedido)");
  else console.log("mercadopago cancelar pix", pedidoId, r?.status, JSON.stringify(r?.out ?? {}).slice(0, 200));
}

/** Cartão: o que a loja precisa para mostrar os campos do Mercado Pago. Nada é cobrado ainda. */
export async function dadosCartaoMercadoPago(env: Env, p: PedidoMp, parcelasMax: number) {
  if (!mercadoPagoPronto(env)) throw new ErroUsuario("O cartão online ainda não está configurado. Mande o pedido pelo WhatsApp.", 503);
  await Est.put(env, `mp:usou:${p.id}`, "1");
  await Est.put(env, `mp:parc:${p.id}`, String(Math.max(1, Math.min(12, Math.trunc(parcelasMax)))));
  return { forma: "cartao" as const, chavePublica: env.MERCADOPAGO_PUBLIC_KEY!, totalCents: p.total, parcelasMax: Math.max(1, Math.min(12, Math.trunc(parcelasMax))), email: emailValido(p.email) ? String(p.email).trim().toLowerCase() : null, cpf: cpfValido(p.cpf) }; // já preenchidos no checkout: vão prontos para os campos do Mercado Pago
}

/** Motivo da recusa em palavras do cliente (status_detail do Mercado Pago). */
function motivoRecusa(det: string) {
  const m: Record<string, string> = {
    cc_rejected_bad_filled_card_number: "O número do cartão está errado. Confira e tente de novo.",
    cc_rejected_bad_filled_date: "A validade do cartão está errada. Confira e tente de novo.",
    cc_rejected_bad_filled_security_code: "O código de segurança está errado. Confira e tente de novo.",
    cc_rejected_bad_filled_other: "Algum dado do cartão está errado. Confira e tente de novo.",
    cc_rejected_insufficient_amount: "O cartão não tem limite para esse valor. Tente outro cartão ou pague no Pix.",
    cc_rejected_call_for_authorize: "O banco pediu para você autorizar a compra. Ligue para o banco e tente de novo, ou use outro cartão.",
    cc_rejected_card_disabled: "O cartão está bloqueado. Ligue para o banco ou use outro cartão.",
    cc_rejected_duplicated_payment: "Esse pagamento já foi feito agora há pouco. Se precisar, fale com a loja no WhatsApp.",
    cc_rejected_max_attempts: "Muitas tentativas com esse cartão. Use outro cartão ou pague no Pix.",
    cc_rejected_high_risk: "O pagamento foi recusado pela segurança do Mercado Pago. Tente outro cartão ou pague no Pix.",
  };
  return m[det] ?? "O cartão foi recusado. Tente outro cartão ou pague no Pix.";
}

/** Paga com o token do cartão. Só para pedido aguardando pagamento, conferido pelo código do aparelho (c). */
export async function pagarCartaoMercadoPago(env: Env, origem: string, b: Raw) {
  if (!mercadoPagoPronto(env)) throw new ErroUsuario("O cartão online ainda não está configurado. Mande o pedido pelo WhatsApp.", 503);
  const id = String(b?.id ?? ""), c = String(b?.c ?? ""), f: Raw = b?.cartao ?? {};
  if (!/^DG\d+$/.test(id) || c.length < 16) throw new ErroUsuario("Pedido não encontrado.", 404);
  const ped = await env.DB.prepare("SELECT p.id, p.situacao, p.pagamento_status, p.total, p.pagamento_forma, p.parcelas, p.acompanhar_token, c.nome, c.telefone, c.email FROM pedidos p LEFT JOIN clientes c ON c.id=p.cliente_id WHERE p.id=?").bind(id).first<Raw>();
  if (!ped?.acompanhar_token || !iguaisSeguro(c, String(ped.acompanhar_token))) throw new ErroUsuario("Pedido não encontrado.", 404);
  if (ped.pagamento_status === "pago") return { status: "aprovado" };
  if (ped.situacao !== "aguardando_pagamento") throw new ErroUsuario("O tempo para pagar este pedido acabou. Faça o pedido de novo ou chame a loja no WhatsApp.", 409);
  if (ped.pagamento_forma !== "cartao") throw new ErroUsuario("Este pedido é no Pix.", 409);
  if (typeof f.token !== "string" || !/^[\w-]{8,200}$/.test(f.token) || typeof f.payment_method_id !== "string") throw new ErroUsuario("Preencha os dados do cartão.", 400);
  const tentativas = Number((await Est.get(env, `mp:tent:${id}`)) ?? 0);
  // tentou de novo: pode ser que o Mercado Pago tenha aprovado a anterior e a resposta se perdeu (cobraria duas vezes)
  if (tentativas > 0) {
    const ja = await procurarAprovadoMp(env, id);
    if (ja === "erro") throw new ErroUsuario("Não deu para conferir o pagamento agora. Espere um minuto e tente de novo; se já pagou, a confirmação chega sozinha.", 503);
    if (ja) { await confirmarPagamento(env, ja); return { status: "aprovado" }; }
  }
  if (tentativas >= TENTATIVAS_CARTAO) throw new ErroUsuario("Muitas tentativas neste pedido. Pague no Pix ou chame a loja no WhatsApp.", 429);
  await Est.put(env, `mp:tent:${id}`, String(tentativas + 1));
  // parcelas: até o sem juros guardado ao abrir o pagamento (o cliente escolhe nos campos do Mercado Pago)
  const maxParc = Math.max(1, Math.min(12, Number(await Est.get(env, `mp:parc:${id}`)) || Number(ped.parcelas) || 1));
  const parcelas = Math.max(1, Math.min(maxParc, Math.trunc(Number(f.installments) || 1)));
  const email = emailValido(f.payer?.email) ? String(f.payer.email).trim().toLowerCase() : emailPagador(id, ped.email);
  const doc = f.payer?.identification;
  const pedMp: PedidoMp = { id, total: Number(ped.total), nome: String(ped.nome ?? ""), telefone: String(ped.telefone ?? ""), resumo: `Pedido ${id}` };
  const corpo: Raw = {
    ...base(env, origem, pedMp, email),
    token: f.token, installments: parcelas, payment_method_id: f.payment_method_id, binary_mode: true, // aprovado ou recusado na hora
    ...(f.issuer_id ? { issuer_id: String(f.issuer_id) } : {}),
  };
  if (doc && /^(CPF|CNPJ)$/.test(String(doc.type)) && /^\d{11,14}$/.test(String(doc.number ?? "").replace(/\D/g, ""))) corpo.payer.identification = { type: String(doc.type), number: String(doc.number).replace(/\D/g, "") };
  let r: Awaited<ReturnType<typeof mp>>;
  try { r = await mp(env, "POST", "/v1/payments", corpo, `dg-cartao-${id}-${tentativas + 1}`); } catch {
    // sem resposta: pode ter passado. Na próxima tentativa o servidor procura o aprovado antes de cobrar de novo.
    throw new ErroUsuario("Não deu para saber se o cartão passou. Espere um instante e toque em Pagar de novo: se já foi aprovado, não cobra outra vez.", 503);
  }
  if (!r.ok || !r.out?.id) {
    console.log("mercadopago cartao erro", r.status, JSON.stringify(r.out).slice(0, 400));
    if (r.status >= 400 && r.status < 500) return { status: "recusado", motivo: "Algum dado do cartão não foi aceito. Confira e tente de novo, ou pague no Pix." };
    throw new ErroUsuario("O cartão online está fora do ar agora. Pague no Pix ou mande o pedido pelo WhatsApp.", 502);
  }
  if (r.out.status === "approved") {
    await confirmarPagamento(env, r.out);
    return { status: "aprovado" };
  }
  await evento(env, id, `Cartão recusado no Mercado Pago (${String(r.out.status_detail ?? r.out.status).slice(0, 60)})`);
  return { status: "recusado", motivo: motivoRecusa(String(r.out.status_detail ?? "")) };
}

/** Marca pago (ou estornado) a partir de um pagamento LIDO do Mercado Pago. Seguro chamar mais de uma vez. */
async function confirmarPagamento(env: Env, pg: Raw) {
  const id = String(pg.external_reference ?? ""), ref = "mp:" + String(pg.id ?? "");
  if (!/^DG\d+$/.test(id) || ref === "mp:") return { ok: false };
  const ped = await env.DB.prepare("SELECT id, situacao, pagamento_status, total, asaas_pagamento_id FROM pedidos WHERE id=?").bind(id).first<Raw>();
  if (!ped) return { ok: false };
  if (await jaDevolvido(env, ref)) return { ok: true, pago: false }; // a loja já devolveu este pagamento
  if (["refunded", "charged_back"].includes(String(pg.status))) {
    if (ped.pagamento_status === "pago" && ped.asaas_pagamento_id === ref) {
      await env.DB.batch([
        env.DB.prepare("UPDATE pedidos SET pagamento_status='estornado', atualizado_em=? WHERE id=? AND pagamento_status='pago'").bind(agora(), id),
        env.DB.prepare("INSERT INTO pedido_eventos (pedido_id, de, para, nota, por, em) VALUES (?,?,?,?,?,?)").bind(id, ped.situacao, ped.situacao, pg.status === "charged_back" ? "Contestação do cartão no Mercado Pago (chargeback)" : "Pagamento estornado no Mercado Pago", "mercadopago", agora()),
      ]);
      return { ok: true, pago: false, estornado: true };
    }
    return { ok: true, pago: false };
  }
  const valor = Math.round(Number(pg.transaction_amount ?? 0) * 100);
  if (pg.status !== "approved" || pg.currency_id && pg.currency_id !== "BRL" || valor < Number(ped.total) - 1) return { ok: true, pago: false };
  // um pagamento vale para um pedido só (gravado de uma vez: dois avisos ao mesmo tempo não usam o mesmo)
  if (ped.asaas_pagamento_id !== ref) {
    const ok = await env.DB.prepare("UPDATE pedidos SET asaas_pagamento_id=? WHERE id=? AND asaas_pagamento_id IS NULL AND NOT EXISTS (SELECT 1 FROM pedidos WHERE asaas_pagamento_id=?)").bind(ref, id, ref).run();
    const atual = ok.meta.changes ? null : await env.DB.prepare("SELECT situacao, pagamento_status, asaas_pagamento_id FROM pedidos WHERE id=?").bind(id).first<Raw>();
    // outra conferência deste mesmo pagamento gravou a referência agora há pouco (aviso e tela ao mesmo tempo): é pago
    if (atual?.asaas_pagamento_id === ref) { ped.situacao = atual.situacao; ped.pagamento_status = atual.pagamento_status; }
    else if (!ok.meta.changes) {
      // segundo pagamento aprovado para o mesmo pedido (cobrança dupla): avisa uma vez para estornar
      if (atual?.asaas_pagamento_id && atual.asaas_pagamento_id !== ref) {
        const nota = `ATENÇÃO: o cliente foi cobrado DUAS VEZES no Mercado Pago (pagamento ${pg.id}, além do ${String(atual.asaas_pagamento_id).replace(/^\w+:/, "")}). Estorne o pagamento ${pg.id} no Mercado Pago.`;
        await env.DB.prepare("INSERT INTO pedido_eventos (pedido_id, de, para, nota, por, em) SELECT ?,?,?,?,?,? WHERE NOT EXISTS (SELECT 1 FROM pedido_eventos WHERE pedido_id=? AND nota=?)").bind(id, atual.situacao, atual.situacao, nota, "mercadopago", agora(), id, nota).run();
      }
      return { ok: true, pago: false };
    }
  }
  const cartao = pg.payment_type_id === "credit_card" || pg.payment_type_id === "debit_card";
  const parc = Math.trunc(Number(pg.installments));
  const pagoCliente = Math.round(Number(pg.transaction_details?.total_paid_amount ?? 0) * 100);
  const juros = cartao && pagoCliente > valor + 1 ? ` O cliente pagou ${(pagoCliente / 100).toFixed(2)} com juros: confira o parcelamento sem juros na conta do Mercado Pago.` : "";
  if (ped.situacao === "aguardando_pagamento") {
    if (cartao && parc >= 1 && parc <= 12) await env.DB.prepare("UPDATE pedidos SET parcelas=? WHERE id=?").bind(parc, id).run();
    try {
      await mudarSituacao(env, id, "pago", "mercadopago", { sistema: true, nota: `${cartao ? `Cartão${parc > 1 ? " " + parc + "x" : ""}` : "Pix"} confirmado no Mercado Pago (${pg.id}).${juros}` });
    } catch (e) {
      // a outra conferência (aviso ou tela, ao mesmo tempo) já marcou pago: tudo certo
      const agoraPed = await env.DB.prepare("SELECT pagamento_status FROM pedidos WHERE id=?").bind(id).first<Raw>();
      if (agoraPed?.pagamento_status !== "pago") throw e;
    }
  } else if (ped.pagamento_status !== "pago") {
    await env.DB.batch([
      env.DB.prepare("UPDATE pedidos SET pagamento_status='pago', atualizado_em=? WHERE id=?").bind(agora(), id),
      env.DB.prepare("INSERT INTO pedido_eventos (pedido_id, de, para, nota, por, em) VALUES (?,?,?,?,?,?)").bind(id, ped.situacao, ped.situacao, "ATENÇÃO: pagamento confirmado no Mercado Pago com o pedido já " + ped.situacao + ". Confira o estoque e fale com o cliente (estornar ou reativar).", "mercadopago", agora()),
    ]);
    await avisarPagoEmDobro(env, id);
  }
  return { ok: true, pago: true };
}

/** Lê o pagamento no Mercado Pago e aplica. */
export async function conferirPagamentoMp(env: Env, pagamentoId: string): Promise<{ ok: boolean; pago?: boolean; estornado?: boolean; erro?: boolean }> {
  if (!/^\d{1,20}$/.test(pagamentoId) || !mercadoPagoPronto(env)) return { ok: false };
  const r = await mp(env, "GET", `/v1/payments/${pagamentoId}`);
  if (r.status === 404) return { ok: false };
  if (!r.ok) return { ok: false, erro: true }; // falha de leitura: o aviso responde 5xx e o Mercado Pago manda de novo
  return confirmarPagamento(env, r.out);
}

/** Procura no Mercado Pago um pagamento aprovado deste pedido. null = nenhum; "erro" = não deu para ler. */
async function procurarAprovadoMp(env: Env, pedidoId: string): Promise<Raw | null | "erro"> {
  const r = await mp(env, "GET", `/v1/payments/search?external_reference=${encodeURIComponent(pedidoId)}&status=approved&sort=date_created&criteria=asc&limit=10`);
  if (!r.ok) return "erro";
  for (const x of (Array.isArray(r.out?.results) ? r.out.results : []) as Raw[]) {
    if (x?.status === "approved" && String(x.external_reference) === pedidoId && !(await jaDevolvido(env, "mp:" + x.id))) return x;
  }
  return null;
}

/** Antes de encerrar um pedido sem pagamento (prazo vencido ou cliente tentando de novo): se ele usou o Mercado Pago,
 *  confere lá. "pago" = estava pago (marcado agora); "erro" = não deu para conferir (tenta de novo depois); "nao" = pode encerrar. */
export async function pagoNoMercadoPago(env: Env, pedidoId: string): Promise<"pago" | "nao" | "erro"> {
  if (!mercadoPagoPronto(env) || !(await Est.get(env, `mp:usou:${pedidoId}`))) return "nao";
  const achado = await procurarAprovadoMp(env, pedidoId);
  if (achado === "erro") return "erro";
  if (!achado) return "nao";
  const r = await confirmarPagamento(env, achado);
  if (r.pago) return "pago";
  // aprovado, mas não serviu (valor menor, por exemplo): o pedido pode encerrar, e a loja fica sabendo para conferir
  const ped = await env.DB.prepare("SELECT situacao FROM pedidos WHERE id=?").bind(pedidoId).first<Raw>();
  const nota = `ATENÇÃO: há um pagamento aprovado no Mercado Pago (${achado.id}, R$ ${Number(achado.transaction_amount ?? 0).toFixed(2)}) que não fecha com este pedido. Confira e estorne se for o caso.`;
  if (ped) await env.DB.prepare("INSERT INTO pedido_eventos (pedido_id, de, para, nota, por, em) SELECT ?,?,?,?,?,? WHERE NOT EXISTS (SELECT 1 FROM pedido_eventos WHERE pedido_id=? AND nota=?)").bind(pedidoId, ped.situacao, ped.situacao, nota, "mercadopago", agora(), pedidoId, nota).run();
  return "nao";
}

/** A tela do Pix pergunta de tempos em tempos (o aviso pode atrasar): confere o Pix deste pedido no Mercado Pago. */
export async function conferirPixDoPedido(env: Env, b: Raw) {
  const id = String(b?.id ?? ""), c = String(b?.c ?? "");
  if (!/^DG\d+$/.test(id) || c.length < 16) return { ok: false };
  const ped = await env.DB.prepare("SELECT acompanhar_token, pagamento_status FROM pedidos WHERE id=?").bind(id).first<Raw>();
  if (!ped?.acompanhar_token || !iguaisSeguro(c, String(ped.acompanhar_token))) return { ok: false };
  if (ped.pagamento_status === "pago") return { ok: true, pago: true };
  const pid = await Est.get(env, `mp:pix:${id}`);
  return pid ? conferirPagamentoMp(env, pid) : { ok: false };
}

async function hmacHex(segredo: string, texto: string) {
  const k = await crypto.subtle.importKey("raw", new TextEncoder().encode(segredo), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const s = new Uint8Array(await crypto.subtle.sign("HMAC", k, new TextEncoder().encode(texto)));
  return [...s].map((x) => x.toString(16).padStart(2, "0")).join("");
}

/** Confere a assinatura do aviso (igual ao validador oficial do Mercado Pago): HMAC-SHA256 de "id:<data.id>;request-id:<x-request-id>;ts:<ts>;". */
export async function assinaturaMpValida(segredo: string, xSignature: string, xRequestId: string, dataId: string) {
  let ts = "", v1 = "";
  for (const parte of xSignature.split(",")) {
    const i = parte.indexOf("=");
    if (i < 0) continue;
    const k = parte.slice(0, i).trim().toLowerCase(), v = parte.slice(i + 1).trim();
    if (k === "ts") ts = v; else if (k === "v1") v1 = v;
  }
  if (!/^\d+$/.test(ts) || !v1) return false;
  // sem limite de idade: o Mercado Pago repete avisos por horas, e repetir não faz mal (sempre confere no Mercado Pago)
  const partes = [dataId ? `id:${dataId}` : "", xRequestId ? `request-id:${xRequestId}` : "", `ts:${ts}`].filter(Boolean);
  return iguaisSeguro(await hmacHex(segredo, partes.join(";") + ";"), v1.toLowerCase());
}

/** Aviso do Mercado Pago. Só pagamentos; sempre confere no próprio Mercado Pago. */
export async function avisoMercadoPago(env: Env, req: Request) {
  const url = new URL(req.url);
  const b: Raw = await req.json().catch(() => ({}));
  const tipo = String(url.searchParams.get("type") ?? url.searchParams.get("topic") ?? b?.type ?? b?.topic ?? "");
  const dataId = String(url.searchParams.get("data.id") ?? url.searchParams.get("id") ?? b?.data?.id ?? "");
  if (!env.MERCADOPAGO_WEBHOOK_SECRET) return { status: 503, corpo: { ok: false } }; // sem a assinatura configurada, não aceita aviso
  if (!(await assinaturaMpValida(env.MERCADOPAGO_WEBHOOK_SECRET, req.headers.get("x-signature") ?? "", req.headers.get("x-request-id") ?? "", dataId))) return { status: 401, corpo: { ok: false } };
  if (tipo !== "payment" || !dataId) return { status: 200, corpo: { ok: true } }; // outros avisos: só agradece
  const r = await conferirPagamentoMp(env, dataId);
  return { status: r.erro ? 502 : 200, corpo: r };
}
