// Transforma uma cópia de segurança (.gz, src/copia.ts) em SQL para montar um banco NOVO e vazio. Nunca usar por cima do banco real.
//   node restaurar-copia.mjs copia-2026-12-24.gz saida.sql
//   npx wrangler d1 create drgiga-restaurado && npx wrangler d1 execute drgiga-restaurado --remote --file saida.sql
// Depois: apontar o wrangler.toml para o banco novo, conferir as contagens, pôr de volta os ajustes do KV (saida.sql.kv.json),
// refazer a senha do dono em /instalar, os PINs dos parceiros e a conexão do Olist (não vão na cópia).
// Os dois arquivos gerados têm dado de cliente: não gravar no repositório e apagar no fim.
import { readFileSync, writeFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import { pathToFileURL } from "node:url";

const PEDACO = 20_000; // letras; o D1 aceita comandos de até 100 KB
const id = (s) => `"${s.replace(/"/g, '""')}"`;
const texto = (s) => "'" + s.replace(/'/g, "''").replace(/\0/g, "'||char(0)||'") + "'";
const valor = (v) => v === null ? "NULL" : typeof v === "number" ? String(v) : typeof v === "string" ? texto(v) : (() => { throw new Error("Tipo de dado inesperado na cópia"); })();

export function copiaParaSql(gz) {
  const linhas = gunzipSync(gz).toString("utf8").trimEnd().split("\n").map((l) => JSON.parse(l));
  if (linhas[0]?.formato !== "drgiga-copia-1") throw new Error("Este arquivo não é uma cópia de segurança deste sistema");
  const fim = linhas.at(-1);
  if (!fim?.fim) throw new Error("Cópia incompleta: falta a contagem final");
  const tabelas = [], indices = [], dados = {}, kv = {}, conta = {};
  for (const l of linhas.slice(1, -1)) {
    if (l.esquema) (l.esquema === "table" ? tabelas : indices).push(l);
    else if (l.kv) kv[l.kv] = l.v;
    else {
      conta[l.t] = (conta[l.t] ?? 0) + 1;
      const longos = [], v = { ...l.v };
      for (const k in v) if (typeof v[k] === "string" && v[k].length > PEDACO) { const p = [...v[k]]; v[k] = p.slice(0, PEDACO).join(""); for (let i = PEDACO; i < p.length; i += PEDACO) longos.push([k, p.slice(i, i + PEDACO).join("")]); }
      const ks = Object.keys(v), s = (dados[l.t] ??= []);
      s.push(`INSERT INTO ${id(l.t)} (rowid,${ks.map(id).join(",")}) VALUES (${[l.n, ...ks.map((k) => v[k])].map(valor).join(",")});`);
      for (const [k, p] of longos) s.push(`UPDATE ${id(l.t)} SET ${id(k)}=${id(k)}||${texto(p)} WHERE rowid=${l.n};`);
    }
  }
  for (const [t, n] of Object.entries(fim.fim)) if ((conta[t] ?? 0) !== n) throw new Error(`Cópia com falha: ${t} tem ${conta[t] ?? 0} de ${n} registros`);
  if (Object.keys(kv).length !== fim.kv) throw new Error("Cópia com falha nos ajustes");
  // na ordem em que as tabelas nasceram: quem é citado vem antes de quem cita
  const ordem = tabelas.map((x) => /^CREATE TABLE (?:IF NOT EXISTS )?["`[]?([^"`\](\s]+)/i.exec(x.sql)[1]);
  const sobra = Object.keys(dados).filter((t) => !ordem.includes(t));
  if (sobra.length) throw new Error("Tabela sem estrutura na cópia: " + sobra.join(", "));
  const sql = ["PRAGMA defer_foreign_keys=TRUE;", ...tabelas.map((x) => x.sql + ";"), ...ordem.flatMap((t) => dados[t] ?? []), ...indices.map((x) => x.sql + ";")].join("\n") + "\n";
  return { sql, kv, conta: fim.fim, em: linhas[0].em };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [de, para] = process.argv.slice(2);
  if (!de || !para) { console.error("Uso: node restaurar-copia.mjs copia.gz saida.sql"); process.exit(1); }
  const r = copiaParaSql(readFileSync(de));
  writeFileSync(para, r.sql, { mode: 0o600 });
  writeFileSync(para + ".kv.json", JSON.stringify(r.kv, null, 1), { mode: 0o600 });
  console.log("Cópia de", r.em); console.table(r.conta);
}
