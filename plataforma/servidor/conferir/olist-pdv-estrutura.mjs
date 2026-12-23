// Só para o workflow "conferir" (só leitura): descobre o formato das vendas do PDV na API v2 (a documentação não traz).
// Imprime SÓ nomes de campos e tipos, quantidades e situação; nunca nome, telefone, valor ou documento de cliente.
const TK = process.env.OLIST_TOKEN; if (!TK) { console.log("sem OLIST_TOKEN"); process.exit(0); }
const v2 = async (m, p, base = "https://api.tiny.com.br/api2/") => { const b = new URLSearchParams({ token: TK, formato: "json", ...p }); const t = await (await fetch(`${base}${m}.php`, { method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" }, body: b })).text(); try { return JSON.parse(t).retorno; } catch { return { status: "não-JSON", erros: t.slice(0, 80) }; } };
const hoje0 = new Date(Date.now() - 3 * 3600e3).toISOString().slice(0, 10).split("-").reverse().join("/");
for (const [m, base] of [["pdv.pedidos.pesquisa"], ["pdv.pedidos.pesquisar"], ["pdv.pesquisa.pedidos"], ["pedidos.pdv.pesquisa"], ["pedidos.pesquisa", "https://api.tiny.com.br/api2/pdv/"], ["pdv.pedido.obter"]]) {
  const r = await v2(m, { data_inicial: hoje0, data_final: hoje0, dataInicial: hoje0, dataFinal: hoje0, id: "1" }, base);
  console.log("tentativa", base ?? "api2/", m, "->", r?.status, JSON.stringify(r?.erros ?? r?.codigo_erro ?? "").slice(0, 160), "| chaves", Object.keys(r ?? {}).join(","));
  await new Promise((s) => setTimeout(s, 2200));
}
// pedidos.pesquisa normal de hoje: o PDV aparece aqui? (só contagens e campos)
{ const r = await v2("pedidos.pesquisa", { dataInicial: hoje0, dataFinal: hoje0 }); const l = r?.pedidos ?? []; console.log("pedidos.pesquisa hoje ->", r?.status, "qtd", l.length, "| campos", Object.keys(l[0]?.pedido ?? {}).join(","), "| situações", JSON.stringify(l.reduce((a, { pedido: x }) => (a[x.situacao] = (a[x.situacao] ?? 0) + 1, a), {}))); await new Promise((s) => setTimeout(s, 2200)); }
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
