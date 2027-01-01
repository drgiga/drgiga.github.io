// Cópia do pedido para o painel da loja (22/12). O WhatsApp continua sendo o caminho do pedido: isto só registra
// no painel, por trás, sem esperar resposta e sem nunca atrapalhar a abertura do WhatsApp.
// O endereço do servidor vem do index.html (<meta name="painel-servidor">); sem ele, nada é enviado.
//
// Se o envio falhar (24/12), a cópia fica guardada neste aparelho e vai de novo sozinha: em alguns segundos, quando a
// internet volta ou quando a loja é reaberta. Tem dado pessoal, então sai do aparelho assim que o painel confirma ou
// depois de 24 horas. O servidor reconhece a repetição (mesmo número e telefone) e não cria outro pedido.
import { guardarLinkAvaliar } from "./avaliacoes";

const CHAVE = "drgiga:pedidos-a-enviar";
const PRAZO = 24 * 3600_000;
const MAXIMO = 5;
const ESPERAS = [5_000, 20_000, 60_000, 300_000];

type Pendente = { id: string; em: number; dados: Record<string, unknown> };
let memoria: Pendente[] = []; // navegador sem armazenamento (aba privada): vale enquanto a página estiver aberta
const enviando = new Set<string>();
let falhas = 0;
let relogio: ReturnType<typeof setTimeout> | undefined;

function ler(): Pendente[] {
  let lista = memoria;
  try {
    const v: unknown = JSON.parse(localStorage.getItem(CHAVE) ?? "null");
    if (Array.isArray(v)) lista = v as Pendente[];
  } catch {
    /* sem armazenamento */
  }
  return lista.filter((p) => p?.id && p.dados && Date.now() - p.em < PRAZO && p.em <= Date.now() + 60_000);
}
function gravar(lista: Pendente[]) {
  memoria = lista;
  try {
    if (lista.length) localStorage.setItem(CHAVE, JSON.stringify(lista));
    else localStorage.removeItem(CHAVE);
  } catch {
    /* sem armazenamento */
  }
}

// Pedidos em dinheiro que a tela não conseguiu confirmar (podem ter chegado ou não). Se o cliente refaz a compra de outro jeito
// em até 30 minutos, o pedido novo diz ao painel quais ele substitui: o antigo é cancelado, ou nem entra se chegar depois.
const SEM_RESPOSTA = "drgiga:sem-resposta";
type SemResposta = { ref: string; phone: string; em: number };
let semRespostaMemoria: SemResposta[] = [];
function lerSemResposta(): SemResposta[] {
  let l = semRespostaMemoria;
  try { const v: unknown = JSON.parse(localStorage.getItem(SEM_RESPOSTA) ?? "null"); if (Array.isArray(v)) l = v as SemResposta[]; } catch { /* sem armazenamento */ }
  return l.filter((x) => x?.ref && x.phone && Date.now() - x.em < 30 * 60_000 && x.em <= Date.now() + 60_000).slice(-3);
}
function gravarSemResposta(l: SemResposta[]) {
  semRespostaMemoria = l;
  try { if (l.length) localStorage.setItem(SEM_RESPOSTA, JSON.stringify(l)); else localStorage.removeItem(SEM_RESPOSTA); } catch { /* sem armazenamento */ }
}
const idDe = (ref: unknown, phone: unknown) => `${String(ref)}:${String(phone).replace(/\D/g, "")}`;
/** Vai junto no pedido novo. */
export const pedidosASubstituir = () => lerSemResposta().map(({ ref, phone }) => ({ ref, phone }));
/** O pedido novo está garantido: os antigos saem da fila deste aparelho. */
export function pedidosSubstituidos(): void {
  const ids = new Set(lerSemResposta().map((x) => idDe(x.ref, x.phone)));
  if (ids.size) gravar(ler().filter((x) => !ids.has(x.id)));
  gravarSemResposta([]);
}

