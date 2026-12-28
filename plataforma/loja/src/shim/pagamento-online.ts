// Pagamento online (22/12): Pix e cartão pela empresa escolhida no painel (InfinitePay, Asaas ou Mercado Pago, este sem sair da loja).
// Só liga quando o index.html tem <meta name="pagamento-servidor" content="https://...">. Sem ela a loja
// continua exatamente como antes (pedido pelo WhatsApp). <meta name="pagamento-rota"> troca a rota
// (a página de teste usa /api/pedido/teste: pedido marcado como teste, sem reservar estoque).
import { pedidosASubstituir, pedidosSubstituidos } from "./painel-pedido";
const CHAVE = "drgiga-pagamento";
export const RESERVA_MS = 60 * 60_000; // igual a RESERVA_ONLINE_MIN do servidor

export function servidorPagamento(): string | null {
  try {
    const v = document.querySelector('meta[name="pagamento-servidor"]')?.getAttribute("content")?.trim();
    return v ? v.replace(/\/+$/, "") : null;
  } catch {
    return null;
  }
}
const rota = () => document.querySelector('meta[name="pagamento-rota"]')?.getAttribute("content")?.trim() || "/api/pedido";

// Empresa que recebe cada forma (28/12): para o aviso antes do botão ("você vai pagar na página segura da ...").
export type EmpresasPagamento = { pix: string; cartao: string; aviso: boolean };
let empresasCache: Promise<EmpresasPagamento | null> | null = null;
export function empresasPagamento(): Promise<EmpresasPagamento | null> {
  const base = servidorPagamento();
  if (!base) return Promise.resolve(null);
  empresasCache ||= fetch(base + "/api/pagamento/empresas").then((r) => (r.ok ? r.json() : null)).catch(() => null);
  return empresasCache;
}
export const NOME_EMPRESA: Record<string, [string, string]> = { infinitepay: ["da", "InfinitePay"], asaas: ["do", "Asaas"] }; // Mercado Pago paga dentro da loja: sem aviso
/** Funil (28/12): conta uma vez por visita quem chegou à etapa Pagamento (só na loja de verdade, não na página de teste). */
export function avisarChegadaPagamento() {
  const base = servidorPagamento();
  if (!base || rota() !== "/api/pedido") return;
  try { if (sessionStorage.getItem("drgiga-funil-pag")) return; sessionStorage.setItem("drgiga-funil-pag", "1"); } catch { /* */ }
  fetch(base + "/api/funil", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ etapa: "pagamento" }), keepalive: true }).catch(() => {});
}

export interface PagamentoGuardado { id: string; c: string; forma: "pix" | "cartao"; totalCents: number; waUrl: string; em: number; itens?: { productId: number; flavor: string; qty: number }[]; mp?: DadosMp; painel?: Record<string, unknown> }

/** Pagamento dentro da loja (Mercado Pago): o que o servidor devolve em `mp`. */
export type DadosMp =
  | { forma: "pix"; qr: string; qrImagem: string | null; expiraEm: number }
  | { forma: "cartao"; chavePublica: string; totalCents: number; parcelasMax: number; email: string | null; cpf?: string | null };
export interface PagamentoDentro { id: string; c: string; totalCents: number; waUrl: string; mp: DadosMp; jaPago?: boolean; painel?: Record<string, unknown>; aoWhatsapp?: () => void }

