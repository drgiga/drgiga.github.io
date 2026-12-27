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

async function mandar(base: string, p: Pendente) {
  if (enviando.has(p.id)) return;
  enviando.add(p.id);
  try {
    // text/plain = pedido "simples" (sem pré-consulta CORS); keepalive = termina mesmo com a página indo para o WhatsApp
    const r = await fetch(base + "/api/pedido/site", { method: "POST", body: JSON.stringify({ ...p.dados, atraso: Math.round((Date.now() - p.em) / 1000) }), keepalive: true, mode: "cors", headers: { "Content-Type": "text/plain" } });
    // 4xx = o painel recusou de vez (repetir não adianta). Fora do ar, lotado ou em manutenção: tenta de novo.
    if (r.ok) r.clone().json().then((j) => guardarLinkAvaliar(j?.c), () => {}); // para convidar a avaliar quando o pedido chegar
    if (r.ok || (r.status >= 400 && r.status < 500 && r.status !== 408 && r.status !== 429)) gravar(ler().filter((x) => x.id !== p.id));
  } catch {
    /* sem internet: fica guardado */
  } finally {
    enviando.delete(p.id);
  }
}

async function enviarPendentes() {
  clearTimeout(relogio);
  const base = document.querySelector('meta[name="painel-servidor"]')?.getAttribute("content")?.trim().replace(/\/+$/, "");
  if (!base || typeof fetch !== "function") return;
  const lista = ler();
  gravar(lista); // tira o que venceu
  if (!lista.length) return;
  await Promise.all(lista.map((p) => mandar(base, p)));
  if (ler().length) relogio = setTimeout(() => void enviarPendentes(), ESPERAS[Math.min(falhas++, ESPERAS.length - 1)]);
  else falhas = 0;
}

export function enviarPedidoAoPainel(dados: Record<string, unknown>): void {
  try {
    if (!document.querySelector('meta[name="painel-servidor"]')?.getAttribute("content")?.trim()) return;
    const id = `${String(dados.ref)}:${String(dados.phone).replace(/\D/g, "")}`;
    gravar([...ler().filter((p) => p.id !== id), { id, em: Date.now(), dados }].slice(-MAXIMO));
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
