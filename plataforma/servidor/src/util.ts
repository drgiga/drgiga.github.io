import type { Env } from "./tipos";

/** Erro que pode ser mostrado ao usuário (mensagem em português, sem detalhe interno). */
export class ErroUsuario extends Error {
  constructor(msg: string, public status = 400, public campo?: string) { super(msg); }
}
export const agora = () => new Date().toISOString();
export const soDigitos = (v: unknown) => String(v ?? "").replace(/\D/g, "");

export function json(body: unknown, status = 200, extra: Record<string, string> = {}) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff", ...extra },
  });
}

/** Onde a loja está publicada, para o servidor ler os arquivos dela sem passar pelo domínio do cliente. */
export const siteArquivos = (env: Env) => (env.SITE_ARQUIVOS || env.SITE_URL).replace(/\/+$/, "");

export function cors(env: Env, req: Request): Record<string, string> {
  const origin = req.headers.get("Origin") ?? "";
  const ok = env.ALLOWED_ORIGINS.split(",").map((s) => s.trim()).filter(Boolean).includes(origin);
  return ok
    ? { "Access-Control-Allow-Origin": origin, "Access-Control-Allow-Credentials": "true", "Access-Control-Allow-Methods": "GET,POST,PATCH,PUT,DELETE,OPTIONS", "Access-Control-Allow-Headers": "Content-Type, Authorization, Idempotency-Key", Vary: "Origin" }
    : {};
}

/** Lê JSON do corpo com limite de tamanho (evita corpo gigante). */
export async function lerJson<T = any>(req: Request, max = 64_000): Promise<T> {
  const txt = await req.text();
  if (txt.length > max) throw new ErroUsuario("Dados grandes demais.", 413);
  try { return JSON.parse(txt || "{}"); } catch { throw new ErroUsuario("Dados em formato inválido."); }
}

export async function sha256Hex(s: string) {
  const b = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s));
  return [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, "0")).join("");
}
export function tokenAleatorio(bytes = 32) {
  const a = crypto.getRandomValues(new Uint8Array(bytes));
  return btoa(String.fromCharCode(...a)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}
/** Comparação em tempo constante (segredos de webhook). */
export function iguaisSeguro(a: string, b: string) {
  if (a.length !== b.length) return false;
  let r = 0;
  for (let i = 0; i < a.length; i++) r |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return r === 0;
}

/** Vários registros no histórico com um comando só (publicar centenas de produtos não pode gastar centenas de consultas). */
export const auditarVarios = (env: Env, por: string, entidade: string, l: { chave: unknown; acao: string; antes: unknown; depois: unknown }[]) =>
  env.DB.prepare("INSERT INTO auditoria (em, por, entidade, chave, acao, antes, depois) SELECT ?1, ?2, ?3, json_extract(value,'$.c'), json_extract(value,'$.a'), json_extract(value,'$.x'), json_extract(value,'$.y') FROM json_each(?4)")
    .bind(agora(), por, entidade, JSON.stringify(l.map((r) => ({ c: String(r.chave), a: r.acao, x: r.antes === undefined ? null : JSON.stringify(r.antes), y: r.depois === undefined ? null : JSON.stringify(r.depois) }))));

export async function auditar(env: Env, por: string, entidade: string, chave: string, acao: string, antes: unknown, depois: unknown) {
  await env.DB.prepare("INSERT INTO auditoria (em, por, entidade, chave, acao, antes, depois) VALUES (?,?,?,?,?,?,?)")
    .bind(agora(), por, entidade, chave, acao, antes === undefined ? null : JSON.stringify(antes), depois === undefined ? null : JSON.stringify(depois))
    .run();
}
