// Clube de pontos na loja (23/12): regras, conta de quem tem o link pessoal e as contas do checkout.
// As regras vêm do painel junto do estoque ao vivo; sem resposta ou com o clube desligado, nada aparece na loja.
// O link pessoal (?clube=...) fica só neste aparelho. CPF nunca é guardado aqui.
// O gancho do React fica em clube-react.ts: este arquivo é lido também pelos testes do servidor (sem React instalado).

export type RegrasClube = {
  ativo: true; nome: string; meta: number; valor: number; validade: number; maxPct: number; carencia: number;
  extras: { entrada: number; aniversario: number; indicacao: number; indicacaoMin: number; indicacaoMes: number } | null;
  dobro: { skus: string[]; dias: number[] };
  banner?: { ativo: boolean; titulo: string; numeros?: boolean }; carrinho?: boolean; politica?: string;
};
export type ContaClube = {
  nome: string; final: string; estado: string; codigo: string; aniversario: boolean; saldo: number; credito: number; aCaminho: number; falta: number;
  vence: string | null; comemora: { centavos: number; ate: number } | null;
  extrato: { tipo: string; pontos: number; nota: string | null; dia: string; libera: string | null }[];
};
export type Estado = { regras: RegrasClube | null; conta: ContaClube | null; aberto: boolean; erro: string; pediu: boolean; soRegras: boolean };

const TOKEN_KEY = "drgiga-clube", AMIGO_KEY = "drgiga-amigo", PEDIU_KEY = "drgiga-clube-pediu", PREVIA_KEY = "drgiga-clube-previa";
let estado: Estado = { regras: null, conta: null, aberto: false, erro: "", pediu: false, soRegras: false };
const ouvintes = new Set<() => void>();
function mudar(p: Partial<Estado>) { estado = { ...estado, ...p }; ouvintes.forEach((f) => f()); }
export const ouvirClube = (f: () => void) => { ouvintes.add(f); return () => { ouvintes.delete(f); }; };
export const estadoClube = (): Estado => estado;
const ler = (k: string) => { try { return localStorage.getItem(k) ?? ""; } catch { return ""; } };
const gravar = (k: string, v: string | null) => { try { v === null ? localStorage.removeItem(k) : localStorage.setItem(k, v); } catch { /* sem armazenamento */ } };

/** `soRegras`: aberto do checkout, só para ler; o cadastro ali é a própria caixinha do pedido. */
export const abrirClube = (aberto = true, soRegras = false) => mudar({ aberto, soRegras, ...(aberto ? {} : { erro: "" }) });
export const tokenClube = () => ler(TOKEN_KEY);
export const jaPediuClube = () => ler(PEDIU_KEY) === "1";
export const marcarPediuClube = () => { gravar(PEDIU_KEY, "1"); mudar({ pediu: true }); };
/** Link de teste do dono (?clube-teste=...): mostra o clube como um cliente novo veria, antes de abrir ao público. */
export const previaClube = () => ler(PREVIA_KEY) || undefined;
export function amigoClube(): string {
  try { const a = JSON.parse(ler(AMIGO_KEY) || "null"); return a && Date.now() - a.em < 30 * 864e5 ? String(a.codigo) : ""; } catch { return ""; }
}

