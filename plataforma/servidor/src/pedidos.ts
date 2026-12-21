// Pedidos: registro no banco, reserva de estoque, situações com transições permitidas.
import type { Env, Raw } from "./tipos";
import { ErroUsuario, agora, soDigitos, auditar } from "./util";
import { calcularPedido, type PedidoEntrada, type Contexto } from "./preco";
import { exportar } from "./catalogo";

/** Situações e para onde cada uma pode ir. "sistema" = só o servidor muda (pagamento, prazo, rastreio). */
export const SITUACOES: Record<string, { nome: string; vai: string[]; final?: boolean }> = {
  aguardando_pagamento: { nome: "Aguardando pagamento", vai: ["cancelado"] },
  novo: { nome: "Novo", vai: ["separando", "cancelado"] },
  pago: { nome: "Pago", vai: ["separando", "cancelado"] },
  separando: { nome: "Separando", vai: ["saiu_entrega", "pronto_retirada", "postado", "cancelado"] },
  saiu_entrega: { nome: "Saiu para entrega", vai: ["entregue", "nao_entregue"] },
  nao_entregue: { nome: "Não entregue", vai: ["saiu_entrega", "cancelado"] },
  postado: { nome: "Postado", vai: ["em_transito", "entregue"] },
  em_transito: { nome: "Em trânsito", vai: ["entregue"] }, // normalmente muda sozinho pelo rastreio (src/rastreio.ts)
  pronto_retirada: { nome: "Pronto para retirar", vai: ["retirado", "cancelado"] },
  entregue: { nome: "Entregue", vai: [], final: true },
  retirado: { nome: "Retirado", vai: [], final: true },
  cancelado: { nome: "Cancelado", vai: [], final: true },
  expirado: { nome: "Expirado (não pago)", vai: [], final: true },
};
const RESERVA_ONLINE_MIN = 60;          // checkout do Asaas expira em 60 min
export const RESERVA_WHATSAPP_HORAS_PADRAO = 24; // Fernando 20/12: 24 h; ele muda no painel (Configurar > Pedido e checkout)
/** Horas que o pedido pelo WhatsApp segura o estoque. Fica no KV (ajuste do servidor, não vai para o dados.json da loja). */
export async function horasReservaWhatsapp(env: Env) {
  const v = Number(await env.KV.get("ajuste:reservaWhatsappHoras"));
  return Number.isInteger(v) && v >= 1 && v <= 168 ? v : RESERVA_WHATSAPP_HORAS_PADRAO;
}

export const hojeRecife = () => new Intl.DateTimeFormat("en-CA", { timeZone: "America/Recife" }).format(new Date());

export function contexto(env: Env): Contexto {
  return {
    hoje: hojeRecife(),
    jaComprou: async (tel) => !!(await env.DB.prepare("SELECT 1 FROM pedidos p JOIN clientes c ON c.id=p.cliente_id WHERE c.telefone=? AND (p.pagamento_status='pago' OR p.situacao IN ('separando','saiu_entrega','postado','em_transito','pronto_retirada','entregue','retirado')) LIMIT 1").bind(tel).first()),
    usosCupom: async (code) => (await env.DB.prepare("SELECT COUNT(*) AS n FROM cupom_usos WHERE cupom=?").bind(code).first<{ n: number }>())?.n ?? 0,
    coordsCep: async (cep) => {
      const nome = `${cep.slice(0, 2)}${Number(cep[2]) < 5 ? "a" : "b"}`;
      const cache = await env.KV.get(`cep:${nome}`, "json") as Raw;
      let d = cache;
      if (!d) {
        const r = await fetch(`${env.SITE_URL}/cep/${nome}.json`);
        if (!r.ok) return null;
        d = await r.json();
        await env.KV.put(`cep:${nome}`, JSON.stringify(d), { expirationTtl: 86400 * 7 });
      }
      const row = d?.r?.[cep.slice(2)];
      return row && typeof row[3] === "number" ? { lat: row[3] / 1e4, lng: row[4] / 1e4 } : null;
    },
  };
}

