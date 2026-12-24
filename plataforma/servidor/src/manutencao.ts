// Site em manutenção (Fernando, 22/12): só o dono liga e desliga, no painel. A loja pergunta aqui e só sai do ar
// com um "sim" explícito; servidor fora ou erro = loja no ar. Durante a manutenção o servidor recusa pedidos do site.
// "ver": chave aleatória que deixa o dono ver o site normal durante a manutenção (link no painel).
import type { Env } from "./tipos";
import { Est } from "./estado-sync";
import { ErroUsuario, auditar } from "./util";

const CHAVE = "loja:manutencao", VER = "loja:manutencao:ver";
let cache: { t: number; ligada: boolean; ver: string | null } | null = null;

async function ler(env: Env) {
  if (cache && Date.now() - cache.t < 5_000) return cache;
  const [l, v] = await Promise.all([Est.get(env, CHAVE), Est.get(env, VER)]);
  cache = { t: Date.now(), ligada: l === "1", ver: v };
  return cache;
}

export async function emManutencao(env: Env) { return (await ler(env)).ligada; }

/** Resposta pública para a loja. Com a chave certa (dono), responde como no ar. */
export async function estadoLoja(env: Env, ver: string | null) {
  const s = await ler(env);
  return { manutencao: s.ligada && !(ver && s.ver && ver === s.ver) };
}

export async function situacaoManutencao(env: Env) {
  const s = await ler(env);
  let ver = s.ver;
  if (!ver) { ver = [...crypto.getRandomValues(new Uint8Array(12))].map((b) => b.toString(16).padStart(2, "0")).join(""); await Est.put(env, VER, ver); cache = null; }
  return { ligada: s.ligada, ver };
}

export async function mudarManutencao(env: Env, ligar: boolean, confirmacao: unknown, por: string) {
  if (ligar && String(confirmacao ?? "").trim().toUpperCase() !== "MANUTENÇÃO") throw new ErroUsuario('Para tirar o site do ar, digite MANUTENÇÃO.', 400, "confirmacao");
  const antes = await emManutencao(env);
  await Est.put(env, CHAVE, ligar ? "1" : "0");
  cache = null;
  await auditar(env, por, "loja", "manutencao", ligar ? "site em manutenção" : "site no ar", antes, ligar);
  return situacaoManutencao(env);
}

export async function recusarSeManutencao(env: Env) {
  if (await emManutencao(env)) throw new ErroUsuario("O site está em manutenção. Tente de novo em breve.", 503);
}
