// Extras dos sabores (Fernando aprovou 20/12): ordem segurando e arrastando, esconder só no site, foto própria.
// Esconder = variacoes.ativo=0: some do dados.json (o site não mostra nem vende), mas o estoque e o Olist ficam iguais.
// Ordem = variacoes.ordem (ordem dos botões no site). Foto = campo img do sabor no dados.json (o site já troca a foto).
import type { Env, Raw } from "./tipos";
import { ErroUsuario, agora, auditar, sha256Hex } from "./util";
import { fotoExiste } from "./publicar";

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

/** As fotos como o painel as mostra (capa primeiro, depois a galeria e as dos sabores), para saber se outra tela mudou alguma. */
export function fotosVistas(extra: Raw, sabores: { rotulo: string; extra: Raw }[]) {
  const s = sabores.filter((v) => v.extra.img);
  return JSON.stringify([[...new Set([extra.img, ...(Array.isArray(extra.g) ? extra.g : []), ...s.map((v) => v.extra.img)].filter(Boolean))], s.map((v) => [v.rotulo, v.extra.img]).sort(([a], [b]) => (a < b ? -1 : 1))]);
}

const MAX_FOTOS = 10;
/** Fotos do produto (27/12): g = lista na ordem da página, a primeira é a capa (img); sabores = {rótulo: foto da lista, ou null para tirar}.
 *  Só aceita foto que o produto já tinha ou enviada por guardarFoto. Foto tirada sai da lista; o arquivo continua no site. */
export async function salvarFotos(env: Env, id: number, b: Raw, por: string) {
  const p = await env.DB.prepare("SELECT nome, extra FROM produtos WHERE id=?").bind(id).first<Raw>();
  if (!p) throw new ErroUsuario("Produto não encontrado.", 404);
  const extra: Raw = JSON.parse(p.extra), vs = (await env.DB.prepare("SELECT rotulo, extra FROM variacoes WHERE produto_id=?").bind(id).all<Raw>()).results.map((v) => ({ rotulo: v.rotulo as string, extra: JSON.parse(v.extra) as Raw }));
  const g: unknown[] = Array.isArray(b?.g) ? b.g : [], tinha: string[] = Array.isArray(extra.g) ? extra.g : [];
  if (!g.length) throw new ErroUsuario(`${p.nome}: deixe pelo menos uma foto. Produto sem foto some da loja.`, 400, "fotos");
  if (g.length > Math.max(MAX_FOTOS, tinha.length)) throw new ErroUsuario(`${p.nome}: no máximo ${MAX_FOTOS} fotos.`, 400, "fotos");
  if (new Set(g).size !== g.length) throw new ErroUsuario(`${p.nome}: a mesma foto está duas vezes.`, 400, "fotos");
  const conhecidas = new Set<unknown>([...tinha, extra.img, ...vs.map((v) => v.extra.img)].filter(Boolean)), nova = new RegExp(`^v/${id}-[0-9a-f]{12}\\.(webp|jpg|png)$`);
  for (const f of g) if (!conhecidas.has(f) && !(typeof f === "string" && nova.test(f) && (await fotoExiste(env, f)))) throw new ErroUsuario(`${p.nome}: uma das fotos não chegou. Escolha de novo.`, 400, "fotos");
  // a capa e a foto do sabor aparecem em lugares que só abrem arquivo (link no WhatsApp, painel do parceiro): foto de pacote (g/N.json#i) não serve
  const arquivo = (f: unknown) => !String(f).includes("#");
  if (!arquivo(g[0])) throw new ErroUsuario(`${p.nome}: envie a foto da capa de novo.`, 400, "fotos");
  const sab: Raw = b.sabores ?? {};
  for (const [r, f] of Object.entries(sab)) {
    if (!vs.some((v) => v.rotulo === r)) throw new ErroUsuario(`${p.nome}: sabor não encontrado (${r}).`, 404);
    if (f !== null && !(g.includes(f) && arquivo(f))) throw new ErroUsuario(`${p.nome}: a foto do sabor ${r} precisa estar entre as fotos do produto.`, 400, "fotos");
  }
  const st: D1PreparedStatement[] = [env.DB.prepare("UPDATE produtos SET extra=?, atualizado_em=? WHERE id=?").bind(JSON.stringify({ ...extra, img: g[0], g }), agora(), id)];
  for (const v of vs) {
    // sabor com foto que saiu da lista fica sem foto própria: a loja mostraria a foto tirada
    const f = v.rotulo in sab ? sab[v.rotulo] : v.extra.img && !g.includes(v.extra.img) ? null : undefined;
    if (f !== undefined) st.push(env.DB.prepare("UPDATE variacoes SET extra=?, foto=? WHERE produto_id=? AND rotulo=?").bind(JSON.stringify({ ...v.extra, img: f }), f, id, v.rotulo));
  }
  await env.DB.batch(st);
  await auditar(env, por, "produto", String(id), "fotos", { img: extra.img ?? null, g: tinha, sabores: Object.fromEntries(vs.filter((v) => v.extra.img).map((v) => [v.rotulo, v.extra.img])) }, { g, sabores: sab });
}

/** Arquivos (fotos) que ainda não subiram para o site. */
export async function arquivosPendentes(env: Env) {
  return (await env.KV.list({ prefix: "arquivo:" })).keys.map((k) => k.name.slice("arquivo:".length));
}
