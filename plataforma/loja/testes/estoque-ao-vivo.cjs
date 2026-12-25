// Estoque ao vivo (22/12): com o painel dono do estoque, a loja usa o estoque do servidor por cima do dados.json;
// sem resposta (ou demorando), fica o dados.json. Uso: servidor na raiz (porta 8080), node estoque-ao-vivo.cjs
const { chromium, devices } = require("playwright");
const fs = require("fs"), path = require("path");
const BASE = process.env.BASE || "http://localhost:8080";
const dados = JSON.parse(fs.readFileSync(path.resolve(__dirname, "../../../dados.json"), "utf8"));
const pastas = fs.readdirSync(path.resolve(__dirname, "../../../produto"));
const slugDe = (p) => pastas.find((d) => d.endsWith("-" + String(p.sku).toLowerCase()));
const prod = dados.produtos.find((p) => p.at !== false && Array.isArray(p.v) && p.v.length >= 2 && p.v.every((v) => v.st > 0) && slugDe(p));
(async () => {
  if (!prod) { console.log("FALHA sem produto de teste"); process.exit(1); }
  const b = await chromium.launch();
  const rodar = async (resposta, atraso = 0) => {
    const ctx = await b.newContext({ ...devices["iPhone 13"], deviceScaleFactor: 1 });
    await ctx.route((u) => /viacep|brasilapi|google\./.test(u.hostname), (r) => r.abort());
    let pedidos = 0;
    await ctx.route((u) => /workers\.dev$/.test(u.hostname), async (r) => {
      if (r.request().url().endsWith("/api/estoque")) { pedidos++; if (atraso) await new Promise((ok) => setTimeout(ok, atraso)); return r.fulfill({ status: 200, contentType: "application/json", headers: { "Access-Control-Allow-Origin": "*" }, body: JSON.stringify(resposta) }).catch(() => {}); }
      r.fulfill({ status: 200, body: "{}", headers: { "Access-Control-Allow-Origin": "*" } });
    });
    const p = await ctx.newPage(); const erros = []; p.on("pageerror", (e) => erros.push(e.message));
    const t0 = Date.now();
    await p.goto(`${BASE}/produto/${slugDe(prod)}/`); await p.waitForTimeout(1500);
    await p.locator("main").first().waitFor();
    const txt = await p.locator("main").innerText();
    const ms = Date.now() - t0;
    await ctx.close();
    return { esgotado: /esgotad|avise-me/i.test(txt), pedidos, ms, erros };
  };
  const res = [];
  const sem = await rodar({ ativo: false });
  res.push([!sem.esgotado && sem.pedidos === 1, "painel não é dono: estoque do dados.json", sem]);
  const zerado = { ativo: true, p: { [prod.id]: { st: 0, v: Object.fromEntries(prod.v.map((v) => [v.l, 0])) } } };
  const vivo = await rodar(zerado);
  res.push([vivo.esgotado, "painel dono e zerou: loja mostra esgotado na hora", vivo]);
  const lento = await rodar(zerado, 5000);
  res.push([!lento.esgotado && lento.ms < 6000, "servidor lento (5 s): loja abre com o dados.json, sem esperar", lento]);
  for (const r of [sem, vivo, lento]) if (r.erros.length) res.push([false, "erro de JavaScript", r.erros]);
  await b.close();
  for (const [ok, n, d] of res) console.log(ok ? "ok   " : "FALHA", n, JSON.stringify(d));
  process.exit(res.every((r) => r[0]) ? 0 : 1);
})();