/** Catálogo como o site vê, mas com o estoque já descontando reservas de outros pedidos. */
async function catalogoDisponivel(env: Env) {
  const d = await exportar(env);
  const res = (await env.DB.prepare("SELECT id, reservado FROM produtos WHERE reservado>0").all<Raw>()).results;
  const resV = (await env.DB.prepare("SELECT produto_id, rotulo, reservado FROM variacoes WHERE reservado>0").all<Raw>()).results;
  for (const p of d.produtos) {
    const r = res.find((x) => x.id === p.id); if (r && p.st != null) p.st = p.st - r.reservado;
    for (const v of p.v ?? []) { const rv = resV.find((x) => x.produto_id === p.id && x.rotulo === v.l); if (rv && v.st != null) v.st = v.st - rv.reservado; }
  }
  return d;
}

export interface EntradaPedido extends PedidoEntrada { name: string; online?: boolean; address?: Raw; note?: string }

export async function criarPedido(env: Env, inp: EntradaPedido) {
  const nome = String(inp.name ?? "").trim().slice(0, 80);
  const tel = soDigitos(inp.phone);
  if (!nome) throw new ErroUsuario("Preencha seu nome.", 400, "name");
  if (tel.length < 10 || tel.length > 13) throw new ErroUsuario("Confira o WhatsApp com DDD.", 400, "phone");
  const dados = await catalogoDisponivel(env);
  if (!dados.produtos?.length) throw new ErroUsuario("A loja online está em manutenção. Mande o pedido pelo WhatsApp.", 503);
  const calc = await calcularPedido(dados, { ...inp, phone: tel }, contexto(env));
  if (inp.delivery === "entrega" && calc.shippingStatus === "to-confirm" && inp.online) throw new ErroUsuario("O frete pro seu endereço é combinado pelo WhatsApp. Mande o pedido por lá.");
  const online = !!inp.online && inp.paymentMethod !== "dinheiro";
  const t = agora();
  const expira = new Date(Date.now() + (online ? RESERVA_ONLINE_MIN * 60_000 : (await horasReservaWhatsapp(env)) * 3600_000)).toISOString();
  const num = ((await env.DB.prepare("SELECT MAX(numero) AS n FROM pedidos").first<{ n: number | null }>())?.n ?? 1000) + 1;
  const id = `DG${num}`;
  // cliente (um por telefone)
  await env.DB.prepare("INSERT INTO clientes (telefone, nome, criado_em) VALUES (?,?,?) ON CONFLICT(telefone) DO UPDATE SET nome=excluded.nome").bind(tel, nome, t).run();
  const cli = await env.DB.prepare("SELECT id FROM clientes WHERE telefone=?").bind(tel).first<{ id: number }>();
  const st: D1PreparedStatement[] = [
    env.DB.prepare(`INSERT INTO pedidos (id, numero, cliente_id, situacao, pagamento_forma, parcelas, entrega, endereco, subtotal, desconto, cupom, desconto_pix, frete, total, observacao, reserva_expira_em, criado_em, atualizado_em)
      VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`).bind(id, num, cli!.id, online ? "aguardando_pagamento" : "novo", inp.paymentMethod, calc.installments, inp.delivery,
      inp.address ? JSON.stringify(inp.address).slice(0, 2000) : null, calc.subtotalCents, calc.discountCents, calc.couponCode || null, calc.pixDiscountCents,
      calc.shippingFeeCents, calc.totalCents, String(inp.note ?? "").slice(0, 500) || null, expira, t, t),
    env.DB.prepare("INSERT INTO pedido_eventos (pedido_id, de, para, nota, por, em) VALUES (?,?,?,?,?,?)").bind(id, null, online ? "aguardando_pagamento" : "novo", online ? "Pedido com pagamento online" : "Pedido pelo WhatsApp", "cliente", t),
  ];
  calc.linhas.forEach((l, i) => {
    st.push(env.DB.prepare("INSERT INTO pedido_itens (pedido_id, linha, produto_id, variacao, sku, nome, quantidade, unitario) VALUES (?,?,?,?,?,?,?,?)").bind(id, i + 1, l.productId, l.flavor, l.sku, l.nome, l.qty, l.unit));
    // Reserva: o CHECK do banco (reservado <= estoque) derruba o lote inteiro se faltar estoque.
    st.push(l.flavor
      ? env.DB.prepare("UPDATE variacoes SET reservado=reservado+? WHERE produto_id=? AND rotulo=?").bind(l.qty, l.productId, l.flavor)
      : env.DB.prepare("UPDATE produtos SET reservado=reservado+? WHERE id=?").bind(l.qty, l.productId));
  });
  try { await env.DB.batch(st); }
  catch (e: any) {
    if (/CHECK constraint|UNIQUE constraint failed: pedidos/.test(String(e?.message))) throw new ErroUsuario("Alguém acabou de comprar o último item. Atualize o carrinho e tente de novo.", 409);
    throw e;
  }
  return { id, numero: num, situacao: online ? "aguardando_pagamento" : "novo", calc };
}

