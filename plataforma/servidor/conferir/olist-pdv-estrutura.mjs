// Só para o workflow "conferir" (só leitura): descobre o formato das vendas do PDV na API v2 (a documentação não traz).
// Imprime SÓ nomes de campos e tipos, quantidades e situação; nunca nome, telefone, valor ou documento de cliente.
const TK = process.env.OLIST_TOKEN; if (!TK) { console.log("sem OLIST_TOKEN"); process.exit(0); }
const v2 = async (m, p) => { const b = new URLSearchParams({ token: TK, formato: "json", ...p }); const r = await (await fetch(`https://api.tiny.com.br/api2/${m}.php`, { method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" }, body: b })).json(); return r.retorno; };
const forma = (x, d = 0) => Array.isArray(x) ? `[${x.length ? forma(x[0], d + 1) : ""}]` : x && typeof x === "object" && d < 6 ? `{${Object.entries(x).map(([k, v]) => `${k}:${forma(v, d + 1)}`).join(", ")}}` : typeof x;
const hoje = new Date(Date.now() - 3 * 3600e3).toISOString().slice(0, 10).split("-").reverse().join("/");
const r = await v2("pdv.pedidos.pesquisa", { data_inicial: process.env.DESDE || hoje, data_final: hoje });
console.log("pdv.pedidos.pesquisa", hoje, "->", r?.status, "| páginas", r?.numero_paginas, "| erro", JSON.stringify(r?.erros ?? r?.codigo_erro ?? "").slice(0, 200));
console.log("forma da resposta:", forma(r));
const lista = r?.pedidos ?? r?.registros ?? [];
console.log("quantos:", lista.length);
const um = lista[0]?.pedido ?? lista[0];
const sit = {}; for (const p of lista) { const x = p.pedido ?? p; const s = x.situacao ?? x.status ?? "?"; sit[s] = (sit[s] ?? 0) + 1; }
console.log("situações:", JSON.stringify(sit));
if (um?.id) {
  await new Promise((s) => setTimeout(s, 2500));
  const o = await v2("pdv.pedido.obter", { id: String(um.id) });
  console.log("pdv.pedido.obter ->", o?.status, JSON.stringify(o?.erros ?? "").slice(0, 200));
  console.log("forma do pedido:", forma(o));
}