/** O que o painel respondeu, quando confirmou que recebeu; senão, null. */
export type RespostaPainel = { id?: string; jaPago?: boolean; totalCents?: number };
async function mandar(base: string, p: Pendente): Promise<RespostaPainel | null> {
  if (enviando.has(p.id)) return null;
  enviando.add(p.id);
  try {
    // text/plain = pedido "simples" (sem pré-consulta CORS); keepalive = termina mesmo com a página indo para o WhatsApp
    const r = await fetch(base + "/api/pedido/site", { method: "POST", body: JSON.stringify({ ...p.dados, atraso: Math.round((Date.now() - p.em) / 1000) }), keepalive: true, mode: "cors", headers: { "Content-Type": "text/plain" } });
    // 4xx = o painel recusou de vez (repetir não adianta). Fora do ar, lotado ou em manutenção: tenta de novo.
    if (r.ok || (r.status >= 400 && r.status < 500 && r.status !== 408 && r.status !== 429)) {
      // a tela já tinha desistido de esperar: fica na fila só para o painel saber que o cliente viu um erro
      gravar(ler().filter((x) => x.id !== p.id || (r.ok && x.dados.unconfirmed === true && p.dados.unconfirmed !== true)));
    }
    if (!r.ok) return null;
    const j = (await r.json().catch(() => null)) ?? {};
    guardarLinkAvaliar(j.c); // para convidar a avaliar quando o pedido chegar
    return j;
  } catch {
    return null; // sem internet: fica guardado
  } finally {
    enviando.delete(p.id);
  }
}

const servidor = () => document.querySelector('meta[name="painel-servidor"]')?.getAttribute("content")?.trim().replace(/\/+$/, "") || null;

async function enviarPendentes() {
  clearTimeout(relogio);
  const base = servidor();
  if (!base || typeof fetch !== "function") return;
  const lista = ler();
  gravar(lista); // tira o que venceu
  if (!lista.length) return;
  await Promise.all(lista.map((p) => mandar(base, p)));
  if (ler().length) relogio = setTimeout(() => void enviarPendentes(), ESPERAS[Math.min(falhas++, ESPERAS.length - 1)]);
  else falhas = 0;
}

function guardar(dados: Record<string, unknown>): Pendente {
  const substitui = pedidosASubstituir();
  const p = { id: idDe(dados.ref, dados.phone), em: Date.now(), dados: substitui.length ? { ...dados, substitui } : dados };
  const fora = new Set([p.id, ...substitui.map((x) => idDe(x.ref, x.phone))]); // o novo leva o recado: os antigos não vão mais sozinhos
  gravar([...ler().filter((x) => !fora.has(x.id)), p].slice(-MAXIMO));
  return p;
}

/** A loja está ligada a um painel (sem ele, o pedido só existe pelo WhatsApp). */
export const temPainel = (): boolean => !!servidor() && typeof fetch === "function";

/**
 * Pedido que NÃO passa pelo WhatsApp (dinheiro, 26/12): espera o painel confirmar que recebeu, por até 12 segundos.
 * null = não deu para confirmar. O pedido continua guardado para ir de novo, e a tela oferece o WhatsApp; o pedido que o
 * cliente fizer em seguida tem outro número e substitui este (ver pedidosASubstituir).
 */
export async function registrarPedidoNoPainel(dados: Record<string, unknown>): Promise<RespostaPainel | null> {
  try {
    const base = servidor();
    if (!base) return null;
    const p = guardar(dados);
    const ok = await Promise.race([mandar(base, p), new Promise<null>((r) => setTimeout(() => r(null), 12_000))]);
    if (ok) pedidosSubstituidos();
    else {
      gravarSemResposta([...lerSemResposta(), { ref: String(dados.ref), phone: String(dados.phone), em: Date.now() }]);
      // se ele chegar depois, a loja precisa saber que o cliente viu um erro na tela
      gravar(ler().map((x) => (x.id === p.id ? { ...x, dados: { ...x.dados, unconfirmed: true } } : x)));
      falhas = 0;
      clearTimeout(relogio);
      relogio = setTimeout(() => void enviarPendentes(), ESPERAS[0]);
    }
    return ok;
  } catch {
    return null;
  }
}

export function enviarPedidoAoPainel(dados: Record<string, unknown>): void {
  try {
    if (!temPainel()) return;
    guardar(dados);
    gravarSemResposta([]); // o recado foi junto
    falhas = 0;
    void enviarPendentes();
  } catch {
    /* nunca quebra o checkout */
  }
}

/** Ao abrir a loja, ao voltar para ela e quando a internet volta: manda o que ficou para trás. */
export function startPedidosPendentes(): void {
  const tentar = () => {
    try {
      void enviarPendentes().catch(() => {});
    } catch {
      /* nunca atrapalha a loja */
    }
  };
  tentar();
  addEventListener("online", tentar);
  addEventListener("pageshow", (e) => { if (e.persisted) tentar(); });
  document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible") tentar(); });
}
