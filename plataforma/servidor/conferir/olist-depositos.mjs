// Só para o workflow "conferir" (só leitura no Olist): saldo por depósito de todos os itens, para ver se o número que a
// loja usa (saldo total - reservado) soma depósito ou empresa que não é o físico da loja. Imprime código, nome e quantidades.
import { readFileSync } from "node:fs";
const TK = process.env.OLIST_TOKEN; if (!TK) { console.log("sem OLIST_TOKEN"); process.exit(0); }
const v2 = async (m, p) => { const b = new URLSearchParams({ token: TK, formato: "json", ...p }); const r = await (await fetch(`https://api.tiny.com.br/api2/${m}.php`, { method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" }, body: b })).json(); return r.retorno; };
const itens = []; let pg = 1, total = 1;
do {
  const r = await v2("lista.atualizacoes.estoque", { dataAlteracao: process.env.DESDE || "22/12/2026 00:00:00", pagina: pg });
  if (r.status !== "OK") { console.log("Olist:", r.status, JSON.stringify(r.erros ?? r.codigo_erro ?? "").slice(0, 200)); break; }
  if (pg === 1) console.log("resposta crua (início):", JSON.stringify(r).slice(0, 700));
  total = Number(r.numero_paginas ?? 1); for (const { produto } of r.produtos ?? []) itens.push(produto); pg++;
  await new Promise((s) => setTimeout(s, 2500));
} while (pg <= total);
console.log(`itens lidos: ${itens.length} (${total} páginas)`);
if (itens[0]) console.log("campos de um item:", Object.keys(itens[0]).join(","), "| campos de um depósito:", Object.keys(itens.find((i) => i.depositos?.length)?.depositos?.[0]?.deposito ?? {}).join(","));
for (const [m, p] of [["lista.atualizacoes.estoque", { dataAlteracao: "22/12/2026" }], ["lista.atualizacoes.estoque", { dataAlteracao: "22/12/2026 12:00:00" }], ["lista.atualizacoes.produtos", { dataAlteracao: "22/12/2026 12:00:00" }]]) { const r = await v2(m, p); console.log(m, JSON.stringify(p), "->", r.status, "páginas", r.numero_paginas, "itens", (r.produtos ?? []).length, JSON.stringify(r.erros ?? "").slice(0, 150), (r.produtos ?? []).slice(0, 15).map(({ produto: x }) => x.codigo + ":" + x.saldo).join(" ")); await new Promise((s) => setTimeout(s, 2500)); }
const ob = await v2("produto.obter.estoque", { id: "924823748" });
console.log("--- produto.obter.estoque DRG01:", ob.status, JSON.stringify(ob.produto ?? ob.erros ?? "").slice(0, 900));
console.log("--- atualizações de hoje (código: saldo/reservado):", itens.map((i) => `${i.codigo}:${i.saldo}/${i.saldoReservado}@${i.data_alteracao ?? i.dataAlteracao ?? ""}`).join(" ").slice(0, 3000));
const deps = new Map();
for (const i of itens) for (const { deposito: d } of i.depositos ?? []) { const k = `${d.nome} | empresa=${d.empresa ?? "-"} | desconsiderar=${d.desconsiderar ?? "-"}`; const x = deps.get(k) ?? { itens: 0, comSaldo: 0, soma: 0 }; x.itens++; if (Number(d.saldo)) x.comSaldo++; x.soma += Number(d.saldo) || 0; deps.set(k, x); }
console.log("--- depósitos"); for (const [k, x] of deps) console.log(`${k}: ${x.itens} itens, ${x.comSaldo} com saldo, soma ${x.soma}`);
const show = (i) => `${i.codigo} | ${String(i.nome).slice(0, 60)} | saldo ${i.saldo} | reservado ${i.saldoReservado} | ${(i.depositos ?? []).map(({ deposito: d }) => `${d.nome}${d.desconsiderar === "S" ? "(desc.)" : ""}${d.empresa ? "@" + d.empresa : ""}=${d.saldo}`).join("; ")}`;
console.log("--- DRG01"); itens.filter((i) => String(i.codigo).startsWith("DRG01")).forEach((i) => console.log(show(i)));
const nDeps = new Set(); for (const i of itens) for (const { deposito: d } of i.depositos ?? []) nDeps.add(d.nome);
// itens em que o saldo total difere do saldo de cada depósito sozinho (ou seja, há saldo fora de um único depósito)
const dif = itens.filter((i) => (i.depositos ?? []).filter(({ deposito: d }) => Number(d.saldo)).length > 1 || (i.depositos ?? []).some(({ deposito: d }) => d.desconsiderar === "S" && Number(d.saldo)) || ((i.depositos ?? []).length && Math.abs((i.depositos ?? []).reduce((s, { deposito: d }) => s + (d.desconsiderar === "S" ? 0 : Number(d.saldo) || 0), 0) - Number(i.saldo)) > 0.001));
console.log(`--- itens com saldo em mais de um depósito, em depósito desconsiderado, ou saldo total ≠ soma: ${dif.length}`);
dif.forEach((i) => console.log(show(i)));
