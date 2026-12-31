// Cálculo do pedido NO SERVIDOR. Separado de propósito das contas da loja (plataforma/loja/src/contas.ts), para conferir
// o pedido sem confiar nela. Qualquer mudança de regra comercial precisa mudar nos dois lugares; os testes
// preco.test.ts e contas-loja.test.ts comparam um com o outro. O preço nunca vem do navegador.
import type { Raw } from "./tipos";
import { ErroUsuario } from "./util";

export interface ItemEntrada { productId: number; flavor?: string | null; qty: number }
export interface PedidoEntrada {
  items: ItemEntrada[];
  couponCode?: string;
  creditoClube?: number; // centavos; quem confere saldo e limite é src/clube.ts
  delivery: "entrega" | "retirada";
  cep?: string;
  neighborhood?: string;
  paymentMethod: "pix" | "cartao" | "dinheiro";
  installments?: number;
  phone: string;
}
/** Onde a loja aceita dinheiro (Fernando, 26/12; painel: Configurar > Pagamento). Sem a escolha gravada: retirada sempre;
 *  entrega só enquanto não há pagamento pelo site. A mesma regra está na loja (dinheiroOnde, em shim/local-api.ts). */
export function dinheiroOnde(pag: Raw, online: boolean): { entrega: boolean; retirada: boolean } {
  const m = pag?.metodosAceitos ?? {};
  return { entrega: !!m.dinheiro && (pag.dinheiroEntrega ?? (!online || !(m.pix || m.cartao))), retirada: !!m.dinheiro && pag.dinheiroRetirada !== false };
}

export interface Contexto {
  /** O cliente paga pelo site? (muda onde o dinheiro é aceito quando a loja não escolheu) */
  pagamentoOnline?: boolean;
  /** O telefone já tem pedido pago/confirmado? (cupom de primeira compra) */
  jaComprou: (telefoneDigitos: string) => Promise<boolean>;
  /** Quantas vezes o cupom já foi usado (limite de usos). */
  usosCupom: (codigo: string) => Promise<number>;
  /** Cupom de um cliente só (`pessoal`): é deste telefone? Sem a função, não confere (a loja é avisada por outro caminho). */
  cupomDoCliente?: (codigo: string, telefoneDigitos: string) => Promise<boolean>;
  /** Coordenadas do CEP (base de CEPs do site). */
  coordsCep: (cep8: string) => Promise<{ lat: number; lng: number } | null>;
  /** Data de hoje em America/Recife, AAAA-MM-DD. */
  hoje: string;
}

