// Volta do pagamento online sem pagar (25/12): o pedido online reserva o estoque por 60 min, e o estoque ao vivo já
// desconta essa reserva. A loja soma de volta o que o PRÓPRIO cliente reservou, para ele não ver "Acabou" por causa do
// próprio pedido. Passados 60 min, ou de outro aparelho, vale o estoque do servidor.
// Uso: servidor na raiz (porta 8080), [ROOT=<a mesma pasta servida>] node reserva-propria.cjs
const { chromium, devices } = require("playwright");
const fs = require("fs"), path = require("path");
const BASE = process.env.BASE || "http://localhost:8080";
const ROOT = process.env.ROOT || path.resolve(__dirname, "../../..");
const dados = JSON.parse(fs.readFileSync(path.join(ROOT, "dados.json"), "utf8"));
const pastas = fs.readdirSync(path.join(ROOT, "produto"));
const slugDe = (p) => pastas.find((d) => d.endsWith("-" + String(p.sku).toLowerCase()));
const prod = dados.produtos.find((p) => p.at !== false && Array.isArray(p.v) && p.v.length >= 2 && p.v.every((v) => v.st > 0) && slugDe(p));
(async () => {
  if (!prod) { console.log("FALHA sem produto de teste"); process.exit(1); }
  const b = await chromium.launch();
  // o servidor diz: todos os sabores zerados (o último foi reservado)
  const zerado = { ativo: true, p: { [prod.id]: { st: 0, v: Object.fromEntries(prod.v.map((v) => [v.l, 0])) } } };
  const rodar = async (guardado) => {
    const ctx = await b.newContext({ ...devices["iPhone 13"], deviceScaleFactor: 1 });
    await ctx.route((u) => /viacep|brasilapi|google\./.test(u.hostname), (r) => r.abort());
    await ctx.route((u) => /workers\.dev$/.test(u.hostname), (r) =>
      r.request().url().endsWith("/api/estoque")
        ? r.fulfill({ status: 200, contentType: "application/json", headers: { "Access-Control-Allow-Origin": "*" }, body: JSON.stringify(zerado) }).catch(() => {})
        : r.fulfill({ status: 200, body: "{}", headers: { "Access-Control-Allow-Origin": "*" } }));
    if (guardado) await ctx.addInitScript((g) => localStorage.setItem("drgiga-pagamento", JSON.stringify(g)), guardado);
    const p = await ctx.newPage(); const erros = []; p.on("pageerror", (e) => erros.push(e.message));
    await p.goto(`${BASE}/produto/${slugDe(prod)}/`); await p.waitForTimeout(1500);
    await p.locator("main").first().waitFor();
    const txt = await p.locator("main").innerText();
    await ctx.close();
    return { esgotado: /esgotad|avise-me/i.test(txt), erros };
  };
  const itens = prod.v.map((v) => ({ productId: prod.id, flavor: v.l, qty: 1 }));
  const base = { id: "DG9999", c: "x", forma: "cartao", totalCents: 1000, waUrl: "" };
  const res = [];
  const outro = await rodar(null);
  res.push([outro.esgotado, "outro aparelho: vê esgotado (estoque do servidor)", outro]);
  const meu = await rodar({ ...base, em: Date.now(), itens });
  res.push([!meu.esgotado, "quem reservou e voltou sem pagar: não vê \"Acabou\" pelo próprio pedido", meu]);
  const velho = await rodar({ ...base, em: Date.now() - 61 * 60_000, itens });
  res.push([velho.esgotado, "depois de 60 min a reserva acabou: vale o servidor", velho]);
  const teste = await rodar({ ...base, em: Date.now() });
  res.push([teste.esgotado, "pedido da página de teste (sem itens guardados) não soma nada", teste]);
  for (const r of [outro, meu, velho, teste]) if (r.erros.length) res.push([false, "erro de JavaScript", r.erros]);
  await b.close();
  for (const [ok, n, d] of res) console.log(ok ? "ok   " : "FALHA", n, JSON.stringify(d));
  process.exit(res.every((r) => r[0]) ? 0 : 1);
})();