async function liberarReserva(env: Env, id: string): Promise<D1PreparedStatement[]> {
  const ped = await env.DB.prepare("SELECT reserva_ativa FROM pedidos WHERE id=?").bind(id).first<{ reserva_ativa: number }>();
  if (!ped?.reserva_ativa) return [];
  const itens = (await env.DB.prepare("SELECT produto_id, variacao, quantidade FROM pedido_itens WHERE pedido_id=?").bind(id).all<Raw>()).results;
  return [...itens.map((i) => i.variacao
    ? env.DB.prepare("UPDATE variacoes SET reservado=MAX(0,reservado-?) WHERE produto_id=? AND rotulo=?").bind(i.quantidade, i.produto_id, i.variacao)
    : env.DB.prepare("UPDATE produtos SET reservado=MAX(0,reservado-?) WHERE id=?").bind(i.quantidade, i.produto_id)),
    env.DB.prepare("UPDATE pedidos SET reserva_ativa=0 WHERE id=?").bind(id)];
}
/** Baixa de estoque: tira do estoque e da reserva ao mesmo tempo (quando o pedido é confirmado). */
async function baixarEstoque(env: Env, id: string): Promise<D1PreparedStatement[]> {
  const ped = await env.DB.prepare("SELECT reserva_ativa FROM pedidos WHERE id=?").bind(id).first<{ reserva_ativa: number }>();
  const r = ped?.reserva_ativa ? 1 : 0; // só tira da reserva se este pedido ainda está reservado
  const itens = (await env.DB.prepare("SELECT produto_id, variacao, quantidade FROM pedido_itens WHERE pedido_id=?").bind(id).all<Raw>()).results;
  return [...itens.map((i) => i.variacao
    ? env.DB.prepare("UPDATE variacoes SET reservado=MAX(0,reservado-?1*?4), estoque=CASE WHEN estoque IS NULL THEN NULL ELSE MAX(0,estoque-?1) END WHERE produto_id=?2 AND rotulo=?3").bind(i.quantidade, i.produto_id, i.variacao, r)
    : env.DB.prepare("UPDATE produtos SET reservado=MAX(0,reservado-?1*?3), estoque=CASE WHEN estoque IS NULL THEN NULL ELSE MAX(0,estoque-?1) END WHERE id=?2").bind(i.quantidade, i.produto_id, r)),
    env.DB.prepare("UPDATE pedidos SET reserva_ativa=0 WHERE id=?").bind(id)];
}

