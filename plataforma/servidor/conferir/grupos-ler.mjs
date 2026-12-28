// Lê do banco real, só leitura, o que a aba Clientes usa e guarda na pasta dada (dado de cliente: nunca imprimir).
// uso: node conferir/grupos-ler.mjs PASTA
import { execFileSync } from "node:child_process";
import { mkdirSync, writeFileSync } from "node:fs";
const pasta = process.argv[2]; mkdirSync(pasta, { recursive: true });
const q = (sql) => {
  try { return JSON.parse(execFileSync("npx", ["wrangler", "d1", "execute", "drgiga", "--remote", "--json", "--command", sql], { encoding: "utf8", maxBuffer: 2e8, stdio: ["ignore", "pipe", "ignore"] }))[0].results; }
  catch { throw new Error("a leitura falhou: " + sql.slice(0, 60)); } // sem a resposta, que pode ter dado de cliente
};
const existem = new Set(q("SELECT name FROM sqlite_master WHERE type='table'").map((x) => x.name));
for (const t of ["olist_contatos", "olist_pedidos", "olist_pedido_origem", "clientes", "pedidos", "pedido_itens", "painel_estado", "config", "produtos", "variacoes"]) {
  if (!existem.has(t)) continue;
  const l = [];
  for (let ult = -1; ; ) { const p = q(`SELECT rowid AS _r, * FROM ${t} WHERE rowid>${ult} ORDER BY rowid LIMIT 1500`); l.push(...p.map(({ _r, ...x }) => x)); if (p.length < 1500) break; ult = p.at(-1)._r; }
  writeFileSync(`${pasta}/${t}.json`, JSON.stringify(l));
  console.log(t, l.length, "linhas");
}
