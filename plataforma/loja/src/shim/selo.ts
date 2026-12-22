// Cupom reservado (Fernando 22/12): no dados.json público ele vem cifrado com o próprio código, { selo, dados }.
// Quem abriu o link do parceiro ou digitou o código consegue abrir; para os outros é só um texto sem sentido.
// Mesma conta de plataforma/servidor/src/selo.ts, que é quem cifra ao publicar.
type Raw = Record<string, any>;
const SAL = "cupom-reservado-v1";
const VOLTAS = 10_000;

export async function abrirCupomReservado(cupons: Raw[] | undefined, codigo: string): Promise<void> {
  const code = codigo.trim().toUpperCase().replace(/\s+/g, "");
  if (!code || !Array.isArray(cupons) || !cupons.some((c) => c?.selo && !c.codigo)) return;
  try {
    const enc = new TextEncoder();
    const k = await crypto.subtle.importKey("raw", enc.encode(code), "PBKDF2", false, ["deriveBits"]);
    const bits = new Uint8Array(await crypto.subtle.deriveBits({ name: "PBKDF2", hash: "SHA-256", salt: enc.encode(SAL), iterations: VOLTAS }, k, 384));
    const selo = [...bits.slice(0, 16)].map((x) => x.toString(16).padStart(2, "0")).join("");
    const i = cupons.findIndex((c) => c?.selo === selo && !c.codigo);
    if (i < 0) return;
    const aes = await crypto.subtle.importKey("raw", bits.slice(16, 48), "AES-GCM", false, ["decrypt"]);
    const cru = Uint8Array.from(atob(cupons[i].dados), (x) => x.charCodeAt(0));
    const txt = await crypto.subtle.decrypt({ name: "AES-GCM", iv: cru.slice(0, 12) }, aes, cru.slice(12));
    cupons[i] = JSON.parse(new TextDecoder().decode(txt));
  } catch {
    // navegador sem suporte ou dado estragado: o cupom fica como "não existe"
  }
}

// Código que este aparelho já tem: o do link aberto agora, o da indicação guardada ou o cupom do pedido.
export function codigosDoAparelho(): string[] {
  const out: string[] = [];
  try {
    const q = new URLSearchParams(window.location.search);
    out.push(q.get("nutri") ?? q.get("cliente") ?? "");
  } catch {
    // sem endereço (teste)
  }
  try {
    out.push(String(JSON.parse(window.localStorage.getItem("drgiga-indicacao") ?? "null")?.code ?? ""));
    out.push(window.localStorage.getItem("drgiga-cupom") ?? "");
  } catch {
    // sem armazenamento
  }
  return [...new Set(out.map((c) => c.trim().toUpperCase()).filter(Boolean))];
}
