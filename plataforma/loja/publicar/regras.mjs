// De quem é cada arquivo do site no ar (branch do Pages). Usado para montar a publicação e para conferir o que está no ar.
import { execFileSync } from "node:child_process";

/** Só do painel (ou do sincronizador de estoque): a publicação NUNCA grava por cima. */
export const DO_PAINEL = ["dados.json"];
/** Fotos: o painel acrescenta direto no ar (v/ = foto do sabor). Pasta nova no servidor entra aqui: testes/trava-loja.test.ts confere.
 * A versão oficial também pode ter, e as que só existem no ar são mantidas. */
export const FOTOS = /^(v|banners|parceiros)\/[^/]+\.(webp|jpe?g|png)$/i;
/** Geradas a partir do index.html oficial + dados.json do ar (_ferramentas/gerar-paginas.mjs). */
export const GERADAS = /^((produto|categoria|marca)\/[^/]+\/index\.html|(marcas|ofertas|mais-vendidos|favoritos|avaliar)\/index\.html|404\.html|sitemap\.xml|robots\.txt)$/;
/** Do próprio mecanismo de publicação. */
export const MARCA = "_oficial.json";
/** Existem na versão oficial, mas não vão para o site. */
export const FORA_DO_SITE = /^(plataforma\/|docs\/|\.github\/|CLAUDE\.md$|ROTEIRO\.md$)/;

export const doCodigo = (f) => !DO_PAINEL.includes(f) && !FORA_DO_SITE.test(f) && !GERADAS.test(f) && f !== MARCA;
/** arquivo -> hash do conteúdo, direto do git (não depende de quebra de linha nem de data). */
export function arvore(repo, ref) {
  const t = execFileSync("git", ["-C", repo, "ls-tree", "-r", "-z", ref], { encoding: "utf8", maxBuffer: 64e6 });
  return new Map(t.split("\0").filter(Boolean).map((l) => { const [meta, f] = l.split("\t"); return [f, meta.split(" ")[2]]; }));
}
