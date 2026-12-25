// Porta de saída do ambiente de teste. O código do servidor é o mesmo da loja de verdade; o que muda é que TODA chamada
// para fora passa por aqui. O GitHub é simulado (o site de teste fica no banco de teste) e qualquer outro endereço é recusado.
import type { Env, Raw } from "../servidor/src/tipos";

export type EnvTeste = Env & { ASSETS: Fetcher; AMBIENTE?: string; TESTE_EMAIL: string; TESTE_SENHA_HASH: string };
export class SaidaBloqueada extends Error {
  constructor(host: string) { super(`Ambiente de teste: chamada para ${host} bloqueada`); }
}

const FOTO = "teste:foto:"; // foto publicada na loja de teste (KV)
const j = (o: unknown, status = 200) => new Response(JSON.stringify(o), { status, headers: { "Content-Type": "application/json" } });
const bytes = (b64: string) => Uint8Array.from(atob(b64.replace(/\s/g, "")), (c) => c.charCodeAt(0));
function b64(b: Uint8Array) { let o = ""; for (let i = 0; i < b.length; i += 0x8000) o += String.fromCharCode(...b.subarray(i, i + 0x8000)); return btoa(o); }
async function sha(t: string) {
  const h = await crypto.subtle.digest("SHA-1", new TextEncoder().encode(t));
  return [...new Uint8Array(h)].map((x) => x.toString(16).padStart(2, "0")).join("");
}
export const doPacote = (env: EnvTeste, caminho: string) => env.ASSETS.fetch(new Request(new URL("/" + caminho, env.SITE_URL)));

/** dados.json da loja de teste: o que o painel de teste publicou por último ou, antes disso, a fotografia do pacote. */
export async function dadosDaLoja(env: EnvTeste) {
  const r = await env.DB.prepare("SELECT valor FROM estado_sync WHERE chave='teste:dados'").first<{ valor: string }>();
  return r?.valor ?? (await (await doPacote(env, "_teste/dados-inicial.json")).text());
}
export async function fotoPublicada(env: EnvTeste, caminho: string) {
  const f = await env.KV.get(FOTO + caminho);
  return f ? new Response(bytes(f), { headers: { "Content-Type": /png$/.test(caminho) ? "image/png" : /jpe?g$/.test(caminho) ? "image/jpeg" : "image/webp", "X-Content-Type-Options": "nosniff" } }) : null;
}

async function github(env: EnvTeste, caminho: string, req: Request) {
  if (caminho === "dados.json") {
    const atual = await dadosDaLoja(env);
    if (req.method === "GET") return j({ sha: await sha(atual), content: b64(new TextEncoder().encode(atual)) });
    const b: Raw = await req.json();
    if (b.sha !== (await sha(atual))) return j({ message: "sha não confere" }, 409);
    const novo = new TextDecoder().decode(bytes(b.content));
    await env.DB.prepare("INSERT INTO estado_sync (chave, valor, em) VALUES ('teste:dados',?,?) ON CONFLICT(chave) DO UPDATE SET valor=excluded.valor, em=excluded.em").bind(novo, new Date().toISOString()).run();
    return j({ content: { sha: await sha(novo) } });
  }
  if (req.method === "PUT") { await env.KV.put(FOTO + caminho, ((await req.json()) as Raw).content); return j({}, 201); }
  if ((await env.KV.get(FOTO + caminho)) !== null) return j({ sha: "x" });
  return (await doPacote(env, caminho)).ok ? j({ sha: "x" }) : j({}, 404);
}

export async function sair(env: EnvTeste, req: Request): Promise<Response> {
  const u = new URL(req.url);
  const gh = `/repos/${env.GITHUB_REPO}/contents/`;
  if (u.host === "api.github.com" && u.pathname.startsWith(gh)) return github(env, decodeURIComponent(u.pathname.slice(gh.length)), req);
  if (u.origin === new URL(env.SITE_URL).origin && req.method === "GET") {
    const caminho = u.pathname.slice(1);
    if (caminho === "dados.json") return new Response(await dadosDaLoja(env));
    return (await fotoPublicada(env, caminho)) ?? doPacote(env, caminho);
  }
  console.log("saída bloqueada", u.host);
  throw new SaidaBloqueada(u.host);
}

let atual: EnvTeste | null = null;
/** Troca o fetch do servidor pela porta de saída. Sem ambiente definido, recusa tudo. */
export function trancarSaida(env: EnvTeste) {
  atual = env;
  globalThis.fetch = trancado;
}
const trancado = (async (url: RequestInfo | URL, init?: RequestInit) => {
  if (!atual) throw new SaidaBloqueada("(sem ambiente)");
  return sair(atual, new Request(url as RequestInfo, init));
}) as typeof fetch;
globalThis.fetch = trancado;
