// Avise-me quando chegar (27/12): o pedido do cliente vai para o painel da loja, que avisa quando o produto volta.
// Quem manda é o painel (vem junto do estoque ao vivo): ligado ou não, e se o e-mail automático já funciona.
// Sem resposta do painel, vale o de antes: o aviso fica só neste aparelho e aparece quando o cliente abre a loja.
import { marcarWatch, removeWatch, getWatches } from "./novidades";

export type ConfigAvise = { ativo: boolean; email: boolean; lista: boolean };
let cfg: ConfigAvise | null = null;
/** Chamado pelo local-api quando chega a resposta do painel. */
export function definirAvise(x: unknown) {
  const v = x as Partial<ConfigAvise> | null | undefined;
  cfg = v && typeof v.ativo === "boolean" ? { ativo: v.ativo, email: v.email === true, lista: v.lista === true } : null;
}
export const configAvise = () => cfg;

const CONTATO = "drgiga-avise-contato";
const lerJson = (k: string) => { try { return JSON.parse(localStorage.getItem(k) || "null") ?? {}; } catch { return {}; } };
/** O que ele já escreveu aqui, no último aviso ou na última compra: não digita duas vezes. */
export function contatoSalvo(): { email: string; telefone: string } {
  const a = lerJson(CONTATO), c = lerJson("drgiga-cliente"), s = (...v: unknown[]) => (v.find((x) => typeof x === "string" && x) as string) ?? "";
  return { email: s(a.email, c.email), telefone: s(a.telefone, c.phone) };
}

async function chamar(rota: string, corpo: Record<string, unknown>): Promise<any> {
  const base = document.querySelector('meta[name="painel-servidor"]')?.getAttribute("content")?.trim();
  if (!base) throw new Error("O aviso não está disponível agora.");
  let r: Response;
  // text/plain: pedido simples, sem pré-consulta
  try { r = await fetch(base.replace(/\/+$/, "") + "/api/avise" + rota, { method: "POST", mode: "cors", credentials: "omit", headers: { "Content-Type": "text/plain" }, body: JSON.stringify(corpo) }); }
  catch { throw new Error("Não deu para enviar. Confira a internet e tente de novo."); }
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw Object.assign(new Error(j.erro || "Não deu certo agora. Tente de novo."), { campo: j.campo as string | undefined });
  return j;
}
export async function pedirAviso(id: number, sabor: string, email: string, telefone: string) {
  const { token } = await chamar("", { produto: id, sabor, email, telefone });
  try { localStorage.setItem(CONTATO, JSON.stringify({ email, telefone })); } catch { /* sem armazenamento */ }
  marcarWatch({ id, flavor: sabor, at: Date.now(), token, para: email || telefone });
}
/** O botão mostra "Aviso ligado"? Com o painel respondendo, só vale pedido que está lá; o aviso antigo, só deste aparelho, não avisa ninguém. */
export const avisoLigado = (id: number, sabor: string) => getWatches().some((w) => w.id === id && w.flavor === sabor && (!cfg || !!w.token));
/** Produto que voltou e acabou de novo: o aviso já saiu, então o pedido guardado aqui não vale mais e o botão volta a "Avise-me". */
export async function conferirAvisos(id: number, sabores: string[]) {
  const l = getWatches().filter((w) => w.id === id && w.token && sabores.includes(w.flavor));
  if (!l.length || !cfg) return;
  try {
    const { esperando } = await chamar("/esperando", { tokens: l.map((w) => w.token) });
    if (Array.isArray(esperando)) for (const w of l) if (!esperando.includes(w.token) && getWatches().some((x) => x.token === w.token)) removeWatch(id, w.flavor);
  } catch { /* sem resposta: fica como está e confere na próxima */ }
}
export async function cancelarAviso(id: number, sabor: string) {
  const w = getWatches().find((x) => x.id === id && x.flavor === sabor);
  if (w?.token) await chamar("/cancelar", { token: w.token });
  removeWatch(id, sabor);
}
