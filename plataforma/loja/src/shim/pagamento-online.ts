// Pagamento online (22/12): Pix pela InfinitePay e cartão até 3x pelo Asaas, criados pelo servidor da plataforma.
// Só liga quando o index.html tem <meta name="pagamento-servidor" content="https://...">. Sem ela a loja
// continua exatamente como antes (pedido pelo WhatsApp). <meta name="pagamento-rota"> troca a rota
// (a página de teste usa /api/pedido/teste: pedido marcado como teste, sem reservar estoque).
import { pedidosASubstituir, pedidosSubstituidos } from "./painel-pedido";
const CHAVE = "drgiga-pagamento";
const RESERVA_MS = 60 * 60_000; // igual a RESERVA_ONLINE_MIN do servidor

export function servidorPagamento(): string | null {
  try {
    const v = document.querySelector('meta[name="pagamento-servidor"]')?.getAttribute("content")?.trim();
    return v ? v.replace(/\/+$/, "") : null;
  } catch {
    return null;
  }
}
const rota = () => document.querySelector('meta[name="pagamento-rota"]')?.getAttribute("content")?.trim() || "/api/pedido";

export interface PagamentoGuardado { id: string; c: string; forma: "pix" | "cartao"; totalCents: number; waUrl: string; em: number; itens?: { productId: number; flavor: string; qty: number }[] }

export async function iniciarPagamentoOnline(corpo: Record<string, unknown>, forma: "pix" | "cartao", waUrl: string): Promise<void> {
  const base = servidorPagamento();
  if (!base) throw new Error("Pagamento online indisponível. Envie o pedido pelo WhatsApp.");
  const chave = `dg-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
  // tentando de novo depois de voltar sem pagar: manda o pedido aberto deste aparelho para o servidor encerrar antes
  // (devolve a reserva; senão a última unidade fica presa no próprio pedido). Só o pedido real, com reserva.
  const g0 = pagamentoGuardado();
  const anterior = rota() === "/api/pedido" && g0?.itens && g0.c && Date.now() - g0.em < RESERVA_MS ? { id: g0.id, c: g0.c } : undefined;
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
  if (!r.ok || !j.checkoutUrl) throw new Error(j.erro || "Não foi possível abrir o pagamento. Envie o pedido pelo WhatsApp que a loja resolve.");
  pedidosSubstituidos();
  const c = (() => { try { return new URL(j.acompanharUrl).searchParams.get("c") ?? ""; } catch { return ""; } })();
  // itens: o pedido online reserva o estoque por 60 min; guardados para a loja não mostrar "Acabou" ao próprio cliente
  // que volta sem pagar (25/12). A página de teste não reserva, então não guarda.
  const itens = rota() === "/api/pedido" && Array.isArray(corpo.items) ? (corpo.items as PagamentoGuardado["itens"]) : undefined;
  const g: PagamentoGuardado = { id: j.id, c, forma, totalCents: j.totalCents ?? 0, waUrl, em: Date.now(), itens };
  try { localStorage.setItem(CHAVE, JSON.stringify(g)); } catch { /* sem armazenamento: só não mostra o status depois */ }
  // Mesma aba (regra da loja: nada abre em aba nova).
  location.href = j.checkoutUrl;
}

export function pagamentoGuardado(): PagamentoGuardado | null {
  try { const v = JSON.parse(localStorage.getItem(CHAVE) ?? "null"); return v && v.id ? v : null; } catch { return null; }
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
