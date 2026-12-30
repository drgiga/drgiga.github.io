// Amostra no Olist (API v2, só leitura): o cadastro de "Nunca compraram" ainda existe lá? O pedido dele vem com que campos?
// Só imprime contagens e nomes de CAMPOS. uso: node conferir/grupos-olist.mjs PASTA
import { readFileSync } from "node:fs";
const a = JSON.parse(readFileSync(process.argv[2] + "/amostra.json", "utf8")), n = {}, mais = (k) => (n[k] = (n[k] ?? 0) + 1);
const nm = (s) => String(s ?? "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();
const NADA = new Set([20, 32]); // 20 = a consulta não retornou registros; 32 = registro não localizado
async function v2(m, p) {
  await new Promise((ok) => setTimeout(ok, 5000)); // a loja usa o mesmo limite por minuto
  const r = await fetch(`https://api.tiny.com.br/api2/${m}.php`, { method: "POST", body: new URLSearchParams({ token: process.env.OLIST_TOKEN, formato: "json", ...p }) });
  const o = (await r.json().catch(() => null))?.retorno, cod = Number(o?.codigo_erro) || 0;
  if (r.ok && o && o.status !== "Erro") return o;
  if (o?.status === "Erro" && NADA.has(cod)) return { nada: cod };
  return { falhou: `não deu para perguntar (HTTP ${r.status}, erro ${cod || "sem código"})` }; // limite de consultas, token, queda: não conta como "não tem"
}
// cadastros com venda que não estão na nossa cópia: o que o Olist diz deles (sem nome nem número)
const fora = a.fora ?? [];
for (const c of fora) {
  const r = await v2("contato.obter", { id: c.id }), k = r.contato;
  console.log(`cadastro fora: ${c.vendas} venda(s), última em ${c.ultima}, mesmo nome em ${c.outro} cadastro(s) nosso(s):`, r.falhou ?? (k ? `existe, situação ${k.situacao}, tipos ${(k.tipos_contato ?? []).map((t) => t.tipo).join("/") || "nenhum"}, cpf ${k.cpf_cnpj ? "tem" : "não"}, celular ${k.celular || k.fone ? "tem" : "não"}, nome ${nm(k.nome) === nm(c.nome) ? "igual" : "diferente"}` : r.nada ? `NÃO existe mais (erro ${r.nada})` : "resposta sem cadastro"));
}
if (fora.length) process.exit(0); // com cadastro fora, a amostra abaixo não é o que interessa (e gasta o limite da loja)
for (const c of a.contatos) {
  const r = await v2("contato.obter", { id: c.id }), k = r.contato;
  mais(`cadastro: ${r.falhou ?? (k ? "existe, situação " + k.situacao + ", tipos " + (k.tipos_contato ?? []).map((t) => t.tipo).join("/") : r.nada ? `NÃO existe mais (erro ${r.nada})` : "resposta sem cadastro")}`);
  const q = await v2("pedidos.pesquisa", { cliente: c.nome }), l = (q.pedidos ?? []).map((x) => x.pedido).filter((x) => nm(x.nome) === nm(c.nome) && !/cancel/i.test(x.situacao));
  mais(`venda com esse nome no Olist: ${q.falhou ?? (l.length ? "TEM" : "não tem")} [aqui: ${c.causa}]`);
}
for (const id of a.pedidos) {
  const r = await v2("pedido.obter", { id }), c = r.pedido?.cliente;
  if (!c) { mais("pedido fora: " + (r.falhou ?? "o Olist não devolveu o pedido")); continue; }
  mais("pedido fora, campos do cliente preenchidos: " + (Object.keys(c).filter((k) => String(c[k] ?? "").trim()).join(",") || "nenhum"));
}
for (const [k, v] of Object.entries(n)) console.log(v, k);
