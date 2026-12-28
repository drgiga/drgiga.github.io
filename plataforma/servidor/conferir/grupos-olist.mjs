// Amostra no Olist (API v2, só leitura): o cadastro de "Nunca compraram" ainda existe lá? O pedido dele vem com que campos?
// Só imprime contagens e nomes de CAMPOS. uso: node conferir/grupos-olist.mjs PASTA
import { readFileSync } from "node:fs";
const a = JSON.parse(readFileSync(process.argv[2] + "/amostra.json", "utf8")), n = {}, mais = (k) => (n[k] = (n[k] ?? 0) + 1);
const nm = (s) => String(s ?? "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();
async function v2(m, p) {
  await new Promise((ok) => setTimeout(ok, 5000)); // a loja usa o mesmo limite por minuto
  const r = await fetch(`https://api.tiny.com.br/api2/${m}.php`, { method: "POST", body: new URLSearchParams({ token: process.env.OLIST_TOKEN, formato: "json", ...p }) });
  return (await r.json().catch(() => ({})))?.retorno ?? {};
}
for (const c of a.contatos) {
  const r = await v2("contato.obter", { id: c.id }), k = r.contato;
  mais(`cadastro: ${k ? "existe, situação " + k.situacao + ", tipos " + (k.tipos_contato ?? []).map((t) => t.tipo).join("/") : "NÃO existe mais (erro " + r.codigo_erro + ")"}`);
  const q = await v2("pedidos.pesquisa", { cliente: c.nome }), l = (q.pedidos ?? []).map((x) => x.pedido).filter((x) => nm(x.nome) === nm(c.nome) && !/cancel/i.test(x.situacao));
  mais(`no Olist, ${l.length ? "TEM" : "não tem"} venda com esse nome [aqui: ${c.causa}]`);
}
for (const id of a.pedidos) {
  const c = (await v2("pedido.obter", { id })).pedido?.cliente ?? {};
  mais("pedido fora, campos do cliente preenchidos: " + (Object.keys(c).filter((k) => String(c[k] ?? "").trim()).join(",") || "nenhum"));
}
for (const [k, v] of Object.entries(n)) console.log(v, k);
