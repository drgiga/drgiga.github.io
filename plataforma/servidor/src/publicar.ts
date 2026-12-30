// Publica o catálogo/configuração do banco no dados.json do site (GitHub Pages), com mescla de 3 vias.
// Desligado por padrão (PUBLICAR_SITE=desligado): "simular" sempre funciona e mostra o que mudaria.
import type { Env, Raw } from "./tipos";
import { ErroUsuario, agora, sha256Hex, auditar, siteArquivos } from "./util";
import { exportar } from "./catalogo";
import { mesclar } from "./mesclar";
import { selarCupons } from "./selo";
import { arquivosPendentes } from "./variacoes";
import { Est } from "./estado-sync";

const gh = (env: Env, caminho: string, init: RequestInit = {}) =>
  fetch(`https://api.github.com/repos/${env.GITHUB_REPO}/contents/${caminho}`, { ...init, headers: { ...(env.GITHUB_TOKEN ? { Authorization: `Bearer ${env.GITHUB_TOKEN}` } : {}), Accept: "application/vnd.github+json", "User-Agent": "drgiga-plataforma", "X-GitHub-Api-Version": "2022-11-28", ...(init.headers ?? {}) } });

export async function lerDoSite(env: Env) {
  // Sem GITHUB_TOKEN (só importar): o repositório da loja é público; lê o arquivo cru, que não sofre o limite de 60 chamadas/hora
  // da API sem login (os IPs da Cloudflare são compartilhados). Publicar continua exigindo o token (e o sha da API).
  if (!env.GITHUB_TOKEN) {
    const r = await fetch(`https://raw.githubusercontent.com/${env.GITHUB_REPO}/${encodeURIComponent(env.GITHUB_BRANCH)}/dados.json`, { headers: { "User-Agent": "drgiga-plataforma" } });
    if (!r.ok) throw falhaGh(r.status, `ler dados.json`);
    const txt = await r.text();
    return { sha: "", dados: JSON.parse(txt), txt };
  }
  const r = await gh(env, `dados.json?ref=${encodeURIComponent(env.GITHUB_BRANCH)}`);
  if (!r.ok) throw falhaGh(r.status, `ler dados.json`);
  const j: Raw = await r.json();
  const txt = new TextDecoder().decode(Uint8Array.from(atob(j.content.replace(/\n/g, "")), (c) => c.charCodeAt(0)));
  return { sha: j.sha as string, dados: JSON.parse(txt), txt };
}
const b64utf8 = (s: string) => { const b = new TextEncoder().encode(s); let o = ""; for (let i = 0; i < b.length; i += 0x8000) o += String.fromCharCode(...b.subarray(i, i + 0x8000)); return btoa(o); };

// "publicado:base" = o que o painel sabia na última publicação ou cópia. O KV pode devolver o valor velho por até 1 minuto,
// e aí duas publicações seguidas pareciam conflito (22/12): cada base vai numa chave nova e o banco guarda qual é a atual.
const BASE = "publicado:base", QUAL = "publicado:base:qual";
export async function gravarBase(env: Env, txt: string) {
  const chave = `${BASE}:${Date.now()}-${(await sha256Hex(txt)).slice(0, 8)}`, antes = await Est.get(env, QUAL);
  await env.KV.put(chave, txt);
  await Est.put(env, QUAL, chave);
  if (antes && antes !== chave) await env.KV.delete(antes);
}
export async function lerBase(env: Env) {
  const chave = await Est.get(env, QUAL);
  return (chave && (await env.KV.get(chave))) || (await env.KV.get(BASE));
}

/** A foto já está no site ou esperando para subir? Evita cupom apontando para foto que não existe. */
export async function fotoExiste(env: Env, caminho: string) {
  if (await env.KV.get(`arquivo:${caminho}`)) return true;
  const r = await gh(env, `${caminho}?ref=${encodeURIComponent(env.GITHUB_BRANCH)}`);
  if (r.ok || r.status === 404) return r.ok;
  throw falhaGh(r.status, `conferir ${caminho}`);
}

/** O cupom, do jeito que está no painel, já chegou no site que o cliente abre? (o GitHub leva alguns minutos). null = não deu para conferir. */
export async function cupomNoAr(env: Env, cupom?: Raw): Promise<boolean | null> {
  if (!cupom) return false;
  try {
    const r = await fetch(`${siteArquivos(env)}/dados.json?t=${Date.now()}`, { headers: { "User-Agent": "drgiga-plataforma" } });
    if (!r.ok) return null;
    const [c] = await selarCupons([cupom]), l: Raw[] = ((await r.json()) as Raw).config?.cupons ?? [];
    return l.some((x) => JSON.stringify(x) === JSON.stringify(c) || (!c.selo && x.codigo === c.codigo && x.valor === c.valor && x.ativo === c.ativo));
  } catch { return null; }
}

