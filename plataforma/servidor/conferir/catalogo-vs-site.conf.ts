// Só para o workflow "conferir" (não entra no npm test): monta o dados.json que o banco de produção publicaria
// (a partir de um export do D1) e compara campo a campo com o site e com a base publicada. Imprime só dados públicos de
// catálogo (preço, promoção, sabores); custo, estoque do Olist e cupons não saem.
import { it } from "vitest";
import { readFileSync, existsSync, appendFileSync, writeFileSync } from "node:fs";
import { ambiente } from "../testes/ambiente";
import { exportar } from "../src/catalogo";
import { mesclar } from "../src/mesclar";

const IDS = (process.env.CONF_IDS || "").split(",").filter(Boolean).map(Number);
const curto = (v: unknown) => { const s = JSON.stringify(v); return s === undefined ? "∅" : s.length > 160 ? s.slice(0, 157) + "…" : s; };
const semSt = (p: any) => p && { ...p, st: undefined, v: Array.isArray(p.v) ? p.v.map((v: any) => ({ ...v, st: undefined })) : p.v };
function difs(a: any, b: any, cam = ""): string[] {
  if (JSON.stringify(a) === JSON.stringify(b)) return [];
  if (Array.isArray(a) && Array.isArray(b) && (cam === "v" || cam.endsWith(".v"))) {
    const out: string[] = [], la = new Map(a.map((x: any) => [x.l, x])), lb = new Map(b.map((x: any) => [x.l, x]));
    for (const k of new Set([...la.keys(), ...lb.keys()])) out.push(...difs(la.get(k), lb.get(k), `${cam}[${k}]`));
    if (!out.length) out.push(`${cam}: mesma lista em outra ordem`);
    return out;
  }
  if (a && b && typeof a === "object" && typeof b === "object" && !Array.isArray(a)) {
    const out: string[] = [];
    for (const k of new Set([...Object.keys(a), ...Object.keys(b)])) out.push(...difs(a[k], b[k], cam ? `${cam}.${k}` : k));
    if (!out.length) out.push(`${cam || "(objeto)"}: mesmas chaves em outra ordem`);
    return out;
  }
  return [`${cam}: banco=${curto(a)} | outro=${curto(b)}`];
}

const OUT = process.env.CONF_OUT || "/tmp/conferir-catalogo.txt";
const log = (...a: unknown[]) => appendFileSync(OUT, a.join(" ") + "\n");
it("banco x site x base", async () => {
  writeFileSync(OUT, "");
  const { env, fim } = await ambiente();
  for (const t of ["variacoes", "produtos", "categorias", "config"]) await env.DB.prepare(`DELETE FROM ${t}`).run();
  const sql = readFileSync(process.env.CONF_SQL!, "utf8");
  for (const s of sql.split(/;\n/).map((x) => x.trim()).filter((x) => /^INSERT/i.test(x))) await env.DB.prepare(s).run();
  const banco = await exportar(env);
  const site = JSON.parse(readFileSync(process.env.CONF_SITE!, "utf8"));
  const base = existsSync(process.env.CONF_BASE || "") ? JSON.parse(readFileSync(process.env.CONF_BASE!, "utf8")) : null;
  const M = (d: any) => new Map((d?.produtos ?? []).map((p: any) => [p.id, p]));
  const B = M(banco), S = M(site), X = M(base);
  log(`produtos: banco ${B.size}, site ${S.size}, base ${base ? X.size : "não lida"}`);
  const todos = [...new Set([...B.keys(), ...S.keys()])] as number[];
  const diferentes = todos.filter((id) => JSON.stringify(semSt(B.get(id))) !== JSON.stringify(semSt(S.get(id))));
  log(`produtos em que banco ≠ site (sem estoque): ${diferentes.length}: ${diferentes.join(", ")}`);
  if (base) log(`base = site? ${JSON.stringify(base.produtos?.map(semSt)) === JSON.stringify(site.produtos?.map(semSt)) ? "sim (produtos)" : "não"}`);
  if (base) { const r = mesclar(base, site, banco, { estoqueDoOutro: false }); const cp = r.conflitos.filter((c) => c.startsWith("produto")); log(`mescla com o código desta versão: ${cp.length} conflitos de produto${cp.length ? ": " + cp.join(", ") : ""}`);
    const mud = (r.dados.produtos ?? []).filter((p: any) => JSON.stringify(semSt(p)) !== JSON.stringify(semSt(S.get(p.id))));
    const campos = new Map<string, number>(); for (const p of mud) for (const d of difs(semSt(S.get(p.id)), semSt(p))) { const k = d.split(":")[0].replace(/\[[^\]]*\]/g, "[]"); campos.set(k, (campos.get(k) ?? 0) + 1); }
    log(`publicar completo mudaria ${mud.length} produtos no site; campos: ${[...campos].map(([k, n]) => k + " x" + n).join(", ")}`); }
  for (const id of [...new Set([...IDS])]) {
    const b = semSt(B.get(id)), s = semSt(S.get(id));
    log(`--- produto ${id} ${s?.sku ?? b?.sku ?? ""} ${String(s?.n ?? b?.n ?? "").slice(0, 50)}`);
    const d = difs(b, s); log(d.length ? "  banco x site:\n    " + d.join("\n    ") : "  banco = site");
    if (base) { const d2 = difs(semSt(X.get(id)), s); log(d2.length ? "  base x site:\n    " + d2.join("\n    ").replace(/banco=/g, "base=") : "  base = site"); }
  }
  await fim();
}, 120_000);
