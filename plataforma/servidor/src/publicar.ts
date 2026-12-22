// Publica o catálogo/configuração do banco no dados.json do site (GitHub Pages), com mescla de 3 vias.
// Desligado por padrão (PUBLICAR_SITE=desligado): "simular" sempre funciona e mostra o que mudaria.
import type { Env, Raw } from "./tipos";
import { ErroUsuario, agora, sha256Hex, auditar } from "./util";
import { exportar } from "./catalogo";
import { mesclar } from "./mesclar";
import { selarCupons } from "./selo";
import { arquivosPendentes } from "./variacoes";

const gh = (env: Env, caminho: string, init: RequestInit = {}) =>
  fetch(`https://api.github.com/repos/${env.GITHUB_REPO}/contents/${caminho}`, { ...init, headers: { ...(env.GITHUB_TOKEN ? { Authorization: `Bearer ${env.GITHUB_TOKEN}` } : {}), Accept: "application/vnd.github+json", "User-Agent": "drgiga-plataforma", "X-GitHub-Api-Version": "2022-11-28", ...(init.headers ?? {}) } });

export async function lerDoSite(env: Env) {
  // Sem GITHUB_TOKEN (só importar): o repositório da loja é público; lê o arquivo cru, que não sofre o limite de 60 chamadas/hora
  // da API sem login (os IPs da Cloudflare são compartilhados). Publicar continua exigindo o token (e o sha da API).
  if (!env.GITHUB_TOKEN) {
    const r = await fetch(`https://raw.githubusercontent.com/${env.GITHUB_REPO}/${encodeURIComponent(env.GITHUB_BRANCH)}/dados.json`, { headers: { "User-Agent": "drgiga-plataforma" } });
    if (!r.ok) throw new Error(`GitHub ${r.status} ao ler dados.json`);
    const txt = await r.text();
    return { sha: "", dados: JSON.parse(txt), txt };
  }
  const r = await gh(env, `dados.json?ref=${encodeURIComponent(env.GITHUB_BRANCH)}`);
  if (!r.ok) throw new Error(`GitHub ${r.status} ao ler dados.json`);
  const j: Raw = await r.json();
  const txt = new TextDecoder().decode(Uint8Array.from(atob(j.content.replace(/\n/g, "")), (c) => c.charCodeAt(0)));
  return { sha: j.sha as string, dados: JSON.parse(txt), txt };
}
const b64utf8 = (s: string) => { const b = new TextEncoder().encode(s); let o = ""; for (let i = 0; i < b.length; i += 0x8000) o += String.fromCharCode(...b.subarray(i, i + 0x8000)); return btoa(o); };

export async function publicar(env: Env, modo: "simular" | "aplicar", por: string) {
  if (!env.GITHUB_TOKEN) throw new ErroUsuario("Publicar na loja ainda não está ligado: falta o segredo GITHUB_TOKEN no servidor.", 503);
  const { sha, dados: atual, txt } = await lerDoSite(env);
  const baseTxt = await env.KV.get("publicado:base");
  const base = baseTxt ? JSON.parse(baseTxt) : atual;
  const nosso = await exportar(env);
  const cuponsAbertos = JSON.stringify(nosso.config?.cupons ?? []); // a foto do parceiro só aparece aqui: no site o cupom dele vai cifrado
  if (Array.isArray(nosso.config?.cupons)) nosso.config.cupons = await selarCupons(nosso.config.cupons); // o de parceiro não fica legível no site
  const estoqueDoOutro = (await env.KV.get("dono:estoque")) !== "plataforma";
  const { dados, conflitos } = mesclar(base, atual, nosso, { estoqueDoOutro });
  const novoTxt = JSON.stringify(dados);
  const muda = novoTxt !== txt;
  if (conflitos.length) return { publicado: false, conflitos, muda };
  if (modo === "simular" || !muda) return { publicado: false, conflitos, muda, tamanho: novoTxt.length };
  if (env.PUBLICAR_SITE !== "ligado") throw new ErroUsuario("A publicação no site ainda está desligada (PUBLICAR_SITE).", 503);
  // fotos novas (sabores e parceiros) sobem ANTES do dados.json, para o site nunca apontar para foto que não existe
  for (const caminho of await arquivosPendentes(env)) {
    if (!novoTxt.includes(`"${caminho}"`) && !cuponsAbertos.includes(`"${caminho}"`)) { await env.KV.delete(`arquivo:${caminho}`); continue; } // trocada de novo antes de publicar
    const b64 = await env.KV.get(`arquivo:${caminho}`);
    if (!b64) continue;
    const ex = await gh(env, `${caminho}?ref=${encodeURIComponent(env.GITHUB_BRANCH)}`);
    if (ex.status === 404) {
      const up = await gh(env, caminho, { method: "PUT", body: JSON.stringify({ message: `Painel: foto ${caminho} (${por})`, content: b64, branch: env.GITHUB_BRANCH }) });
      if (!up.ok) throw new Error(`GitHub ${up.status} ao enviar ${caminho}`);
    } else if (!ex.ok) throw new Error(`GitHub ${ex.status} ao conferir ${caminho}`);
    await env.KV.delete(`arquivo:${caminho}`);
  }
  const r = await gh(env, "dados.json", { method: "PUT", body: JSON.stringify({ message: `Painel: publica alterações (${por})`, content: b64utf8(novoTxt), sha, branch: env.GITHUB_BRANCH }) });
  if (r.status === 409 || r.status === 422) throw new ErroUsuario("O arquivo do site mudou enquanto você publicava. Tente de novo.", 409);
  if (!r.ok) throw new Error(`GitHub ${r.status} ao gravar dados.json`);
  await env.KV.put("publicado:base", novoTxt);
  await auditar(env, por, "site", "dados.json", "publicar", { sha }, { hash: await sha256Hex(novoTxt), em: agora() });
  return { publicado: true, conflitos: [], muda: true };
}
