// Aviso no celular pelo padrão Web Push (iPhone 16.4+ com o painel na Tela de Início, Android e computador), sem biblioteca.
// Conteúdo cifrado para o aparelho (RFC 8291, aes128gcm) e pedido assinado pela loja (VAPID, RFC 8292): Apple e Google só entregam.
import type { Env } from "./tipos";
import { cifrar, decifrar } from "./olist";

type Bytes = Uint8Array<ArrayBuffer>;
const txt = (s: string) => new TextEncoder().encode(s) as Bytes;
export const b64u = (b: ArrayBuffer | Uint8Array) => btoa(String.fromCharCode(...new Uint8Array(b as ArrayBuffer))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
export const deB64u = (s: string) => Uint8Array.from(atob(s.replace(/-/g, "+").replace(/_/g, "/")), (c) => c.charCodeAt(0)) as Bytes;
function junta(...p: Uint8Array[]): Bytes {
  const o = new Uint8Array(p.reduce((n, x) => n + x.length, 0)); let i = 0;
  for (const x of p) { o.set(x, i); i += x.length; }
  return o;
}
async function hkdf(sal: Bytes, material: Bytes, info: Bytes, n: number): Promise<Bytes> {
  const k = await crypto.subtle.importKey("raw", material, "HKDF", false, ["deriveBits"]);
  return new Uint8Array(await crypto.subtle.deriveBits({ name: "HKDF", hash: "SHA-256", salt: sal, info }, k, n * 8));
}

export interface Aparelho { endereco: string; p256dh: string; auth: string }

/** Corpo cifrado: só o aparelho consegue ler. */
export async function cifrarAviso(ap: Aparelho, conteudo: string): Promise<Bytes> {
  const dele = deB64u(ap.p256dh);
  const par = (await crypto.subtle.generateKey({ name: "ECDH", namedCurve: "P-256" }, true, ["deriveBits"])) as CryptoKeyPair;
  const nossa = new Uint8Array((await crypto.subtle.exportKey("raw", par.publicKey)) as ArrayBuffer);
  const pub = await crypto.subtle.importKey("raw", dele, { name: "ECDH", namedCurve: "P-256" }, false, []);
  const comum = new Uint8Array(await crypto.subtle.deriveBits({ name: "ECDH", public: pub } as any, par.privateKey, 256));
  const material = await hkdf(deB64u(ap.auth), comum, junta(txt("WebPush: info\0"), dele, nossa), 32);
  const sal = crypto.getRandomValues(new Uint8Array(16)) as Bytes;
  const chave = await crypto.subtle.importKey("raw", await hkdf(sal, material, txt("Content-Encoding: aes128gcm\0"), 16), "AES-GCM", false, ["encrypt"]);
  const iv = await hkdf(sal, material, txt("Content-Encoding: nonce\0"), 12);
  const cifrado = new Uint8Array(await crypto.subtle.encrypt({ name: "AES-GCM", iv }, chave, junta(txt(conteudo), new Uint8Array([2]))));
  return junta(sal, new Uint8Array([0, 0, 16, 0, nossa.length]), nossa, cifrado); // 0x1000 = 4096 por bloco; cabe num só
}

/** Chave da loja para assinar os avisos: criada sozinha na primeira vez e guardada cifrada. Trocá-la obriga cada aparelho a ativar de novo. */
export async function chaveAvisos(env: Env): Promise<{ publica: string; privada: CryptoKey }> {
  const ler = () => env.DB.prepare("SELECT valor FROM estado_sync WHERE chave='avisos:chave'").first<{ valor: string }>();
  let r = await ler();
  if (!r) {
    const par = (await crypto.subtle.generateKey({ name: "ECDSA", namedCurve: "P-256" }, true, ["sign", "verify"])) as CryptoKeyPair;
    const publica = b64u((await crypto.subtle.exportKey("raw", par.publicKey)) as ArrayBuffer);
    const jwk = await cifrar(env, JSON.stringify(await crypto.subtle.exportKey("jwk", par.privateKey)));
    await env.DB.prepare("INSERT OR IGNORE INTO estado_sync (chave, valor, em) VALUES ('avisos:chave',?,?)").bind(JSON.stringify({ publica, jwk }), new Date().toISOString()).run();
    r = await ler(); // duas telas ao mesmo tempo: vale a que gravou primeiro
  }
  const v = JSON.parse(r!.valor);
  return { publica: v.publica, privada: await crypto.subtle.importKey("jwk", JSON.parse(await decifrar(env, v.jwk)), { name: "ECDSA", namedCurve: "P-256" }, false, ["sign"]) };
}

async function assinatura(env: Env, endereco: string) {
  const k = await chaveAvisos(env), j = (o: unknown) => b64u(txt(JSON.stringify(o)));
  const corpo = `${j({ typ: "JWT", alg: "ES256" })}.${j({ aud: new URL(endereco).origin, exp: Math.floor(Date.now() / 1000) + 12 * 3600, sub: env.SITE_URL })}`;
  const a = await crypto.subtle.sign({ name: "ECDSA", hash: "SHA-256" }, k.privada, txt(corpo));
  return `vapid t=${corpo}.${b64u(a)}, k=${k.publica}`;
}

// Só os serviços de aviso dos navegadores: o endereço vem do aparelho, e o servidor não pode ser usado para chamar outro lugar.
const SERVICOS = /(^|\.)(push\.apple\.com|fcm\.googleapis\.com|push\.services\.mozilla\.com|notify\.windows\.com)$/;
export function enderecoValido(s: unknown): s is string {
  try { const u = new URL(String(s)); return String(s).length <= 1000 && u.protocol === "https:" && !u.port && !u.username && SERVICOS.test(u.hostname); } catch { return false; }
}

/** "ok", "sumiu" (o aparelho desligou o aviso) ou o motivo da falha. */
export async function mandarAviso(env: Env, ap: Aparelho, conteudo: unknown, topico?: string): Promise<string> {
  try {
    if (!enderecoValido(ap.endereco)) return "endereço recusado";
    const r = await fetch(ap.endereco, {
      method: "POST", redirect: "manual", signal: AbortSignal.timeout(10_000), body: await cifrarAviso(ap, JSON.stringify(conteudo)),
      headers: { Authorization: await assinatura(env, ap.endereco), "Content-Encoding": "aes128gcm", "Content-Type": "application/octet-stream", TTL: "86400", Urgency: "high", ...(topico ? { Topic: topico } : {}) },
    });
    if (r.ok) { await r.body?.cancel(); return "ok"; }
    const motivo = (await r.text().catch(() => "")).slice(0, 120);
    return r.status === 404 || r.status === 410 ? "sumiu" : `erro ${r.status} ${motivo}`.trim();
  } catch (e: any) { return "sem resposta: " + String(e?.message ?? e).slice(0, 100); }
}
