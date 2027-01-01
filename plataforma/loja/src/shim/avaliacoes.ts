// Avaliações de clientes (27/12): vêm direto do servidor, já aprovadas no painel. Sem servidor, sem resposta ou
// desligadas no painel, a loja abre igual e só não mostra avaliação.
// O link do pedido (?c=...) fica guardado só neste aparelho, para o convite da página inicial.
export type Avaliacao = { id: number; p: number; sabor: string; nota: number; texto: string; nome: string; em: string; resposta: string; fotos: number[] };
export type ResumoAvaliacoes = { produto: boolean; cartoes: boolean; inicio: boolean; titulo: string; notas: Record<string, [number, number]>; destaques: Avaliacao[] };
export type ItemAvaliar = { produtoId: number; nome: string; sabor: string; feita: boolean };
export type PedidoAvaliar = { numero: number; nome: string; assina: string; chegou: boolean; hora: boolean; foto: boolean; dias: number; itens: ItemAvaliar[]; cupom: string };

const VAZIO: ResumoAvaliacoes = { produto: false, cartoes: false, inicio: false, titulo: "", notas: {}, destaques: [] };
const LINKS = "drgiga-avaliar", TOKEN = /^[\w-]{20,40}$/;

const servidor = () => document.querySelector('meta[name="painel-servidor"]')?.getAttribute("content")?.trim().replace(/\/+$/, "") ?? "";
async function pedir(rota: string, prazo: number, corpo?: unknown) {
  const base = servidor();
  if (!base) throw new Error("As avaliações não estão disponíveis agora.");
  const ctl = new AbortController(), t = setTimeout(() => ctl.abort(), prazo);
  try {
    // text/plain: pedido simples, sem pré-consulta
    const r = await fetch(base + rota, { mode: "cors", credentials: "omit", signal: ctl.signal, ...(corpo ? { method: "POST", headers: { "Content-Type": "text/plain" }, body: JSON.stringify(corpo) } : {}) });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) throw Object.assign(new Error(j.erro || "Não deu certo agora. Tente de novo."), { status: r.status });
    return j;
  } catch (e) {
    if ((e as { status?: number }).status) throw e;
    throw new Error("Sem conexão agora. Confira a internet e tente de novo.");
  } finally {
    clearTimeout(t);
  }
}

let resumo: Promise<ResumoAvaliacoes> | null = null;
/** Notas por produto e as da página inicial. Prazo curto: não segura a abertura da loja. */
export function resumoAvaliacoes(): Promise<ResumoAvaliacoes> {
  resumo ??= pedir("/api/avaliacoes", 1500)
    .then((j) => (j && typeof j.notas === "object" && j.notas && Array.isArray(j.destaques) ? (j as ResumoAvaliacoes) : VAZIO))
    .catch(() => VAZIO);
  return resumo;
}
export const avaliacoesDoProduto = async (id: number): Promise<{ notas: number[]; itens: Avaliacao[] }> => {
  const j = await pedir(`/api/avaliacoes/${id}`, 8000);
  return { notas: Array.isArray(j.notas) ? j.notas : [0, 0, 0, 0, 0], itens: Array.isArray(j.itens) ? j.itens : [] };
};
export const fotoDaAvaliacao = (id: number) => `${servidor()}/api/avaliacoes/foto/${id}`;
export const pedidoParaAvaliar = (c: string): Promise<PedidoAvaliar> => pedir(`/api/avaliar/${encodeURIComponent(c)}`, 12_000);
export const enviarAvaliacao = (c: string, a: { produtoId: number; nota: number; comentario: string; fotos: string[] }): Promise<{ ok: true; cupom: string }> =>
  pedir(`/api/avaliar/${encodeURIComponent(c)}`, 45_000, a);

// ---------- link do pedido neste aparelho ----------
type Link = { c: string; em: number };
function links(): Link[] {
  try {
    const v: unknown = JSON.parse(localStorage.getItem(LINKS) ?? "[]");
    return Array.isArray(v) ? v.filter((x) => x && TOKEN.test(x.c) && Date.now() - x.em < 90 * 864e5) : [];
  } catch {
    return [];
  }
}
export function guardarLinkAvaliar(c: unknown) {
  if (typeof c !== "string" || !TOKEN.test(c)) return;
  try {
    const antes = links();
    if (!antes.some((x) => x.c === c)) localStorage.setItem(LINKS, JSON.stringify([{ c, em: Date.now() }, ...antes].slice(0, 3)));
  } catch {
    /* sem armazenamento: o convite não aparece, o link continua valendo */
  }
}
export const esquecerLinkAvaliar = (c: string) => {
  try { localStorage.setItem(LINKS, JSON.stringify(links().filter((x) => x.c !== c))); } catch { /* sem armazenamento */ }
};
/** Pedido deste aparelho que já chegou, já passou a espera e ainda tem produto sem avaliação. */
export async function convitePendente(): Promise<{ c: string; itens: ItemAvaliar[] } | null> {
  for (const { c } of links()) {
    try {
      const p = await pedidoParaAvaliar(c), itens = p.itens.filter((i) => !i.feita);
      if (!itens.length) esquecerLinkAvaliar(c);
      else if (p.hora) return { c, itens };
    } catch (e) {
      if ((e as { status?: number }).status === 404) esquecerLinkAvaliar(c);
    }
  }
  return null;
}
