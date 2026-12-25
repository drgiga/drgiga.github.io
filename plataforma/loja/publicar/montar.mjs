// Monta a publicação: código da versão oficial por cima do que está no ar, sem tocar no que é do painel.
// Uso: node montar.mjs <repositório na versão oficial> <cópia da branch do Pages>
// Só mexe na pasta do segundo argumento; quem grava no GitHub é o workflow loja-publicar.yml, depois dos testes.
import { execFileSync } from "node:child_process";
import { copyFileSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { arvore, doCodigo, FOTOS, MARCA } from "./regras.mjs";

const [oficial, noAr] = process.argv.slice(2).map((p) => resolve(p));
if (!oficial || !noAr) throw new Error("uso: montar.mjs <oficial> <no-ar>");
const git = (repo, ...a) => execFileSync("git", ["-C", repo, ...a], { encoding: "utf8", maxBuffer: 64e6 }).trim();
if (git(oficial, "status", "--porcelain", "--untracked-files=no")) throw new Error("a versão oficial tem mudança não gravada (commit antes)");
// rodar de novo um workflow antigo não pode devolver a loja a uma versão velha (para voltar atrás: git revert na oficial)
if (existsSync(join(noAr, MARCA))) {
  const doAr = JSON.parse(readFileSync(join(noAr, MARCA), "utf8")).commit;
  try { execFileSync("git", ["-C", oficial, "merge-base", "--is-ancestor", doAr, "HEAD"], { stdio: "ignore" }); }
  catch { console.error(`o site está na versão oficial ${String(doAr).slice(0, 8)}, que não faz parte da que você quer publicar: publicação recusada`); process.exit(1); }
}
const A = arvore(oficial, "HEAD"), B = arvore(noAr, "HEAD");
let copiados = 0, tirados = 0;
for (const [f, h] of A) if (doCodigo(f) && B.get(f) !== h) { mkdirSync(dirname(join(noAr, f)), { recursive: true }); copyFileSync(join(oficial, f), join(noAr, f)); copiados++; }
for (const f of B.keys()) if (doCodigo(f) && !A.has(f) && !FOTOS.test(f)) { rmSync(join(noAr, f)); tirados++; console.log("tirado do site:", f); }
execFileSync("node", [join(oficial, "_ferramentas/gerar-paginas.mjs")], { env: { ...process.env, RAIZ_SITE: noAr }, stdio: "inherit" });
// a data do sitemap muda todo dia: se só ela mudou, não é mudança
const semData = (t) => t.replace(/<lastmod>[^<]*<\/lastmod>/g, "");
if (B.has("sitemap.xml") && semData(readFileSync(join(noAr, "sitemap.xml"), "utf8")) === semData(git(noAr, "show", "HEAD:sitemap.xml") + "\n")) git(noAr, "checkout", "HEAD", "--", "sitemap.xml");
const mudou = git(noAr, "status", "--porcelain");
if (mudou) writeFileSync(join(noAr, MARCA), JSON.stringify({ commit: git(oficial, "rev-parse", "HEAD") }) + "\n");
console.log(mudou ? `${copiados} arquivo(s) de código, ${tirados} tirado(s), ${mudou.split("\n").length} mudança(s) no total` : "nada mudou no site");
