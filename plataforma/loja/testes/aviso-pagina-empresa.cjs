// Aviso antes do botão de pagar (Fernando 28/12): "Você vai pagar na página segura da InfinitePay e depois volta para cá",
// conforme a empresa escolhida no painel; some no Mercado Pago (paga dentro da loja) e quando o painel desliga. E o funil
// conta uma vez por visita quem chegou à etapa Pagamento. Uso: ROOT=<cópia do site> [FOTO=<pasta>] node aviso-pagina-empresa.cjs
const { chromium, devices } = require("playwright");
const http = require("http"), fs = require("fs"), path = require("path");
const ROOT = process.env.ROOT || path.resolve(__dirname, "../../.."), FOTO = process.env.FOTO;
const T = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".json": "application/json", ".webp": "image/webp", ".png": "image/png", ".svg": "image/svg+xml", ".jpg": "image/jpeg" };
const srv = http.createServer((q, r) => {
  let f = path.join(ROOT, decodeURIComponent(q.url.split("?")[0]));
  if (fs.existsSync(f) && fs.statSync(f).isDirectory()) f = path.join(f, "index.html");
  if (!fs.existsSync(f)) { r.writeHead(404); return r.end(); }
  let b = fs.readFileSync(f);
  if (f.endsWith(".html")) b = String(b).replace("<head>", '<head><meta name="pagamento-servidor" content="https://srv.workers.dev">');
  r.writeHead(200, { "content-type": T[path.extname(f)] || "application/octet-stream" }); r.end(b);
}).listen(8098);
let falhou = 0; const ok = (c, m) => { if (!c) falhou++; console.log(c ? "ok   " : "FALHA", m); };
(async () => {
  const b = await chromium.launch();
  const caso = async (nome, empresas, forma, fn) => {
    const c = await b.newContext({ ...devices["iPhone 13"], ...(FOTO ? { deviceScaleFactor: 2 } : {}) }), erros = [], s = { funil: 0 };
    await c.route((u) => u.hostname !== "localhost", async (r) => {
      const u = r.request().url(), cors = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "*" };
      if (r.request().method() === "OPTIONS") return r.fulfill({ status: 204, headers: cors });
      if (/\/api\/pagamento\/empresas$/.test(u)) return r.fulfill({ json: empresas, headers: cors });
      if (/\/api\/funil$/.test(u)) { s.funil++; return r.fulfill({ json: { ok: true }, headers: cors }); }
      if (/\/api\/pedido$/.test(u)) return r.fulfill({ status: 503, json: { erro: "O pagamento online está fora do ar agora. Mande o pedido pelo WhatsApp." }, headers: cors });
      if (/workers\.dev/.test(u)) return r.fulfill({ json: { ativo: false }, headers: cors });
      return r.abort();
    });
    const p = await c.newPage(); p.on("pageerror", (e) => erros.push(e.message)); p.setDefaultTimeout(10000);
    const D = p.locator("[role=dialog]");
    const cont = () => D.locator("button:visible", { hasText: /^\s*(continuar|finalizar compra|ir para)/i }).last().click();
    await p.goto("http://localhost:8098/#produto-whey-2w-concentrado-e-isolado-907g-zero-lactose-byopure-byo10"); await p.waitForTimeout(1800);
    await p.locator("button").filter({ hasText: /^Chocolate$/ }).first().click();
    await p.locator("button:visible").filter({ hasText: /^\s*comprar(\s*[•·].*)?\s*$/i }).last().click(); await p.waitForTimeout(1200);
    await cont();
    await D.locator("input[name=customerName]").fill("Maria Silva"); await D.locator("input[name=customerPhone]").pressSequentially("81999998888");
    await D.locator("#co-email").fill("maria@exemplo.com").catch(() => {});
    await cont(); await p.waitForTimeout(700);
    await D.locator("label:visible,button:visible", { hasText: /Retirar|Retirada/i }).first().click(); await p.waitForTimeout(300);
    await cont(); await p.waitForTimeout(1000);
    await D.locator("label:visible,button:visible", { hasText: forma === "pix" ? /^\s*Pix/ : /Cartão de crédito/ }).first().click(); await p.waitForTimeout(500);
    await fn({ p, D, s, aviso: D.locator("[data-aviso-pagina-empresa]:visible") });
    ok(!erros.length, nome + ": sem erro de JavaScript " + erros.join("|"));
    await c.close();
  };
  await caso("Pix InfinitePay", { pix: "infinitepay", cartao: "infinitepay", aviso: true }, "pix", async ({ p, D, s, aviso }) => {
    ok((await aviso.count()) >= 1 && /página segura da InfinitePay e depois volta para cá/i.test(await aviso.first().innerText()), "Pix: aviso com InfinitePay antes do botão");
    const btn = D.locator("button:visible", { hasText: /Pagar com Pix/i }).last();
    const [ya, yb] = [(await aviso.last().boundingBox()).y, (await btn.boundingBox()).y];
    ok(ya < yb, "Pix: o aviso fica acima do botão");
    ok(s.funil === 1, "funil: contou uma chegada ao pagamento");
    if (FOTO) { await btn.scrollIntoViewIfNeeded(); await p.evaluate(() => window.scrollBy(0, 0)); await p.waitForTimeout(300); await p.screenshot({ path: `${FOTO}/aviso-pix.png` }); }
    await D.locator("label:visible,button:visible", { hasText: /Cartão de crédito/ }).first().click(); await p.waitForTimeout(400);
    ok(/InfinitePay/.test(await aviso.first().innerText()), "cartão: aviso continua (InfinitePay)");
    if (FOTO) { await D.locator("button:visible", { hasText: /Pagar no cartão/i }).last().scrollIntoViewIfNeeded(); await p.waitForTimeout(300); await p.screenshot({ path: `${FOTO}/aviso-cartao.png` }); }
    ok(s.funil === 1, "funil: trocar a forma não conta de novo");
    // Fernando 28/12: no pagamento online, WhatsApp só depois de pagar; a saída aparece só se o pagamento não abrir
    const zap = D.locator("[data-whatsapp-falha]:visible");
    ok((await zap.count()) === 0 && !/pagar depois/i.test(await D.innerText()), "sem 'enviar pelo WhatsApp e pagar depois' embaixo do botão");
    await D.locator("button:visible", { hasText: /Pagar no cartão/i }).last().click(); await p.waitForTimeout(1200);
    ok((await zap.count()) >= 1 && /fora do ar/i.test(await D.innerText()), "pagamento não abriu: explica e mostra 'Enviar o pedido pelo WhatsApp'");
    const href = await zap.first().getAttribute("href");
    ok(/wa\.me|whatsapp/.test(href ?? "") && !(await zap.first().getAttribute("target")), "WhatsApp da falha: leva o pedido, mesma aba");
    if (FOTO) { await zap.last().scrollIntoViewIfNeeded(); await p.waitForTimeout(300); await p.screenshot({ path: `${FOTO}/falha.png` }); }
  });
  await caso("Cartão Asaas", { pix: "infinitepay", cartao: "asaas", aviso: true }, "cartao", async ({ aviso }) => {
    ok(/página segura do Asaas e depois volta/i.test(await aviso.first().innerText()), "cartão no Asaas: aviso com o nome Asaas");
  });
  await caso("Mercado Pago", { pix: "mercadopago", cartao: "mercadopago", aviso: true }, "pix", async ({ aviso }) => {
    ok((await aviso.count()) === 0, "Mercado Pago (paga dentro da loja): sem aviso");
  });
  await caso("Desligado no painel", { pix: "infinitepay", cartao: "infinitepay", aviso: false }, "pix", async ({ aviso }) => {
    ok((await aviso.count()) === 0, "aviso desligado no painel: não aparece");
  });
  await b.close(); srv.close();
  console.log(falhou ? `${falhou} FALHA(S)` : "tudo certo");
  process.exit(falhou ? 1 : 0);
})();
