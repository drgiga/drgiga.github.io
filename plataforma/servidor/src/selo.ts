// Cupom reservado no arquivo público do site (Fernando 22/12: "não pode aparecer pra todo mundo").
// O dados.json é público. O cupom com página de parceiro vai para lá cifrado com o próprio código: { selo, dados }.
// Só quem abre o link (ou digita o código) consegue ler o desconto, os produtos e o nome do parceiro.
// No banco e no painel ele continua normal. A loja abre em plataforma/loja/src/shim/selo.ts (mesma conta).
import type { Raw } from "./tipos";

const SAL = "cupom-reservado-v1", VOLTAS = 10_000;
const hex = (b: Uint8Array) => [...b].map((x) => x.toString(16).padStart(2, "0")).join("");
const b64 = (b: Uint8Array) => btoa(String.fromCharCode(...b));

async function chave(codigo: string) {
  const enc = new TextEncoder();
  const k = await crypto.subtle.importKey("raw", enc.encode(codigo.toUpperCase()), "PBKDF2", false, ["deriveBits"]);
  const bits = new Uint8Array(await crypto.subtle.deriveBits({ name: "PBKDF2", hash: "SHA-256", salt: enc.encode(SAL), iterations: VOLTAS }, k, 384));
  return { selo: hex(bits.slice(0, 16)), aes: await crypto.subtle.importKey("raw", bits.slice(16, 48), "AES-GCM", false, ["encrypt"]) };
}

const reservado = (c: Raw) => (!!c?.pagina || !!c?.pessoal) && !!c?.codigo; // de parceiro ou de um cliente só (30/12)
export const selado = (c: Raw) => typeof c?.selo === "string" && !c?.codigo;

/** Lista como vai para o site: os reservados ficam cifrados. O mesmo cupom dá sempre o mesmo texto (senão toda publicação pareceria uma mudança). */
export async function selarCupons(lista: Raw[]) {
  return Promise.all(lista.map(async (c) => {
    if (!reservado(c)) return c;
    const txt = new TextEncoder().encode(JSON.stringify(c)), k = await chave(String(c.codigo));
    // o iv sai do conteúdo: muda quando o cupom muda e nunca se repete com texto diferente
    const iv = new Uint8Array(await crypto.subtle.digest("SHA-256", new Uint8Array([...new TextEncoder().encode(k.selo), ...txt]))).slice(0, 12);
    const cif = new Uint8Array(await crypto.subtle.encrypt({ name: "AES-GCM", iv }, k.aes, txt));
    return { selo: k.selo, dados: b64(new Uint8Array([...iv, ...cif])) };
  }));
}

/** Ao copiar o site para o banco: troca cada cupom cifrado pelo que o banco já tem com o mesmo selo. */
export async function abrirComBanco(lista: Raw[], doBanco: Raw[]) {
  if (!Array.isArray(lista) || !lista.some(selado)) return lista;
  const mapa = new Map<string, Raw>();
  for (const c of doBanco ?? []) if (reservado(c)) mapa.set((await chave(String(c.codigo))).selo, c);
  // sem par no banco não dá para ler: fica fora do painel
  return lista.map((c) => (selado(c) ? mapa.get(c.selo) : c)).filter((c): c is Raw => !!c);
}
