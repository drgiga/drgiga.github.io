// Conta as vendas do Olist dos últimos 60 dias por marketplace, com a mesma regra do painel. Só leitura; imprime só canal e contagens.
// uso: node conferir/marketplace.mjs regra.mjs   (regra.mjs = src/olist-v2-clientes.ts empacotado pelo esbuild)
import { execFileSync } from "node:child_process";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
const { marketplaceDaVenda } = await import(pathToFileURL(resolve(process.argv[2])));
const sql = "SELECT o.canal, g.origem, g.ecommerce, o.situacao LIKE 'Cancel%' AS canc, COUNT(*) AS n FROM olist_pedidos o LEFT JOIN olist_pedido_origem g ON g.olist_id=o.olist_id WHERE o.data >= date('now','-60 days') GROUP BY 1,2,3,4";
let r;
try { r = JSON.parse(execFileSync("npx", ["wrangler", "d1", "execute", "drgiga", "--remote", "--json", "--command", sql], { encoding: "utf8", maxBuffer: 1e8, stdio: ["ignore", "pipe", "ignore"] }))[0].results; }
catch { console.log("a leitura falhou"); process.exit(1); } // sem a resposta, que tem número de venda
const m = new Map();
for (const x of r) {
  const canal = String(x.canal ?? "").trim(), mk = x.origem === 1 ? "" : marketplaceDaVenda(x.canal, x.ecommerce);
  const k = [canal || "(sem canal)", x.origem === 1 ? "balcão" : x.origem === 0 ? "pedido" : "origem não lida", mk ? `${mk}, ${canal ? "pelo canal" : "pelo formato"}` : "da loja", !mk && !canal && x.ecommerce ? "tem nº de e-commerce" : ""].join(" | ");
  const a = m.get(k) ?? { vendas: 0, canceladas: 0 }; a.vendas += x.n; if (x.canc) a.canceladas += x.n; m.set(k, a);
}
for (const [k, a] of [...m].sort((a, b) => b[1].vendas - a[1].vendas)) console.log(k, "| vendas:", a.vendas, "| canceladas:", a.canceladas);