/** Abre o pagamento: vai para a página da empresa (InfinitePay/Asaas) ou chama `dentro` (Mercado Pago, sem sair da loja). */
export async function iniciarPagamentoOnline(corpo: Record<string, unknown>, forma: "pix" | "cartao", waUrl: string, dentro?: (p: PagamentoDentro) => void, painel?: Record<string, unknown>): Promise<"saiu" | "dentro"> {
  const base = servidorPagamento();
  if (!base) throw new Error("Pagamento online indisponível. Envie o pedido pelo WhatsApp.");
  const chave = `dg-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
  // tentando de novo depois de voltar sem pagar: manda o pedido aberto deste aparelho para o servidor encerrar antes
  // (devolve a reserva; senão a última unidade fica presa no próprio pedido). Só o pedido real, com reserva.
  const { anterior } = pagamentoAberto();
  const substitui = pedidosASubstituir(); // pedido em dinheiro sem resposta, da mesma compra (26/12)
  let r: Response;
  try {
    r = await fetch(base + rota(), { method: "POST", headers: { "Content-Type": "application/json", "Idempotency-Key": chave }, body: JSON.stringify({ ...corpo, online: true, ...(anterior ? { anterior } : {}), ...(substitui.length ? { substitui } : {}) }) });
  } catch {
    throw new Error("Sem conexão com o pagamento agora. Tente de novo ou envie o pedido pelo WhatsApp.");
  }
  const j: any = await r.json().catch(() => ({}));
  // o servidor já encerrou o pedido anterior (devolveu a reserva) antes de recusar o novo: a loja para de somá-la
  if (anterior && r.status >= 400 && r.status < 500) esquecerPagamento();
  // o pedido anterior deste aparelho já estava pago (26/12): o servidor não cria outro; a loja mostra a confirmação
  if (r.ok && j.jaPago && anterior && dentro) {
    pedidosSubstituidos();
    dentro(pagamentoJaFeito(j, waUrl));
    return "dentro";
  }
  if (!r.ok || (!j.checkoutUrl && !(j.mp && dentro))) throw new Error(j.erro || "Não foi possível abrir o pagamento. Envie o pedido pelo WhatsApp que a loja resolve.");
  // cartão do Mercado Pago: o pedido em dinheiro sem resposta só sai quando o cartão for aprovado (o servidor cuida disso)
  if (j.mp?.forma !== "cartao") pedidosSubstituidos();
  const c = (() => { try { return new URL(j.acompanharUrl).searchParams.get("c") ?? ""; } catch { return ""; } })();
  // itens: o pedido online reserva o estoque por 60 min; guardados para a loja não mostrar "Acabou" ao próprio cliente
  // que volta sem pagar (25/12). A página de teste não reserva, então não guarda.
  const itens = rota() === "/api/pedido" && Array.isArray(corpo.items) ? (corpo.items as PagamentoGuardado["itens"]) : undefined;
  // mp: guardado para a loja retomar o pagamento (QR do Pix ou campos do cartão) se a página recarregar (26/12)
  const g: PagamentoGuardado = { id: j.id, c, forma, totalCents: j.totalCents ?? 0, waUrl, em: Date.now(), itens, ...(j.mp ? { mp: semCpf(j.mp), painel: painel && semCpf(painel) } : {}) };
  try { localStorage.setItem(CHAVE, JSON.stringify(g)); } catch { /* sem armazenamento: só não mostra o status depois */ }
  if (j.mp && dentro) { dentro({ id: j.id, c, totalCents: j.totalCents ?? 0, waUrl, mp: j.mp, painel }); return "dentro"; }
  // Mesma aba (regra da loja: nada abre em aba nova).
  location.href = j.checkoutUrl;
  return "saiu";
}

/** O CPF nunca fica gravado no aparelho: se a página recarregar, o cliente digita de novo nos campos do Mercado Pago. */
function semCpf<T extends object>(o: T): T {
  const { cpf: _fora, ...resto } = o as T & { cpf?: unknown };
  return resto as T;
}
const UM_DIA = 24 * 60 * 60_000;
/** Tem nome, telefone e endereço: com mais de 1 dia, é apagado (a loja olha isto toda vez que abre). */
export function pagamentoGuardado(): PagamentoGuardado | null {
  try {
    const v = JSON.parse(localStorage.getItem(CHAVE) ?? "null");
    if (v?.id && Date.now() - v.em < UM_DIA) return v;
    if (v) esquecerPagamento();
  } catch { /* sem armazenamento */ }
  return null;
}
/** Pagamento que este aparelho deixou aberto no site: vai junto na próxima compra, por qualquer caminho, para o servidor encerrar. */
export function pagamentoAberto(): { anterior?: { id: string; c: string } } {
  const g = pagamentoGuardado();
  return rota() === "/api/pedido" && g?.itens && g.c && Date.now() - g.em < RESERVA_MS ? { anterior: { id: g.id, c: g.c } } : {};
}
/** O servidor disse que o pagamento aberto já tinha sido feito: a loja mostra a confirmação, sem criar outro pedido. */
export function pagamentoJaFeito(j: { id?: string; totalCents?: number }, waUrl: string): PagamentoDentro {
  const g = pagamentoGuardado();
  return { id: j.id ?? g?.id ?? "", c: g?.c ?? "", totalCents: j.totalCents ?? g?.totalCents ?? 0, waUrl, mp: g?.mp ?? { forma: "pix", qr: "", qrImagem: null, expiraEm: 0 }, jaPago: true };
}
/** Quanto o próprio cliente tem reservado num pagamento aberto, por produto e sabor ("id|sabor"). Vazio depois de 60 min,
 *  depois de pago (o pagamento é esquecido) ou de cancelado/expirado. */
export function reservaPropria(agora = Date.now()): Map<string, number> {
  const m = new Map<string, number>();
  const g = pagamentoGuardado();
  if (!g?.itens || !(agora - g.em < RESERVA_MS)) return m;
  for (const i of g.itens) if (i && typeof i.qty === "number" && i.qty > 0) m.set(`${i.productId}|${i.flavor ?? ""}`, (m.get(`${i.productId}|${i.flavor ?? ""}`) ?? 0) + i.qty);
  return m;
}

export function esquecerPagamento() { try { localStorage.removeItem(CHAVE); } catch { /* */ } }

/** Volta do Asaas/InfinitePay: #pagamento-<ok|cancelado|expirado>-<id> (ou ?order_nsu= da InfinitePay). */
export function retornoPagamento(): { estado: "ok" | "cancelado" | "expirado"; id: string } | null {
  const m = location.hash.match(/^#pagamento-(ok|cancelado|expirado)-([\w-]+)/);
  if (m) return { estado: m[1] as "ok", id: m[2] };
  const q = new URLSearchParams(location.search);
  if (q.get("order_nsu") && q.get("pagamento") === "ok") return { estado: "ok", id: q.get("order_nsu")! };
  return null;
}

export async function situacaoPedido(id: string, c: string): Promise<{ situacao: string; pagamento: string | null } | null> {
  const base = servidorPagamento();
  if (!base || !c) return null;
  try {
    const r = await fetch(`${base}/api/pedido/${encodeURIComponent(id)}?c=${encodeURIComponent(c)}`, { cache: "no-store" });
    return r.ok ? await r.json() : null;
  } catch {
    return null;
  }
}
