// Extras dos sabores (Fernando aprovou 20/12): ordem segurando e arrastando, esconder só no site, foto própria.
// Esconder = variacoes.ativo=0: some do dados.json (o site não mostra nem vende), mas o estoque e o Olist ficam iguais.
// Ordem = variacoes.ordem (ordem dos botões no site). Foto = campo img do sabor no dados.json (o site já troca a foto).
import type { Env, Raw } from "./tipos";
import { ErroUsuario, auditar, sha256Hex } from "./util";

export async function salvarVariacoes(env: Env, id: number, b: Raw, por: string) {
  const vs = (await env.DB.prepare("SELECT rotulo, ativo, ordem FROM variacoes WHERE produto_id=? ORDER BY ordem").bind(id).all<Raw>()).results;
  if (!vs.length) throw new ErroUsuario("Esse produto não tem sabores.", 404);
  const rot = vs.map((v) => v.rotulo as string);
  const st: D1PreparedStatement[] = [];
  if (b.ordem != null) {
    const o = b.ordem;
    if (!Array.isArray(o) || o.length !== rot.length || new Set(o).size !== o.length || o.some((x: unknown) => !rot.includes(x as string)))
      throw new ErroUsuario("A nova ordem precisa ter todos os sabores, uma vez cada. Recarregue a tela e tente de novo.", 409);
    o.forEach((r: string, i: number) => st.push(env.DB.prepare("UPDATE variacoes SET ordem=? WHERE produto_id=? AND rotulo=?").bind(i, id, r)));
  }
  if (b.ocultos != null) {
    const oc = b.ocultos;
    if (!Array.isArray(oc) || oc.some((x: unknown) => !rot.includes(x as string))) throw new ErroUsuario("Sabor não encontrado.", 404);
    if (oc.length >= rot.length) throw new ErroUsuario("Deixe pelo menos um sabor aparecendo, ou esconda o produto inteiro.", 400);
    for (const r of rot) st.push(env.DB.prepare("UPDATE variacoes SET ativo=? WHERE produto_id=? AND rotulo=?").bind(oc.includes(r) ? 0 : 1, id, r));
  }
  if (!st.length) throw new ErroUsuario("Nada para salvar.");
  await env.DB.batch(st);
  await auditar(env, por, "produto", String(id), "sabores", { ordem: rot, ocultos: vs.filter((v) => !v.ativo).map((v) => v.rotulo) }, { ordem: b.ordem, ocultos: b.ocultos });
  return { ok: true };
}

const TIPOS: Record<string, string> = { "image/webp": "webp", "image/jpeg": "jpg", "image/png": "png" };
const MAX_FOTO = 1_500_000; // o painel já manda reduzida (1200x1200 webp)

/** Guarda a foto até a próxima publicação e devolve o caminho dela no site (o nome sai do conteúdo). */
export async function guardarFoto(env: Env, dataUrl: unknown, prefixo: string, max: number) {
  const m = /^data:(image\/(?:webp|jpeg|png));base64,([A-Za-z0-9+/=]+)$/.exec(String(dataUrl));
  if (!m) throw new ErroUsuario("Envie uma foto em WebP, JPG ou PNG.", 400, "foto");
  const b64 = m[2];
  if (b64.length * 0.75 > max) throw new ErroUsuario(`Foto muito grande (máximo ${max >= 1_000_000 ? `${String(max / 1_000_000).replace(".", ",")} MB` : `${max / 1000} KB`}).`, 400, "foto");
  const caminho = `${prefixo}${(await sha256Hex(b64)).slice(0, 12)}.${TIPOS[m[1]]}`;
  await env.KV.put(`arquivo:${caminho}`, b64);
  return caminho;
}

/** Guarda a foto do sabor; ela sobe para o site junto com a próxima publicação. dataUrl null = tirar a foto própria. */
export async function fotoVariacao(env: Env, id: number, rotulo: string, dataUrl: string | null, por: string) {
  const v = await env.DB.prepare("SELECT extra FROM variacoes WHERE produto_id=? AND rotulo=?").bind(id, rotulo).first<Raw>();
  if (!v) throw new ErroUsuario("Sabor não encontrado.", 404);
  const extra = JSON.parse(v.extra);
  let caminho: string | null = null;
  if (dataUrl != null) {
    caminho = await guardarFoto(env, dataUrl, `v/${id}-`, MAX_FOTO);
  }
  const antes = extra.img ?? null;
  extra.img = caminho;
  await env.DB.prepare("UPDATE variacoes SET extra=?, foto=? WHERE produto_id=? AND rotulo=?").bind(JSON.stringify(extra), caminho, id, rotulo).run();
  await auditar(env, por, "produto", `${id}|${rotulo}`, caminho ? "foto do sabor" : "tirou foto do sabor", antes, caminho);
  return { img: caminho };
}

/** Arquivos (fotos) que ainda não subiram para o site. */
export async function arquivosPendentes(env: Env) {
  return (await env.KV.list({ prefix: "arquivo:" })).keys.map((k) => k.name.slice("arquivo:".length));
}
