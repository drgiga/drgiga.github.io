// Conferência dos códigos de barras (23/12): quais itens da loja estão sem código, com código inválido ou repetido.
// Só leitura e só catálogo. Uso: node conferir/codigos-barras.mjs codigos.json  (saída de `wrangler d1 execute --json`)
import { readFileSync } from "node:fs";
const L = JSON.parse(readFileSync(process.argv[2], "utf8"))[0].results;
const valido = (c) => { if (!/^(\d{8}|\d{12,14})$/.test(c)) return false; const d = [...c].map(Number), v = d.pop(); return (10 - (d.reverse().reduce((a, x, i) => a + x * (i % 2 ? 1 : 3), 0) % 10)) % 10 === v; };
const norm = (c) => c.replace(/^0+/, "");
const linha = (x) => [x.sku, x.nome, x.rotulo || "-", x.ean || "(sem)", "olist " + (x.gtin || "(sem)"), "est " + (x.estoque ?? "?")].join(" | ");
const sem = L.filter((x) => !x.ean), ruim = L.filter((x) => x.ean && !valido(x.ean)), por = {};
for (const x of L) if (x.ean) (por[norm(x.ean)] ??= []).push(x);
const rep = Object.entries(por).filter(([, v]) => v.length > 1);
const dif = L.filter((x) => (x.gtin || "") !== (x.ean || ""));
console.log("itens da loja", L.length, "| sem código", sem.length, "| inválido", ruim.length, "| códigos repetidos", rep.length, "| painel diferente do Olist", dif.length);
for (const [t, l] of [["SEM CÓDIGO", sem], ["CÓDIGO INVÁLIDO", ruim], ["DIFERENTE DO OLIST", dif]]) { console.log("--- " + t); for (const x of l) console.log(linha(x)); }
console.log("--- REPETIDO"); for (const [c, v] of rep) { console.log(c); for (const x of v) console.log("   " + linha(x)); }
