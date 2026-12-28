// Login do painel: e-mail + senha (PBKDF2-SHA256, 100 mil iterações), sessão por cookie HttpOnly.
// O 1º acesso (criar o dono) exige o SETUP_TOKEN, que o Fernando coloca como segredo na Cloudflare.
import type { Env } from "./tipos";
import { ErroUsuario, agora, sha256Hex, tokenAleatorio, iguaisSeguro } from "./util";

const ITER = 100_000;
const SESSAO_DIAS = 7;
const b64 = (a: ArrayBuffer | Uint8Array) => btoa(String.fromCharCode(...new Uint8Array(a)));
const deB64 = (s: string) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));

async function pbkdf2(senha: string, sal: Uint8Array, iter: number) {
  const k = await crypto.subtle.importKey("raw", new TextEncoder().encode(senha), "PBKDF2", false, ["deriveBits"]);
  return crypto.subtle.deriveBits({ name: "PBKDF2", hash: "SHA-256", salt: sal, iterations: iter }, k, 256);
}
export async function hashSenha(senha: string) {
  const sal = crypto.getRandomValues(new Uint8Array(16));
  return `pbkdf2-sha256$${ITER}$${b64(sal)}$${b64(await pbkdf2(senha, sal, ITER))}`;
}
export async function conferirSenha(senha: string, guardado: string) {
  const [alg, it, sal, h] = guardado.split("$");
  if (alg !== "pbkdf2-sha256") return false;
  return iguaisSeguro(b64(await pbkdf2(senha, deB64(sal), Number(it))), h);
}
export function validarSenhaNova(s: string) {
  if (typeof s !== "string" || s.length < 10) throw new ErroUsuario("A senha precisa ter pelo menos 10 caracteres.", 400, "senha");
  if (/^(.)\1+$/.test(s) || /^(0123456789\d*|1234567890\d*|senha\d*|password\d*|drgiga\d*|qwerty\w*)$/i.test(s)) throw new ErroUsuario("Essa senha é fácil demais de adivinhar.", 400, "senha");
}
export const emailOk = (e: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e);

async function conferirSetup(env: Env, setupToken: string, ip: string) {
  if (await bloqueado(env, `setup:${ip}`)) throw new ErroUsuario("Muitas tentativas. Espere 15 minutos e tente de novo.", 429);
  if (!env.SETUP_TOKEN || !iguaisSeguro(String(setupToken ?? ""), env.SETUP_TOKEN)) { await falhou(env, `setup:${ip}`); throw new ErroUsuario("Código de instalação inválido.", 403); }
}

export async function criarDono(env: Env, setupToken: string, email: string, nome: string, senha: string, ip = "local") {
  await conferirSetup(env, setupToken, ip);
  const n = await env.DB.prepare("SELECT COUNT(*) AS n FROM admins").first<{ n: number }>();
  if (n && n.n > 0) throw new ErroUsuario("O painel já tem dono. Entre com e-mail e senha.", 409);
  email = String(email ?? "").trim().toLowerCase();
  if (!emailOk(email)) throw new ErroUsuario("E-mail inválido.", 400, "email");
  if (!String(nome ?? "").trim()) throw new ErroUsuario("Digite seu nome.", 400, "nome");
  validarSenhaNova(senha);
  await env.DB.prepare("INSERT INTO admins (email, nome, senha_hash, papel, criado_em) VALUES (?,?,?,?,?)").bind(email, nome.trim(), await hashSenha(senha), "dono", agora()).run();
}

export async function bloqueado(env: Env, chave: string) {
  const r = await env.DB.prepare("SELECT falhas, bloqueado_ate FROM tentativas_login WHERE chave=?").bind(chave).first<{ falhas: number; bloqueado_ate: string | null }>();
  return r?.bloqueado_ate && r.bloqueado_ate > agora();
}
export async function falhou(env: Env, chave: string) {
  const r = await env.DB.prepare("SELECT falhas FROM tentativas_login WHERE chave=?").bind(chave).first<{ falhas: number }>();
  const f = (r?.falhas ?? 0) + 1;
  const ate = f >= 5 ? new Date(Date.now() + 15 * 60_000).toISOString() : null;
  await env.DB.prepare("INSERT INTO tentativas_login (chave, falhas, bloqueado_ate) VALUES (?,?,?) ON CONFLICT(chave) DO UPDATE SET falhas=excluded.falhas, bloqueado_ate=excluded.bloqueado_ate").bind(chave, f >= 5 ? 0 : f, ate).run();
}