export async function mudarSituacao(env: Env, id: string, para: string, por: string, extra: { rastreio?: string; nota?: string; sistema?: boolean } = {}) {
  const p = await env.DB.prepare("SELECT * FROM pedidos WHERE id=?").bind(id).first<Raw>();
  if (!p) throw new ErroUsuario("Pedido não encontrado.", 404);
  const de = p.situacao;
  if (de === para) return { ok: true, igual: true };
  const regra = SITUACOES[de];
  if (!SITUACOES[para]) throw new ErroUsuario("Situação desconhecida.");
  const sistema = extra.sistema && ((de === "aguardando_pagamento" && (para === "pago" || para === "expirado")) || ((de === "postado" || de === "em_transito") && (para === "em_transito" || para === "entregue")));
  if (!sistema && !regra.vai.includes(para)) throw new ErroUsuario(`Não dá para ir de "${regra.nome}" para "${SITUACOES[para].nome}".`, 409);
  if (para === "postado" && !String(extra.rastreio ?? "").trim()) throw new ErroUsuario("Digite o código de rastreio para marcar como postado.", 400, "rastreio");
  if (para === "cancelado" && p.pagamento_status === "pago") throw new ErroUsuario("Esse pedido já foi pago. Faça o estorno no Asaas antes de cancelar (o estorno pelo painel entra junto com o pagamento online).", 409);
  const t = agora();
  const st: D1PreparedStatement[] = [];
  const baixou = ["separando", "saiu_entrega", "nao_entregue", "postado", "em_transito", "pronto_retirada", "entregue", "retirado"].includes(de);
  if (para === "cancelado" || para === "expirado") { if (!baixou) st.push(...(await liberarReserva(env, id))); }
  if (para === "separando" && !baixou) st.push(...(await baixarEstoque(env, id)));
  st.push(env.DB.prepare("UPDATE pedidos SET situacao=?, rastreio=COALESCE(?, rastreio), reserva_expira_em=CASE WHEN ? IN ('separando','cancelado','expirado') THEN NULL ELSE reserva_expira_em END, pagamento_status=CASE WHEN ?='pago' THEN 'pago' WHEN ?='expirado' THEN 'expirado' ELSE pagamento_status END, atualizado_em=? WHERE id=? AND situacao=?")
    .bind(para, extra.rastreio?.trim() || null, para, para, para, t, id, de));
  st.push(env.DB.prepare("INSERT INTO pedido_eventos (pedido_id, de, para, nota, por, em) VALUES (?,?,?,?,?,?)").bind(id, de, para, extra.nota ?? null, por, t));
  if ((para === "pago" || para === "separando") && p.cupom) st.push(env.DB.prepare("INSERT OR IGNORE INTO cupom_usos (cupom, pedido_id, telefone, em) SELECT ?, ?, telefone, ? FROM clientes WHERE id=?").bind(p.cupom, id, t, p.cliente_id));
  try { await env.DB.batch(st); }
  catch (e: any) {
    if (/CHECK constraint/.test(String(e?.message))) throw new ErroUsuario("Não há estoque livre para confirmar este pedido (outros pedidos já reservaram). Confira o estoque.", 409);
    throw e;
  }
  if (!sistema) await auditar(env, por, "pedido", id, "situacao", { situacao: de }, { situacao: para });
  return { ok: true, de, para };
}

/** Cron: pedidos com reserva vencida e sem pagamento viram "expirado" e devolvem o estoque. */
export async function expirarReservas(env: Env) {
  const vencidos = (await env.DB.prepare("SELECT id, situacao FROM pedidos WHERE reserva_expira_em IS NOT NULL AND reserva_expira_em < ? AND situacao IN ('aguardando_pagamento','novo')").bind(agora()).all<Raw>()).results;
  for (const v of vencidos) {
    if (v.situacao === "aguardando_pagamento") { await mudarSituacao(env, v.id, "expirado", "sistema", { sistema: true, nota: "Pagamento não feito no prazo" }); continue; }
    // Pedido pelo WhatsApp não é cancelado sozinho (regra comercial: decisão do Fernando); só devolve o estoque reservado.
    await env.DB.batch([...(await liberarReserva(env, v.id)),
      env.DB.prepare("UPDATE pedidos SET reserva_expira_em=NULL, atualizado_em=? WHERE id=?").bind(agora(), v.id),
      env.DB.prepare("INSERT INTO pedido_eventos (pedido_id, de, para, nota, por, em) VALUES (?,?,?,?,?,?)").bind(v.id, v.situacao, v.situacao, `Reserva de estoque liberada após ${await horasReservaWhatsapp(env)} h sem confirmação`, "sistema", agora())]);
  }
  return vencidos.length;
}