/** Se outro programa gravou no site no mesmo instante, lê de novo e tenta mais duas vezes antes de avisar. */
/** soCupons = leva ao site só a lista de cupons (cadastro de parceiro). Mudança de produto ou de outra parte da loja, parada ou em
 *  conflito, não trava o cupom nem vai junto: continua esperando a próxima publicação completa. */
export async function publicar(env: Env, modo: "simular" | "aplicar", por: string, soCupons = false) {
  for (let vez = 1; ; vez++) {
    try { return await publicarUmaVez(env, modo, por, soCupons); }
    catch (e) { if (!(e instanceof SiteMudou) || vez >= 3) throw e; }
  }
}
/** Erro do GitHub com o motivo em português: sem isso a tela só dizia "Erro inesperado no servidor". */
const falhaGh = (st: number, acao: string) => new ErroUsuario(st === 401 || st === 403
  ? `O GitHub recusou ${acao} (código ${st}): a chave de publicação venceu ou está sem permissão de gravar. O que você preencheu está guardado.`
  : `O GitHub não respondeu ao ${acao} (código ${st}). Tente de novo em alguns minutos.`, 502);
class SiteMudou extends ErroUsuario {}
/** O repositório da loja é público: o e-mail do login não vai na mensagem do commit (fica só na auditoria do banco). */
export const quem = (por: string) => por.replace(/[^\s()]+@[^\s()]+/g, "login do painel");

async function publicarUmaVez(env: Env, modo: "simular" | "aplicar", por: string, soCupons: boolean) {
  if (!env.GITHUB_TOKEN) throw new ErroUsuario("Publicar na loja ainda não está ligado: falta o segredo GITHUB_TOKEN no servidor.", 503);
  const { sha, dados: atual, txt } = await lerDoSite(env);
  const baseTxt = await lerBase(env);
  const base = baseTxt ? JSON.parse(baseTxt) : atual;
  const banco = await exportar(env);
  const nosso: Raw = soCupons ? { ...base, config: { ...base.config, cupons: banco.config?.cupons } } : banco;
  const cuponsAbertos = JSON.stringify(nosso.config?.cupons ?? []); // a foto do parceiro só aparece aqui: no site o cupom dele vai cifrado
  if (Array.isArray(nosso.config?.cupons)) nosso.config.cupons = await selarCupons(nosso.config.cupons); // o de parceiro não fica legível no site
  const estoqueDoOutro = (await env.KV.get("dono:estoque")) !== "plataforma";
  const { dados, conflitos } = mesclar(base, atual, nosso, { estoqueDoOutro: estoqueDoOutro || soCupons });
  const novoTxt = JSON.stringify(dados);
  const muda = novoTxt !== txt;
  if (conflitos.length) return { publicado: false, conflitos, muda };
  if (modo === "simular" || !muda) return { publicado: false, conflitos, muda, tamanho: novoTxt.length };
  if (env.PUBLICAR_SITE !== "ligado") throw new ErroUsuario("A publicação no site ainda está desligada (PUBLICAR_SITE).", 503);
  // fotos novas (sabores e parceiros) sobem ANTES do dados.json, para o site nunca apontar para foto que não existe
  for (const caminho of await arquivosPendentes(env)) {
    if (soCupons && !cuponsAbertos.includes(`"${caminho}"`)) continue; // foto de outra mudança: espera a vez dela
    if (!novoTxt.includes(`"${caminho}"`) && !cuponsAbertos.includes(`"${caminho}"`)) { await env.KV.delete(`arquivo:${caminho}`); continue; } // trocada de novo antes de publicar
    const b64 = await env.KV.get(`arquivo:${caminho}`);
    if (!b64) continue;
    const ex = await gh(env, `${caminho}?ref=${encodeURIComponent(env.GITHUB_BRANCH)}`);
    if (ex.status === 404) {
      const up = await gh(env, caminho, { method: "PUT", body: JSON.stringify({ message: `Painel: foto ${caminho} (${quem(por)})`, content: b64, branch: env.GITHUB_BRANCH }) });
      if (!up.ok) throw falhaGh(up.status, `enviar ${caminho}`);
    } else if (!ex.ok) throw falhaGh(ex.status, `conferir ${caminho}`);
    await env.KV.delete(`arquivo:${caminho}`);
  }
  const r = await gh(env, "dados.json", { method: "PUT", body: JSON.stringify({ message: `Painel: publica alterações (${quem(por)})`, content: b64utf8(novoTxt), sha, branch: env.GITHUB_BRANCH }) });
  if (r.status === 409 || r.status === 422) throw new SiteMudou("O arquivo do site mudou enquanto você publicava. Tente de novo.", 409);
  if (!r.ok) throw falhaGh(r.status, `gravar dados.json`);
  // a base é o que o banco tinha, não o resultado: o que veio de fora e o banco ainda não tem continua valendo na próxima
  await gravarBase(env, JSON.stringify(nosso));
  await auditar(env, por, "site", "dados.json", "publicar", { sha }, { hash: await sha256Hex(novoTxt), em: agora() });
  return { publicado: true, conflitos: [], muda: true };
}