async function chamar(rota: string, corpo: Record<string, unknown> = {}): Promise<any> {
  const base = document.querySelector('meta[name="painel-servidor"]')?.getAttribute("content")?.trim();
  if (!base) throw new Error("O clube não está disponível agora.");
  // text/plain: pedido simples, sem pré-consulta
  const r = await fetch(base.replace(/\/+$/, "") + "/api/clube/" + rota, { method: "POST", mode: "cors", credentials: "omit", headers: { "Content-Type": "text/plain" }, body: JSON.stringify({ token: tokenClube(), previa: previaClube(), ...corpo }) });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw Object.assign(new Error(j.erro || "Não deu certo agora. Tente de novo."), { campo: j.campo as string | undefined });
  return j;
}
/** Chamado pelo local-api quando chega a resposta do painel. */
export function definirRegrasClube(r: unknown) {
  const x = r as RegrasClube | null | undefined;
  if (x && x.ativo === true && x.meta > 0 && x.valor > 0) mudar({ regras: x });
}
export async function carregarConta(avisar = false) {
  if (!tokenClube()) return;
  try { const { regras, ...conta } = await chamar("conta"); mudar({ conta, erro: "" }); definirRegrasClube(regras); }
  catch (e: any) { mudar({ conta: null, ...(avisar ? { erro: String(e?.message ?? "") } : {}) }); }
}
export const vistoClube = (ate: number) => chamar("visto", { ate }).catch(() => {}).then(() => { if (estado.conta) mudar({ conta: { ...estado.conta, comemora: null } }); });
export const guardarAniversario = async (dia: number, mes: number) => { await chamar("aniversario", { dia, mes }); await carregarConta(); };
/** A loja sempre recebe a mesma resposta: o painel não conta se o celular ou o CPF já é de alguém. */
export const cadastrarNoClube = async (d: { nome: string; telefone: string; cpf: string; nascimento: string; email: string; regras: boolean; promo: boolean }) => { await chamar("cadastro", d); marcarPediuClube(); };
export const sairDoClube = async () => { await chamar("sair"); esquecerClube(); };
export function esquecerClube() { gravar(TOKEN_KEY, null); gravar(PEDIU_KEY, null); mudar({ conta: null, aberto: false, pediu: false }); }

/** Lê o link pessoal e o de amigo na chegada e tira os dois do endereço (para não irem junto se a página for compartilhada). */
export function startClube() {
  try {
    const u = new URL(location.href), t = u.searchParams.get("clube") ?? "", a = (u.searchParams.get("amigo") ?? "").toUpperCase();
    const teste = u.searchParams.get("clube-teste") ?? "";
    if (/^[\w-]{20,40}$/.test(teste)) { gravar(PREVIA_KEY, teste); gravar(TOKEN_KEY, null); gravar(PEDIU_KEY, null); } // sempre começa como cliente novo
    const novo = /^[\w-]{40,50}$/.test(t);
    if (novo) gravar(TOKEN_KEY, t);
    if (/^[A-Z0-9]{7}$/.test(a) && !tokenClube()) gravar(AMIGO_KEY, JSON.stringify({ codigo: a, em: Date.now() }));
    if (["clube", "amigo", "clube-teste"].some((k) => u.searchParams.has(k))) {
      u.searchParams.delete("clube"); u.searchParams.delete("amigo"); u.searchParams.delete("clube-teste");
      history.replaceState(history.state, "", u.pathname + u.search + u.hash);
    }
    mudar({ pediu: jaPediuClube() });
    if (previaClube()) void chamar("regras").then((r) => { if (r.ativo) definirRegrasClube(r); else gravar(PREVIA_KEY, null); }).catch(() => {});
    void carregarConta(novo).then(() => { if (novo) abrirClube(); });
  } catch { /* o clube nunca atrapalha a loja */ }
}

// ---------- contas (iguais às do servidor, src/clube.ts) ----------
export function creditoPara(r: RegrasClube, saldo: number, produtos: number) {
  const n = Math.max(0, Math.min(Math.floor(saldo / r.meta), Math.floor((produtos * r.maxPct) / 100 / r.valor)));
  return { pontos: n * r.meta, centavos: n * r.valor };
}
export function pontosDaCompra(r: RegrasClube, pago: number, itens: { skus: (string | null | undefined)[]; total: number }[]) {
  const base = Math.floor(Math.max(0, pago) / 100);
  if (!base) return 0;
  const dia = new Date(Date.now() - 3 * 3600_000).getUTCDay();
  if (r.dobro.dias.includes(dia)) return base * 2;
  const tudo = itens.reduce((a, i) => a + i.total, 0), parte = itens.reduce((a, i) => a + (i.skus.some((s) => !!s && r.dobro.skus.includes(s)) ? i.total : 0), 0);
  return base + (tudo > 0 ? Math.floor((base * parte) / tudo) : 0);
}