export async function entrar(env: Env, email: string, senha: string, ip: string) {
  email = String(email ?? "").trim().toLowerCase();
  for (const k of [`ip:${ip}`, `email:${email}`]) if (await bloqueado(env, k)) throw new ErroUsuario("Muitas tentativas. Espere 15 minutos e tente de novo.", 429);
  const a = await env.DB.prepare("SELECT id, senha_hash, ativo FROM admins WHERE email=?").bind(email).first<{ id: number; senha_hash: string; ativo: number }>();
  const ok = a && a.ativo && (await conferirSenha(String(senha ?? ""), a.senha_hash));
  if (!ok) { await falhou(env, `ip:${ip}`); await falhou(env, `email:${email}`); throw new ErroUsuario("E-mail ou senha incorretos.", 401); }
  await env.DB.prepare("DELETE FROM tentativas_login WHERE chave IN (?,?)").bind(`ip:${ip}`, `email:${email}`).run();
  const token = tokenAleatorio();
  await env.DB.prepare("INSERT INTO sessoes (token_hash, admin_id, expira_em, criado_em) VALUES (?,?,?,?)").bind(await sha256Hex(token), a!.id, new Date(Date.now() + SESSAO_DIAS * 864e5).toISOString(), agora()).run();
  return token;
}
export const cookieSessao = (token: string, maxAge = SESSAO_DIAS * 86400) => `dg_sessao=${token}; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=${maxAge}`;

export interface Admin { id: number; email: string; nome: string; papel: string }
export async function adminDaSessao(env: Env, req: Request): Promise<Admin | null> {
  const ck = req.headers.get("Cookie") ?? "";
  const token = /(?:^|;\s*)dg_sessao=([^;]+)/.exec(ck)?.[1] ?? (req.headers.get("Authorization") ?? "").replace(/^Bearer\s+/i, "");
  if (!token) return null;
  return await env.DB.prepare("SELECT a.id, a.email, a.nome, a.papel FROM sessoes s JOIN admins a ON a.id=s.admin_id WHERE s.token_hash=? AND s.expira_em>? AND a.ativo=1")
    .bind(await sha256Hex(token), agora()).first<Admin>();
}
/** Identifica a entrada no painel sem guardar o código dela. */
export async function hashSessao(req: Request) {
  const token = /(?:^|;\s*)dg_sessao=([^;]+)/.exec(req.headers.get("Cookie") ?? "")?.[1];
  return token ? await sha256Hex(token) : null;
}
export async function sair(env: Env, req: Request) {
  const h = await hashSessao(req);
  if (h) await env.DB.batch(["DELETE FROM sessoes WHERE token_hash=?", "DELETE FROM avisos_aparelhos WHERE sessao=?"].map((q) => env.DB.prepare(q).bind(h)));
}

/**
 * "Esqueci a senha" do dono com o código de instalação: é a reserva do link por e-mail (senha-email.ts) e o único caminho enquanto o e-mail não está ligado. A prova é o código de instalação (SETUP_TOKEN, só o dono sabe;
 * pode ser trocado no GitHub > Secrets e a subida automática grava o novo). Troca a senha, derruba todas as sessões e não mexe em nenhum outro dado.
 */
export async function redefinirSenhaDono(env: Env, setupToken: string, email: string, senha: string, ip: string) {
  await conferirSetup(env, setupToken, ip);
  email = String(email ?? "").trim().toLowerCase();
  const a = await env.DB.prepare("SELECT id FROM admins WHERE email=? AND papel='dono' AND ativo=1").bind(email).first<{ id: number }>();
  if (!a) { await falhou(env, `setup:${ip}`); throw new ErroUsuario("Esse e-mail não é o do dono do painel.", 404, "email"); }
  validarSenhaNova(senha);
  await env.DB.batch([
    env.DB.prepare("UPDATE admins SET senha_hash=? WHERE id=?").bind(await hashSenha(senha), a.id),
    env.DB.prepare("DELETE FROM sessoes WHERE admin_id=?").bind(a.id),
    env.DB.prepare("DELETE FROM tentativas_login WHERE chave IN (?,?,?)").bind(`email:${email}`, `setup:${ip}`, `ip:${ip}`), // senha nova libera também o bloqueio do aparelho
  ]);
}