const brl = (c: number) => (c / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
export const normalizar = (v: string) => v.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
export function distanciaKm(lat1: number, lng1: number, lat2: number, lng2: number) {
  const r = (d: number) => (d * Math.PI) / 180;
  const a = Math.sin(r(lat2 - lat1) / 2) ** 2 + Math.cos(r(lat1)) * Math.cos(r(lat2)) * Math.sin(r(lng2 - lng1) / 2) ** 2;
  return 6371 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

export function cotarFrete(frete: Raw, bairro: string, distKm: number | null, valorCentavos: number) {
  const faixas = (frete.faixasKm ?? []).filter((b: Raw) => b.visivel !== false).sort((a: Raw, b: Raw) => a.ateKm - b.ateKm);
  const n = normalizar(bairro ?? "");
  const area = n ? (frete.bairrosFreteGratis ?? []).find((a: string) => { const x = normalizar(a); return n === x || n.startsWith(`${x} `); }) ?? null : null;
  const km = distKm !== null && Number.isFinite(distKm) && distKm >= 0 ? Math.round(distKm * 10) / 10 : null;
  const faixa = area ? (faixas[0] ?? null) : km !== null ? (faixas.find((b: Raw) => km <= b.ateKm) ?? null) : null;
  if (!faixa) return { status: "to-confirm" as const, feeCents: null as number | null, distanciaKm: km };
  const gratis = faixa.freteGratisAPartirDeCentavos ?? null;
  if (gratis !== null && valorCentavos >= gratis) return { status: "free" as const, feeCents: 0, distanciaKm: km };
  if (faixa.taxaCentavos != null) return { status: "fee" as const, feeCents: faixa.taxaCentavos as number, distanciaKm: km };
  return { status: "to-confirm" as const, feeCents: null, distanciaKm: km };
}

/** Cupom com lista de produtos (Fernando 22/12, nutricionistas): só desconta neles. Sem a lista, vale na loja toda. */
export const cupomPorLista = (c: Raw | null | undefined) => Array.isArray(c?.skus);
export const cupomCobre = (c: Raw | null | undefined, ...skus: (string | null | undefined)[]) => !cupomPorLista(c) || skus.some((s) => !!s && c!.skus.includes(s));
/** Desconto próprio do produto dentro do cupom (`pcts`, por SKU; Fernando 22/12). Sem ele vale a porcentagem geral. */
export const cupomPct = (c: Raw, ...skus: (string | null | undefined)[]): number => { for (const s of skus) if (s && c.pcts?.[s] != null) return c.pcts[s]; return c.valor; };
export const cupomDe = (lista: Raw[] | null | undefined, codigo: string) => (lista ?? []).find((x) => String(x.codigo).toUpperCase() === codigo) ?? null;
/** Quanto o cliente pagou nos produtos que o cupom cobre (já sem cupom e sem a parte deles no desconto do Pix, sem frete).
 *  É a base do crédito do parceiro; fica gravada no pedido, então mudar a lista depois não muda o que já foi vendido. */
export function baseDoCupom(cupom: Raw | null, linhas: { skus: (string | null | undefined)[]; total: number }[], v: { desconto: number; pix: number; aplicado: boolean }): number | null {
  if (!cupomPorLista(cupom)) return null; // vale na loja toda: conta o pedido inteiro (parceiros.ts)
  const tudo = linhas.reduce((a, l) => a + l.total, 0) - v.desconto;
  const parte = linhas.reduce((a, l) => a + (cupomCobre(cupom, ...l.skus) ? l.total : 0), 0) - (v.aplicado ? v.desconto : 0);
  if (tudo <= 0 || parte <= 0) return 0;
  return Math.max(0, parte - Math.round((v.pix * parte) / tudo));
}

export const CUPOM_SEM_REGRA = "Esse cupom ainda não vale no site. Fecha o pedido sem ele e fala com a loja no WhatsApp.";
export async function validarCupom(dados: Raw, codigoBruto: string, subtotal: number, telefone: string, ctx: Contexto, grupos?: Map<number, number>) {
  const code = String(codigoBruto ?? "").trim().toUpperCase().replace(/\s+/g, "");
  if (!code) throw new ErroUsuario("Digite o código do cupom.");
  const c = (dados.config.cupons ?? []).find((x: Raw) => String(x.codigo).toUpperCase() === code);
  if (!c || !c.ativo) throw new ErroUsuario("Esse cupom não existe ou não está ativo. Confira o código e tente de novo.");
  if (c.validade && ctx.hoje > c.validade) throw new ErroUsuario("Esse cupom já venceu. Mas seu pedido segue normal, sem desconto.");
  if (c.primeira && (await ctx.jaComprou(telefone))) throw new ErroUsuario(`O cupom ${c.codigo} é só pra primeira compra.`);
  if (c.pessoal && ctx.cupomDoCliente && !(await ctx.cupomDoCliente(code, telefone))) throw new ErroUsuario("Esse cupom é o presente de outro cliente. Use o mesmo WhatsApp que recebeu a mensagem, ou tire o cupom.");
  if (c.limite != null && (await ctx.usosCupom(code)) >= c.limite) throw new ErroUsuario("Esse cupom já atingiu o limite de usos.");
  // Só "percent" e "fixed" têm regra de cálculo definida. O painel deixa cadastrar "frete" (frete grátis), mas a regra
  // ainda não foi definida pelo Fernando: recusar em vez de dar NaN ou um desconto inventado (auditoria 21/12, F-017).
  if (c.tipo !== "percent" && c.tipo !== "fixed") throw new ErroUsuario(CUPOM_SEM_REGRA);
  if (cupomPorLista(c) && subtotal <= 0) return { cupom: c, code: String(c.codigo).toUpperCase(), discountCents: 0, somaComPix: c.somaComPix !== false };
  if (c.min != null && subtotal < c.min) throw new ErroUsuario(`Esse cupom vale em compras a partir de ${brl(c.min)}. Faltam ${brl(c.min - subtotal)} no seu pedido.`);
  // porcentagens diferentes: uma conta para cada grupo de produtos (grupos = valor coberto em cada porcentagem)
  const bruto = c.tipo !== "percent" ? c.valor
    : c.pcts && grupos ? [...grupos].reduce((n, [pct, v]) => n + Math.round((v * pct) / 100), 0)
    : Math.round((subtotal * c.valor) / 100);
  return { cupom: c, code: String(c.codigo).toUpperCase(), discountCents: Math.max(0, Math.min(bruto, subtotal)), somaComPix: c.somaComPix !== false };
}

export interface Linha { productId: number; flavor: string | null; sku: string | null; nome: string; qty: number; unit: number }

export async function calcularPedido(dados: Raw, args: PedidoEntrada, ctx: Contexto) {
  const c = dados.config ?? {};
  const loja = c.loja ?? {};
  const pag = c.pagamento ?? {};
  if (args.delivery !== "entrega" && args.delivery !== "retirada") throw new ErroUsuario("Escolha entrega ou retirada.");
  if (args.delivery === "entrega" && loja.entregaAtiva === false) throw new ErroUsuario("A loja está só com retirada no momento. Escolha retirada pra fechar o pedido.");
  if (args.delivery === "retirada" && loja.retiradaAtiva === false) throw new ErroUsuario("A loja está só com entrega no momento. Escolha entrega pra fechar o pedido.");
  const method = args.paymentMethod ?? "pix";
  if (!["pix", "cartao", "dinheiro"].includes(method) || !pag.metodosAceitos?.[method]) throw new ErroUsuario("Essa forma de pagamento não está aceita no momento. Escolha outra pra fechar o pedido.");
  if (method === "dinheiro" && !dinheiroOnde(pag, !!ctx.pagamentoOnline)[args.delivery]) throw new ErroUsuario(`A loja não recebe em dinheiro na ${args.delivery}. Escolha outra forma de pagamento.`, 400, "paymentMethod");
  if (!Array.isArray(args.items) || args.items.length === 0) throw new ErroUsuario("O carrinho está vazio.");
  if (args.items.length > 60) throw new ErroUsuario("Itens demais no pedido.");

  let subtotal = 0;
  const qd = c.descontoQuantidade;
  const unidades: Record<number, number> = {};
  for (const it of args.items) {
    const q = Number(it.qty);
    if (!Number.isInteger(q) || q < 1 || q > 99) throw new ErroUsuario("Quantidade inválida no carrinho.");
    unidades[it.productId] = (unidades[it.productId] ?? 0) + q;
  }
  const pctQtd = (p: Raw, v: Raw | undefined, u: number) => {
    if (!qd?.ativo || !Array.isArray(qd.faixas)) return 0;
    const sk: string[] = qd.skus ?? [];
    if (!(p.sku && sk.includes(p.sku)) && !(p.v ?? []).some((x: Raw) => x.sku && sk.includes(x.sku))) return 0;
    const promo = v ? (v.pp ?? p.pp) : p.pp;
    if (!qd.acumulaComPromocao && promo != null && promo < (v?.pr ?? p.pr)) return 0;
    let pct = 0;
    for (const t of qd.faixas) if (t.min >= 2 && u >= t.min && t.pct > pct) pct = t.pct;
    return pct;
  };
  const cupom = cupomDe(c.cupons, String(args.couponCode ?? "").trim().toUpperCase().replace(/\s+/g, ""));
  const cobre = (p: Raw) => cupomCobre(cupom, p.sku, ...(p.v ?? []).map((x: Raw) => x.sku));
  let cheioCupom = 0, subtotalCupom = 0; // só os produtos que o cupom cobre (sem lista = todos)
  const grupos = new Map<number, number>();
  const linhas: Linha[] = [];
  let leveMais = false;
  for (const it of args.items) {
    const p = (dados.produtos as Raw[]).find((x) => x.id === it.productId);
    if (!p || p.at === false || p.pc) throw new ErroUsuario("Um dos produtos do carrinho não está mais disponível.");
    const v = (p.v ?? []).find((x: Raw) => x.l === it.flavor);
    if (p.v?.length && !v) throw new ErroUsuario(`Escolha o sabor de ${p.n}.`);
    const st = v ? v.st : p.st;
    const nome = `${p.n}${it.flavor ? ` (${it.flavor})` : ""}`;
    if (st != null && st <= 0) throw new ErroUsuario(`${nome} esgotou. Remove do pedido pra continuar.`);
    if (st != null && it.qty > st) throw new ErroUsuario(`Só restam ${st} un. de ${nome}. Ajusta a quantidade pra fechar o pedido.`);
    const unit = v?.pp ?? v?.pr ?? p.pp ?? p.pr;
    const pct = pctQtd(p, v, unidades[it.productId] ?? it.qty);
    if (pct > 0) leveMais = true;
    const u = pct > 0 ? Math.round(unit * (1 - pct / 100)) : unit;
    subtotal += u * it.qty;
    if (cobre(p)) {
      cheioCupom += unit * it.qty; subtotalCupom += u * it.qty;
      if (cupom) { const k = cupomPct(cupom, p.sku, ...(p.v ?? []).map((x: Raw) => x.sku)); grupos.set(k, (grupos.get(k) ?? 0) + unit * it.qty); }
    }
    linhas.push({ productId: p.id, flavor: v ? v.l : null, sku: v?.sku ?? p.sku ?? null, nome: p.n, qty: it.qty, unit: u });
  }
  const cond = { visivel: pag.condicoes?.visivel !== false, pix: pag.condicoes?.descontoPixPercentual ?? 5, parcelas: pag.condicoes?.parcelasSemJurosMaximas ?? 3 };
  // Desconto do Pix/dinheiro sobre um valor (0% = desligado).
  const descontoAVista = (v: number) => (method === "pix" || method === "dinheiro") && cond.visivel ? Math.max(0, Math.min(Math.round((v * cond.pix) / 100), v)) : 0;
  let discountCents = 0, couponCode = "", pixBloqueado = false;
  if (String(args.couponCode ?? "").trim()) {
    // Cupom não soma com o leve mais, pague menos: vale o maior. Com lista de produtos, a comparação é só entre eles;
    // os outros produtos do carrinho seguem como se não houvesse cupom.
    const ck = await validarCupom(dados, args.couponCode!, cheioCupom, args.phone, ctx, grupos);
    // Cupom com somaComPix=false (Fernando 22/12) também não soma com o Pix/dinheiro: vale o que deixar os produtos mais
    // baratos, o cupom sozinho ou o resto sem ele (empate = cupom).
    const naoSoma = !ck.somaComPix && descontoAVista(subtotal) > 0;
    const fora = subtotal - subtotalCupom;
    if ((!cupomPorLista(ck.cupom) || cheioCupom > 0) && ck.discountCents >= cheioCupom - subtotalCupom && (!naoSoma || cheioCupom + fora - ck.discountCents <= subtotal - descontoAVista(subtotal))) {
      pixBloqueado = naoSoma;
      subtotal = cheioCupom + fora;
      for (const l of linhas) {
        const p = (dados.produtos as Raw[]).find((x) => x.id === l.productId);
        if (!cobre(p)) continue;
        const v = (p.v ?? []).find((x: Raw) => x.l === l.flavor);
        leveMais = false; // só há cupom ou leve mais: aqui venceu o cupom
        l.unit = v?.pp ?? v?.pr ?? p.pp ?? p.pr;
      }
      discountCents = ck.discountCents;
      couponCode = ck.code;
    }
  }
  const after = Math.max(0, subtotal - discountCents);
  // crédito do clube sai antes do Pix; como o Pix, não muda a conta do frete grátis
  const creditoClubeCents = Math.max(0, Math.min(Math.floor(Number(args.creditoClube) || 0), after));
  const pagar = after - creditoClubeCents;
  const pixDiscountCents = pixBloqueado ? 0 : descontoAVista(pagar);
  const installments = method === "cartao" ? Math.min(Math.max(1, Math.floor(args.installments ?? 1)), cond.visivel ? cond.parcelas : 1) : 1;
  let total = pagar - pixDiscountCents;
  let frete = { status: "pickup" as string, feeCents: 0 as number | null, distanciaKm: null as number | null };
  if (args.delivery === "entrega") {
    const f = c.frete ?? {};
    const cep = String(args.cep ?? "").replace(/\D/g, "");
    let dist: number | null = null;
    if (cep.length === 8 && f.origemLat != null) {
      const pt = await ctx.coordsCep(cep);
      if (pt) dist = distanciaKm(f.origemLat, f.origemLng, pt.lat, pt.lng);
    }
    // frete grátis conta os produtos após cupom; Pix não conta (Fernando 17/12/2026)
    frete = cotarFrete(f, args.neighborhood ?? "", dist, after);
  }
  const shippingFeeCents = frete.status === "fee" ? (frete.feeCents ?? 0) : 0;
  total += shippingFeeCents;
  return {
    linhas, subtotalCents: subtotal, discountCents, couponCode, creditoClubeCents, leveMais, pixDiscountCents,
    pixDiscountPercent: pixDiscountCents > 0 ? cond.pix : 0, installments,
    installmentCents: installments > 1 ? Math.round(total / installments) : total,
    shippingFeeCents, shippingStatus: frete.status, shippingDistanceKm: frete.distanciaKm, totalCents: total,
  };
}
