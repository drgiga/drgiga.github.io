// Estoque conferido antes do envio (24/12): acabou enquanto o cliente comprava → a loja avisa, segura o envio e ajusta o pedido.
// Sem resposta do painel, desligado no painel ou painel que não cuida do estoque: o pedido segue normal.
// Uso: ROOT=<cópia do site com o app.js novo> [FOTO=<pasta>] node estoque-no-envio.cjs. O servidor real nunca é chamado.
const { chromium, devices } = require("playwright");
const http = require("http"), fs = require("fs"), path = require("path");
const ROOT = process.env.ROOT || ".", FOTO = process.env.FOTO;
let desligado = false;
const T = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".json": "application/json", ".webp": "image/webp", ".png": "image/png", ".svg": "image/svg+xml", ".jpg": "image/jpeg" };
const srv = http.createServer((q, r) => {
  let f = path.join(ROOT, decodeURIComponent(q.url.split("?")[0]));
  if (fs.existsSync(f) && fs.statSync(f).isDirectory()) f = path.join(f, "index.html");
  if (!fs.existsSync(f)) { r.writeHead(404); return r.end(); }
  let b = fs.readFileSync(f);
  if (f.endsWith("dados.json") && desligado) { const d = JSON.parse(b); d.config.pagamento.conferirEstoque = false; b = JSON.stringify(d); }
  r.writeHead(200, { "content-type": T[path.extname(f)] || "application/octet-stream" }); r.end(b);
}).listen(8098);
const dados = JSON.parse(fs.readFileSync(path.join(ROOT, "dados.json")));
const prod = dados.produtos.find((p) => p.sku === "BYO10" || p.sku === "byo10");
const estoque = (n) => ({ ativo: true, p: { [prod.id]: { st: 99, v: Object.fromEntries(prod.v.map((v) => [v.l, v.l === "Chocolate" ? n : 9])) } } });
let falhou = 0; const ok = (c, m) => { if (!c) falhou++; console.log(c ? "ok   " : "FALHA", m); };
(async () => {
  const b = await chromium.launch();
  const caso = async (opt, resposta, fn) => {
    const c = await b.newContext(opt), wa = [], painel = [], erros = [], s = { r: estoque(9), consultas: 0 };
    await c.route((u) => u.hostname !== "localhost", async (r) => {
      const u = r.request().url();
      if (/workers\.dev/.test(u)) {
        if (/pedido\/site/.test(u)) painel.push(JSON.parse(r.request().postData()));
        if (/api\/estoque/.test(u)) { s.consultas++; if (!s.r) return r.abort(); return r.fulfill({ json: s.r, headers: { "Access-Control-Allow-Origin": "*" } }); }
        return r.fulfill({ json: { ativo: false }, headers: { "Access-Control-Allow-Origin": "*" } });
      }
      if (/wa\.me|whatsapp/.test(u)) { wa.push(decodeURIComponent(u)); return r.fulfill({ body: "ok" }); }
      return r.abort();
    });
    const p = await c.newPage(); p.on("pageerror", (e) => erros.push(e.message)); p.setDefaultTimeout(10000);
    const D = p.locator("[role=dialog]");
    const cont = () => D.locator("button:visible", { hasText: /^\s*(continuar|finalizar compra|ir para)/i }).last().click();
    await p.goto("http://localhost:8098/#produto-whey-2w-concentrado-e-isolado-907g-zero-lactose-byopure-byo10"); await p.waitForTimeout(1800);
    await p.locator("button").filter({ hasText: /^Chocolate$/ }).first().click();
    await p.getByRole("button", { name: /aumentar|mais um|\+/i }).first().click().catch(() => {});
    await p.locator("button:visible").filter({ hasText: /^\s*comprar(\s*[•·].*)?\s*$/i }).last().click(); await p.waitForTimeout(1200);
    await cont();
    await D.locator("input[name=customerName]").fill("Maria Silva"); await D.locator("input[name=customerPhone]").pressSequentially("81999998888"); await cont(); await p.waitForTimeout(700);
    await D.locator("label:visible,button:visible", { hasText: /Retirar|Retirada/i }).first().click(); await p.waitForTimeout(300);
    s.r = resposta; await cont(); await p.waitForTimeout(1200);
    await fn({ p, D, wa, painel, s, enviar: async () => { await D.locator("a:visible", { hasText: /enviar pedido|prefiro finalizar pelo whatsapp/i }).last().click(); await p.waitForTimeout(1200); } });
    ok(!erros.length, "sem erro de JavaScript " + erros.join("|")); await c.close();
  };
  for (const [modo, opt] of [["celular", devices["iPhone 13"]], ["pc", { viewport: { width: 1366, height: 768 }, deviceScaleFactor: 2 }]]) {
    await caso(opt, estoque(1), async ({ p, D, wa, painel, enviar }) => {
      const av = D.locator("#co-stock"); ok(/Resta 1 unidade, você pediu 2/.test(await av.innerText().catch(() => "")), modo + ": avisa que resta 1");
      if (FOTO) await p.screenshot({ path: `${FOTO}/${modo}-resta.png` });
      await enviar(); ok(!wa.length && !painel.length, modo + ": não envia com item faltando");
      await av.getByRole("button", { name: /atualizar meu pedido/i }).click(); await p.waitForTimeout(500); ok(!(await av.count()), modo + ": ajustou e o aviso sumiu");
      if (FOTO) await p.screenshot({ path: `${FOTO}/${modo}-ajustado.png` });
      await enviar(); ok(wa.length > 0 && painel[0]?.items[0].qty === 1, modo + ": enviou com 1 unidade");
    });
  }
  await caso(devices["iPhone 13"], estoque(0), async ({ p, D }) => {
    ok(/Acabou/.test(await D.locator("#co-stock").innerText().catch(() => "")), "acabou: avisa"); if (FOTO) await p.screenshot({ path: `${FOTO}/celular-acabou.png` });
    await D.getByRole("button", { name: /atualizar meu pedido/i }).click(); await p.waitForTimeout(1500); ok(!(await D.count()), "acabou o único item: o pedido fecha e volta para a loja");
  });
  for (const [nome, r] of [["painel fora do ar", null], ["painel não cuida do estoque", { ativo: false }], ["estoque suficiente", estoque(5)]])
    await caso(devices["iPhone 13"], r, async ({ D, wa, enviar }) => { ok(!(await D.locator("#co-stock").count()), nome + ": sem aviso"); await enviar(); ok(wa.length > 0, nome + ": envia normal"); });
  desligado = true;
  await caso(devices["iPhone 13"], estoque(0), async ({ D, wa, enviar }) => { ok(!(await D.locator("#co-stock").count()), "desligado no painel: sem aviso"); await enviar(); ok(wa.length > 0, "desligado no painel: envia normal"); });
  await b.close(); srv.close(); process.exit(falhou ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
