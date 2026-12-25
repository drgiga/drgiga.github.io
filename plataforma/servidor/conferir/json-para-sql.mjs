// Só para o workflow "conferir": transforma o resultado JSON do "wrangler d1 execute" em INSERTs (um por linha).
import { readFileSync } from "node:fs";
const [arq, tabela] = process.argv.slice(2);
const lin = JSON.parse(readFileSync(arq, "utf8"))[0].results;
const q = (v) => v === null ? "NULL" : typeof v === "number" ? String(v) : "'" + String(v).replace(/'/g, "''").replace(/\n/g, "' || char(10) || '") + "'";
for (const r of lin) { const ks = Object.keys(r); console.log(`INSERT INTO "${tabela}" (${ks.map((k) => `"${k}"`).join(",")}) VALUES(${ks.map((k) => q(r[k])).join(",")});`); }
