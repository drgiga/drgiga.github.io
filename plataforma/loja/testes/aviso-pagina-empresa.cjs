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
      if (/\/api\/funil$/.test(u)) { if (/whatsapp/.test(r.request().postData() ?? "")) s.zap = (s.zap ?? 0) + 1; else s.funil++; return r.fulfill({ json: { ok: true }, headers: cors }); }
      if (/\/api\/pedido$/.test(u) && s.jaPago) { s.anterior = JSON.parse(r.request().postData()).anterior; return r.fulfill({ json: { id: "DG1999", jaPago: true, totalCents: 4990 }, headers: cors }); }
      if (/\/api\/pedido$/.test(u) && s.paga) return r.fulfill({ json: { id: "DG2001", numero: 2001, situacao: "aguardando_pagamento", checkoutUrl: "http://localhost:8098/?volta=1#pagamento-ok-DG2001", acompanharUrl: "https://drgiga.github.io/acompanhar/?c=cccccccccccccccccccccccc", totalCents: 31990 }, headers: cors });
      if (/\/api\/pedido\/DG2001/.test(u)) return r.fulfill({ json: { id: "DG2001", situacao: "pago", pagamento: "pago", totalCents: 31990 }, headers: cors });
      if (/\/api\/pedido$/.test(u)) { s.pedidoOnline = true; return r.fulfill({ status: 503, json: { erro: "O pagamento online está fora do ar agora. Mande o pedido pelo WhatsApp." }, headers: cors }); }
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
  // Fernando 28/12 15h34: "Pagar" continua o principal; embaixo, botão menor "Prefiro finalizar pelo WhatsApp" (controle no painel)
  await caso("Finalizar pelo WhatsApp", { pix: "infinitepay", cartao: "infinitepay", aviso: true }, "pix", async ({ p, D, s }) => {
    const zap = D.locator("[data-finalizar-whatsapp]:visible"), btn = D.locator("button:visible", { hasText: /Pagar com Pix/i }).last();
    ok((await zap.count()) >= 1 && /Prefiro finalizar pelo WhatsApp/.test(await zap.last().innerText()), "Pix: botão 'Prefiro finalizar pelo WhatsApp'");
    ok((await zap.last().boundingBox()).y > (await btn.boundingBox()).y, "fica embaixo do Pagar com Pix");
    const h = (await zap.last().boundingBox()).height, hb = (await btn.boundingBox()).height;
    ok(h < hb, "é menor que o botão de pagar");
    const href = decodeURIComponent((await zap.last().getAttribute("href")) ?? "");
    ok(/wa\.me|whatsapp/.test(href) && /Chocolate/i.test(href) && /Total/i.test(href) && !(await zap.last().getAttribute("target")), "leva o pedido com itens e total, mesma aba");
    if (FOTO) { await btn.scrollIntoViewIfNeeded(); await p.waitForTimeout(300); await p.screenshot({ path: `${FOTO}/finalizar-whatsapp-pix.png` }); }
    await D.locator("label:visible,button:visible", { hasText: /Cartão de crédito/ }).first().click(); await p.waitForTimeout(400);
    const hc = decodeURIComponent((await zap.last().getAttribute("href")) ?? "");
    ok((await zap.count()) >= 1 && /Cartão de crédito \(a loja manda o link de pagamento\)/.test(hc), "cartão: o botão continua e a mensagem pede o link da loja");
    if (FOTO) { await D.locator("button:visible", { hasText: /Pagar no cartão/i }).last().scrollIntoViewIfNeeded(); await p.waitForTimeout(300); await p.screenshot({ path: `${FOTO}/finalizar-whatsapp-cartao.png` }); }
    ok(!s.pedidoOnline, "nenhuma cobrança online aberta só por mostrar o botão");
    await zap.last().click().catch(() => {}); await p.waitForTimeout(800);
    ok(s.zap === 1 && s.funil === 1 && !s.pedidoOnline, "tocou no WhatsApp: conta à parte no funil (não como chegou e não pagou), sem cobrança online");
  });
  await caso("Finalizar pelo WhatsApp desligado no painel", { pix: "infinitepay", cartao: "infinitepay", aviso: true, zap: false }, "pix", async ({ D }) => {
    ok((await D.locator("[data-finalizar-whatsapp]:visible").count()) === 0, "painel desligou: sem o botão do WhatsApp antes de pagar");
  });
  await caso("Pago: WhatsApp com o pedido montado", { pix: "infinitepay", cartao: "infinitepay", aviso: true }, "cartao", async ({ p, D, s }) => {
    s.paga = true;
    await D.locator("button:visible", { hasText: /Pagar no cartão/i }).last().click();
    await p.waitForURL(/pagamento-ok-DG2001/); await p.waitForTimeout(4000);
    const M = p.locator('[role=dialog][aria-label="Pagamento"]');
    ok(/Pagamento confirmado/i.test(await M.innerText()), "volta paga: Pagamento confirmado");
    const a = M.locator("a", { hasText: /Falar com a loja sobre o pedido/i });
    const href = await a.getAttribute("href"), txt = new URL(href).searchParams.get("text") || "";
    console.log("--- mensagem ---\n" + txt + "\n---");
    if (FOTO) fs.writeFileSync(`${FOTO}/mensagem-pago.txt`, txt);
    ok(/^✅ \*JÁ PAGO\* · pedido DG2001 no site/.test(txt), "WhatsApp pago: começa com JÁ PAGO (sem a forma: na InfinitePay o cliente pode trocar) e o número do pedido");
    ok(/Chocolate/.test(txt) && /Retirada/i.test(txt) && /Maria Silva/.test(txt) && /R\$/.test(txt), "WhatsApp pago: leva produtos, sabor, retirada, cliente e valores");
    ok(/^\*Pedido DG2001\*/m.test(txt) && !/Pedido #/.test(txt) && /^\*Pagamento:\* Pago no site$/m.test(txt), "WhatsApp pago: número do servidor e pagamento 'pago no site'");
    ok(!(await a.getAttribute("target")), "WhatsApp pago: mesma aba");
    if (FOTO) await p.screenshot({ path: `${FOTO}/pago-real.png` });
  });
  await caso("Já pago com outro carrinho: a mensagem é a do pedido pago", { pix: "infinitepay", cartao: "infinitepay", aviso: true }, "cartao", async ({ p, D, s }) => {
    // pedido A pago no cartão, cliente voltou sem ver a confirmação e montou outro carrinho
    const msgA = "*Pedido #555* - Dr. Giga Suplementos\nMaria Silva\n\n*1x* Creatina A\n*R$ 49,90*\n\n*Pagamento:* Pagar online\n\n*TOTAL: R$ 49,90*";
    await p.evaluate((m) => localStorage.setItem("drgiga-pagamento", JSON.stringify({ id: "DG1999", c: "c".repeat(24), forma: "pix", totalCents: 4990, waUrl: "https://wa.me/5581982160571?text=" + encodeURIComponent(m), em: Date.now(), itens: [{ productId: 1, flavor: "", qty: 1 }] })), msgA);
    s.jaPago = true;
    await D.locator("button:visible", { hasText: /Pagar no cartão/i }).last().click(); await p.waitForTimeout(1500);
    ok(s.anterior?.id === "DG1999", "já pago: o servidor recebeu o pedido anterior");
    const M = p.locator('[role=dialog][aria-label="Pagamento"]');
    const a = M.locator("a", { hasText: /Falar com a loja sobre o pedido/i });
    const txt = new URL(await a.getAttribute("href")).searchParams.get("text") || "";
    ok(/^✅ \*JÁ PAGO\* · pedido DG1999 no site/.test(txt), "já pago: JÁ PAGO sem a forma (o guardado era Pix, mas na InfinitePay pode ter virado cartão)");
    ok(/Creatina A/.test(txt) && /R\$ 49,90/.test(txt) && !/Whey 2W/.test(txt), "já pago: produtos e total do pedido pago, não do carrinho novo");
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
