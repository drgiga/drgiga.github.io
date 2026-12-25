// A trava: o que está na branch do Pages é mesmo uma versão oficial, mais os dados do painel?
// Uso: node conferir.mjs <repositório com a versão oficial (histórico completo)> <cópia da branch do Pages> [ref da oficial]
// Reprova: código que não veio da versão oficial, página gerada de outro index.html, dados.json quebrado.
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { arvore, doCodigo, DO_PAINEL, FOTOS, GERADAS, MARCA } from "./regras.mjs";

const oficial = resolve(process.argv[2]), noAr = resolve(process.argv[3]), REF = process.argv[4] ?? "origin/oficial";
const prob = [], le = (f) => readFileSync(join(noAr, f), "utf8");
let commit = "";
try { commit = JSON.parse(le(MARCA)).commit; } catch { prob.push(`${MARCA} não existe ou está quebrado: não dá para saber de qual versão oficial veio`); }
if (commit && !/^[0-9a-f]{40}$/.test(commit)) { prob.push(`${MARCA}: commit inválido`); commit = ""; }
if (commit) try { execFileSync("git", ["-C", oficial, "merge-base", "--is-ancestor", commit, REF], { stdio: "ignore" }); } catch { prob.push(`o commit ${commit.slice(0, 8)} não faz parte da versão oficial`); commit = ""; }
if (commit) {
  const A = arvore(oficial, commit), B = arvore(noAr, "HEAD");
  for (const [f, h] of A) if (doCodigo(f)) { if (!B.has(f)) prob.push(`falta ${f}`); else if (B.get(f) !== h) prob.push(`${f} é diferente da versão oficial`); }
  for (const f of B.keys()) if (doCodigo(f) && !A.has(f) && !FOTOS.test(f)) prob.push(`${f} não existe na versão oficial`);
  // páginas de produto/categoria: tirando o começo próprio de cada uma (título, descrição, endereço), têm que ser o index.html
  const miolo = (h) => h.replace(/<title>[^<]*<\/title>/, "").replace(/<(meta (name|property)="(description|robots|og:[a-z:]+)"|link rel="canonical")[^>]*>\n?/g, "");
  const base = miolo(le("index.html"));
  let n = 0;
  for (const f of B.keys()) if (GERADAS.test(f) && f.endsWith(".html")) { n++; if (miolo(le(f)) !== base) prob.push(`${f} não foi gerada do index.html oficial`); }
  if (n < 50) prob.push(`só ${n} páginas geradas (esperado: uma por produto e categoria)`);
}
for (const f of B_dados()) prob.push(f);
function B_dados() {
  const p = [];
  let d; try { d = JSON.parse(le(DO_PAINEL[0])); } catch (e) { return [`dados.json não abre: ${e.message}`]; }
  const ativos = (d.produtos ?? []).filter((x) => x.at !== false);
  if (ativos.length < 50) p.push(`dados.json com só ${ativos.length} produtos ativos`);
  for (const x of ativos) if (!Number.isInteger(x.pr) || x.pr <= 0) p.push(`${x.sku ?? x.id}: preço inválido (${x.pr})`);
  if (!d.config || !Array.isArray(d.config.categorias)) p.push("dados.json sem a configuração da loja");
  return p;
}
if (prob.length) { for (const m of prob.slice(0, 40)) console.log(process.env.GITHUB_ACTIONS ? `::error::${m}` : `REPROVADO  ${m}`); console.log(`${prob.length} problema(s): NÃO vai ao ar`); process.exit(1); }
console.log(`ok: código igual à versão oficial ${commit.slice(0, 8)}, dados do painel válidos`);
