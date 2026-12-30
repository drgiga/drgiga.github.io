// Pagamento sem sair da loja (Mercado Pago, 26/12): Pix com QR Code na tela que confirma sozinho, e cartão com os campos
// do Mercado Pago (aqui um falso, o de verdade vem de sdk.mercadopago.com), recusa explicada e nova tentativa.
// Uso: ROOT=<cópia do site com o app.js novo> [FOTO=<pasta>] node pagamento-dentro.cjs. O servidor real nunca é chamado.
const { chromium, devices } = require("playwright");
const http = require("http"), fs = require("fs"), path = require("path");
const ROOT = process.env.ROOT || path.resolve(__dirname, "../../.."), FOTO = process.env.FOTO;
const QR = "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+ip1sAAAAASUVORK5CYII=";
const T = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".json": "application/json", ".webp": "image/webp", ".png": "image/png", ".svg": "image/svg+xml", ".jpg": "image/jpeg" };
const srv = http.createServer((q, r) => {
  let f = path.join(ROOT, decodeURIComponent(q.url.split("?")[0]));
  if (fs.existsSync(f) && fs.statSync(f).isDirectory()) f = path.join(f, "index.html");
  if (!fs.existsSync(f)) { r.writeHead(404); return r.end(); }
  let b = fs.readFileSync(f);
  if (f === path.join(ROOT, "dados.json")) { const d = JSON.parse(b); d.config.checkoutCpf = { ativo: true }; b = JSON.stringify(d); } // CPF ligado só nesta cópia
  // liga o pagamento online só nesta cópia, em todas as páginas (a loja no ar continua sem a meta)
  if (f.endsWith(".html")) b = String(b).replace("<head>", '<head><meta name="pagamento-servidor" content="https://srv.workers.dev">');
  r.writeHead(200, { "content-type": T[path.extname(f)] || "application/octet-stream" }); r.end(b);
}).listen(8097);
const dados = JSON.parse(fs.readFileSync(path.join(ROOT, "dados.json")));
const prod = dados.produtos.find((p) => p.sku === "BYO10" || p.sku === "byo10");
// Card Payment Brick de mentira: mesmos nomes e callbacks do de verdade
const SDK = `window.MercadoPago = function (chave, o) { window.__mpChave = chave; this.bricks = () => ({ create: async (tipo, id, cfg) => {
  window.__mpCfg = { tipo, amount: cfg.initialization.amount, max: cfg.customization.paymentMethods.maxInstallments, payer: cfg.initialization.payer };
  const el = document.getElementById(id);
  el.innerHTML = '<div style="border:1px solid #ddd;border-radius:14px;padding:14px;font:15px sans-serif">' + ['Número do cartão','Validade','Código de segurança','Nome do titular','CPF do titular'].map(l => '<label style="display:block;margin:6px 0;font-weight:700;font-size:13px">' + l + '<div style="border:1.5px solid #cfcfcf;border-radius:12px;height:44px;margin-top:4px"></div></label>').join('') + '<label style="display:block;margin:6px 0;font-weight:700;font-size:13px">Parcelas<div style="border:1.5px solid #cfcfcf;border-radius:12px;height:44px;margin-top:4px;padding:12px;font-weight:500">3x de R$ ' + (cfg.initialization.amount/3).toFixed(2).replace('.',',') + ' sem juros</div></label><button id="mp-pagar" style="width:100%;margin-top:10px;background:#00a651;color:#fff;border:0;border-radius:12px;height:48px;font-weight:800">Pagar</button></div>';
  let n = 0;
  el.querySelector('#mp-pagar').onclick = () => cfg.callbacks.onSubmit({ token: 'tok_' + (++n) + 'aaaaaaaa', payment_method_id: 'master', issuer_id: '24', installments: 3, payer: { email: 'maria@exemplo.com', identification: { type: 'CPF', number: '12345678909' } } });
  setTimeout(() => cfg.callbacks.onReady(), 50);
  return { unmount() { el.innerHTML = ''; } };
} }); };`;
let falhou = 0, atrasoProx = 0, modoProx = ""; const ok = (c, m) => { if (!c) falhou++; console.log(c ? "ok   " : "FALHA", m); };
(async () => {
  const b = await chromium.launch();
  const caso = async (forma, fn, emailInicio, cpfInicio) => {
    const c = await b.newContext({ ...devices["iPhone 13"], ...(FOTO ? { deviceScaleFactor: 2 } : {}) }), erros = [], s = { pedidos: [], cartoes: [], consultas: 0, pagoApos: 3, conferir: 0, qr: process.env.QR_PNG && fs.existsSync(process.env.QR_PNG) ? fs.readFileSync(process.env.QR_PNG, "utf8").trim() : null };
    s.atraso = atrasoProx; atrasoProx = 0; s.modo = modoProx; modoProx = ""; s.chaves = [];
    await c.route((u) => u.hostname !== "localhost", async (r) => {
      const u = r.request().url(), cors = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "*" };
      if (r.request().method() === "OPTIONS") return r.fulfill({ status: 204, headers: cors });
      // página da empresa ainda sem responder: o Chromium daqui troca de página na hora mesmo com resposta lenta, então a
      // navegação fica parada (204 mantém a página), como o celular faz enquanto a página de fora não chega
      if (u.startsWith("https://pagar.fora.test/")) return r.fulfill({ status: 204, body: "" });
      if (u.startsWith("https://sdk.mercadopago.com/js/v2")) return r.fulfill({ body: SDK, contentType: "text/javascript" });
      if (/srv\.workers\.dev\/api\/pedido$/.test(u)) {
        const corpo = JSON.parse(r.request().postData()); s.pedidos.push(corpo);
        s.chaves.push(r.request().headers()["idempotency-key"]);
        if (s.atraso && (s.modo !== "demora" || s.pedidos.length === 1)) await new Promise((ok) => setTimeout(ok, s.atraso)); // servidor lento: o aviso de espera aparece
        if (s.modo === "ocupado" && s.pedidos.length <= 2) return r.fulfill({ status: 409, json: { erro: "Seu pedido já está sendo registrado. Aguarde alguns segundos." }, headers: cors });
        if (s.modo === "fora") return r.fulfill({ json: { id: "DG2001", numero: 2001, situacao: "aguardando_pagamento", checkoutUrl: "https://pagar.fora.test/fora-lenta", acompanharUrl: "https://drgiga.github.io/acompanhar/?c=cccccccccccccccccccccccc" }, headers: cors }).catch(() => {});
        if (s.modo === "demora" && s.pedidos.length === 1) return r.fulfill({ status: 504, json: {}, headers: cors }).catch(() => {}); // o 1º nunca chega (a loja já desistiu dele)
        if (s.jaPagoNaProxima && corpo.anterior) return r.fulfill({ json: { id: corpo.anterior.id, jaPago: true, totalCents: 23740 }, headers: cors });
        const total = 23740;
        const mp = forma === "pix" ? { forma: "pix", qr: "00020126580014BR.GOV.BCB.PIX0136teste", qrImagem: "data:image/png;base64," + (s.qr ?? QR), expiraEm: Date.now() + 60 * 60_000 } : { forma: "cartao", chavePublica: "APP_USR-publica", totalCents: 24990, parcelasMax: 3, email: corpo.email || null, cpf: "12345678909" };
        return r.fulfill({ json: { id: "DG2001", numero: 2001, situacao: "aguardando_pagamento", checkoutUrl: null, acompanharUrl: "https://drgiga.github.io/acompanhar/?c=cccccccccccccccccccccccc", mp, totalCents: forma === "pix" ? total : 24990 }, headers: cors });
      }
      if (/\/api\/pedido\/DG2001/.test(u)) { s.consultas++; return r.fulfill({ json: { id: "DG2001", situacao: s.consultas >= s.pagoApos ? "pago" : "aguardando_pagamento", pagamento: s.consultas >= s.pagoApos ? "pago" : "pendente", totalCents: 23740 }, headers: cors }); }
      if (/\/api\/mercadopago\/conferir/.test(u)) { s.conferir++; return r.fulfill({ json: { ok: true, pago: false }, headers: cors }); }
      if (/\/api\/mercadopago\/cartao/.test(u)) { const corpo = JSON.parse(r.request().postData()); s.cartoes.push(corpo); return r.fulfill({ json: s.cartoes.length === 1 ? { status: "recusado", motivo: "O cartão não tem limite para esse valor. Tente outro cartão ou pague no Pix." } : { status: "aprovado" }, headers: cors }); }
      if (/workers\.dev/.test(u)) return r.fulfill({ json: { ativo: false }, headers: cors });
      return r.abort();
    });
    const p = await c.newPage(); p.on("pageerror", (e) => erros.push(e.message)); p.setDefaultTimeout(10000);
    const D = p.locator("[role=dialog]");
    const cont = () => D.locator("button:visible", { hasText: /^\s*(continuar|finalizar compra|ir para)/i }).last().click();
    await p.goto("http://localhost:8097/#produto-whey-2w-concentrado-e-isolado-907g-zero-lactose-byopure-byo10"); await p.waitForTimeout(1800);
    await p.locator("button").filter({ hasText: /^Chocolate$/ }).first().click();
    await p.locator("button:visible").filter({ hasText: /^\s*comprar(\s*[•·].*)?\s*$/i }).last().click(); await p.waitForTimeout(1200);
    await cont();
    await D.locator("input[name=customerName]").fill("Maria Silva"); await D.locator("input[name=customerPhone]").pressSequentially("81999998888");
    if (emailInicio) await D.locator("#co-email").fill(emailInicio);
    if (cpfInicio) await D.locator("#co-cpf").fill(cpfInicio);
    await cont(); await p.waitForTimeout(700);
    await D.locator("label:visible,button:visible", { hasText: /Retirar|Retirada/i }).first().click(); await p.waitForTimeout(300);
    await cont(); await p.waitForTimeout(1000);
    await D.locator("label:visible,button:visible", { hasText: forma === "pix" ? /^\s*Pix/ : /Cartão de crédito/ }).first().click(); await p.waitForTimeout(300);
    // e-mail obrigatório no pagamento online (Fernando, 26/12): sem e-mail no começo, o campo aparece na etapa Pagamento
    const campoEmail = D.locator("#co-email-pag");
    const pagar = () => D.locator("button:visible", { hasText: forma === "pix" ? /Pagar com Pix/i : /Pagar no cartão/i }).last().click();
    if (emailInicio) {
      ok(!(await campoEmail.count()), forma + ": e-mail já posto no começo, o pagamento não pede de novo");
      await pagar(); await p.waitForTimeout(1500);
      return fn({ p, M: p.locator('[role=dialog][aria-label="Pagamento"]'), s }).then(async () => { ok(s.pedidos[0]?.email === emailInicio, forma + ": vai o e-mail do começo"); ok(!erros.length, forma + ": sem erro de JavaScript " + erros.join("|")); await c.close(); });
    }
    ok(await campoEmail.isVisible(), forma + ": sem e-mail, o campo aparece no pagamento");
    await pagar(); await p.waitForTimeout(500);
    ok(s.pedidos.length === 0 && /coloque seu e-mail/i.test(await D.innerText()), forma + ": não paga sem e-mail e explica");
    if (FOTO && forma === "pix") { await campoEmail.scrollIntoViewIfNeeded(); await p.screenshot({ path: `${FOTO}/email-no-pagamento.png` }); }
    await campoEmail.fill("maria@exemplo.com"); await p.waitForTimeout(200);
    ok(await campoEmail.isVisible(), forma + ": o campo não some enquanto digita");
    if (s.modo === "demora") {
      await pagar(); await p.waitForTimeout(19000);
      s.cedo = await p.locator("[data-pagar-de-novo]").count();
      await p.waitForTimeout(2000);
      s.viuDeNovo = await p.locator("[data-pagar-de-novo]").isVisible();
      if (FOTO) await p.screenshot({ path: `${FOTO}/demorando-${forma}.png` });
      await p.keyboard.press("Escape"); s.escFechou = !(await D.count());
      await p.locator("[data-pagar-de-novo]").click(); await p.waitForTimeout(1500);
    } else if (s.modo === "fora") {
      // toque sem esperar a troca de página (o click do Playwright espera a navegação)
      await D.locator("button:visible", { hasText: /Pagar no cartão/i }).last().evaluate((b) => setTimeout(() => b.click(), 0)); await p.waitForTimeout(1500);
      s.avisoAntesDeTrocar = await p.locator("[data-abrindo-pagamento]").isVisible() && !/fora-lenta/.test(p.url());
      return fn({ p, M: null, s }).then(async () => { await c.close(); });
    } else if (s.atraso) {
      const bt = await D.locator("button:visible", { hasText: forma === "pix" ? /Pagar com Pix/i : /Pagar no cartão/i }).last().boundingBox();
      await pagar(); await p.waitForTimeout(250);
      s.viuAviso = await p.locator("[data-abrindo-pagamento]").isVisible();
      if (FOTO) await p.screenshot({ path: `${FOTO}/abrindo-${forma}.png` });
      await p.mouse.click(bt.x + bt.width / 2, bt.y + bt.height / 2); await p.mouse.click(30, 120); // cliente impaciente toca de novo
      await p.waitForTimeout(s.atraso + 1500);
    } else if (s.modo === "ocupado") {
      await pagar(); await p.waitForTimeout(4000);
      s.avisoNoMeio = await p.locator("[data-abrindo-pagamento]").isVisible();
      await p.waitForTimeout(4500);
    } else { await pagar(); await p.waitForTimeout(1500); }
    const M = p.locator('[role=dialog][aria-label="Pagamento"]');
    await fn({ p, M, s });
    ok(p.url().startsWith("http://localhost:8097"), forma + ": o cliente não saiu da loja");
    ok(!erros.length, forma + ": sem erro de JavaScript " + erros.join("|")); await c.close();
  };
  // supervisor 29/12: cartão pela InfinitePay (página de fora lenta): o aviso fica até a página trocar
  atrasoProx = 300; modoProx = "fora";
  await caso("cartao", async ({ p, s }) => {
    ok(s.avisoAntesDeTrocar, "fora: o aviso continua enquanto a página da empresa carrega");
    ok(s.pedidos.length === 1, "fora: um pedido só");
  });
  // supervisor 29/12: o 1º pedido ainda sendo criado (409): a loja espera e pergunta de novo com a MESMA chave
  modoProx = "ocupado";
  await caso("pix", async ({ p, M, s }) => {
    ok(s.avisoNoMeio, "ocupado: o aviso continua enquanto espera");
    ok(s.chaves.length === 3 && new Set(s.chaves).size === 1, "ocupado: pergunta de novo com a mesma chave " + s.chaves.length);
    ok(await M.isVisible(), "ocupado: depois o Pix abre");
  });
  // servidor sem responder: depois de 20 s, "Tentar de novo" com a MESMA chave (o 1º pedido pode ter nascido)
  atrasoProx = 30000; modoProx = "demora";
  await caso("pix", async ({ p, M, s }) => {
    ok(!s.cedo && s.viuDeNovo, "demora: \"Tentar de novo\" só aparece perto de 20 s");
    ok(!s.escFechou, "demora: Esc não fecha o carrinho por trás do aviso");
    ok(s.chaves.length === 2 && s.chaves[0] === s.chaves[1], "demora: a nova tentativa usa a mesma chave " + s.chaves.join(" "));
    ok(await M.isVisible(), "demora: na nova tentativa o Pix abre");
  });
  // Fernando 29/12: depois de tocar em pagar, a tela parecia travada. Agora aparece o aviso na hora e um 2º toque não faz nada
  for (const f of ["pix", "cartao"]) {
    atrasoProx = 2500;
    await caso(f, async ({ p, M, s }) => {
      ok(s.viuAviso, f + ": aviso \"abrindo\" aparece na hora do toque");
      ok(s.pedidos.length === 1, f + ": tocar de novo durante a espera não faz outro pedido (" + s.pedidos.length + ")");
      ok(await M.isVisible() && !(await p.locator("[data-abrindo-pagamento]").count()), f + ": o pagamento abre e o aviso some");
    });
  }
  await caso("pix", async ({ p, M, s }) => {
    ok(s.pedidos.length === 1 && s.pedidos[0].paymentMethod === "pix", "pix: pedido criado no servidor");
    ok(s.pedidos[0]?.email === "maria@exemplo.com", "pix: e-mail vai no pedido");
    ok(await M.getByAltText("QR Code do Pix").isVisible(), "pix: QR Code na própria tela");
    ok((await M.locator("#drgiga-pix-codigo").inputValue()).startsWith("000201"), "pix: copia e cola na tela");
    ok(/Esperando o pagamento · 5\d:\d\d/.test(await M.innerText()), "pix: relógio da reserva");
    if (FOTO) await p.screenshot({ path: `${FOTO}/pix-esperando.png` });
    await p.waitForTimeout(10500);
    ok(/Pagamento confirmado!/i.test(await M.innerText()), "pix: muda sozinho para confirmado");
    ok(await p.evaluate(() => !localStorage.getItem("drgiga-pagamento")), "pix: esquece o pagamento guardado depois de pago");
    if (FOTO) await p.screenshot({ path: `${FOTO}/pix-confirmado.png` });
    // Fernando 29/12: depois de pago, o X leva para a página inicial (não volta à página do produto)
    await M.getByRole("button", { name: "Fechar" }).click(); await p.waitForTimeout(2000);
    ok(new URL(p.url()).pathname === "/" && !new URL(p.url()).hash && !(await M.count()), "pago: o X leva para a página inicial " + p.url());
  });
  await caso("pix", async ({ p, M, s }) => {
    // a página recarrega com o Pix aberto (o iPhone pode fazer isso na volta do app do banco)
    s.pagoApos = 1e9;
    await p.reload(); await p.waitForTimeout(2500);
    ok(await M.getByAltText("QR Code do Pix").isVisible().catch(() => false), "recarregou: o QR do Pix volta na tela");
    s.pagoApos = s.consultas + 2; await p.waitForTimeout(7000);
    ok(/Pagamento confirmado!/i.test(await M.innerText().catch(() => "")), "recarregou: confirma sozinho depois");
    ok(await p.evaluate(() => (JSON.parse(localStorage.getItem("drgiga-carrinho") || "[]")).length === 0 && !localStorage.getItem("drgiga-pagamento")), "recarregou: carrinho vazio e pagamento esquecido");
    // recarregar de novo depois de pago: nada reabre
    await p.reload(); await p.waitForTimeout(2000);
    ok(!(await M.count()), "depois de pago: recarregar não reabre o pagamento");
  });
  await caso("pix", async ({ p, M, s }) => {
    s.pagoApos = 1e9;
    await M.getByRole("button", { name: "Fechar" }).click(); await p.waitForTimeout(300);
    ok(!(await M.count()), "fechou no X: a tela some");
    // enquanto isso, pôs outra coisa no carrinho: depois de pago, só sai o que foi no pedido
    await p.evaluate(() => { const c = JSON.parse(localStorage.getItem("drgiga-carrinho") || "[]"); c.push({ productId: 999999, flavor: "", qty: 2, key: "outro" }); localStorage.setItem("drgiga-carrinho", JSON.stringify(c)); });
    s.pagoApos = s.consultas + 2; await p.waitForTimeout(7000);
    const resto = await p.evaluate(() => JSON.parse(localStorage.getItem("drgiga-carrinho") || "[]"));
    ok(resto.length === 1 && resto[0].productId === 999999 && resto[0].qty === 2, "pago: sai do carrinho só o que foi no pedido " + JSON.stringify(resto));
    ok(/Pagamento confirmado!/i.test(await M.innerText().catch(() => "")), "fechou no X e pagou: a confirmação aparece sozinha");
  });
  await caso("pix", async ({ p, M, s }) => {
    // 28/12 (Pix de teste do Fernando): copiou o código, saiu para o banco, voltou e tocou em pagar de novo: nascia outro pedido.
    // Agora reabre o MESMO Pix (mesmo pedido e mesmo código), sem pedido novo.
    s.pagoApos = 1e9;
    const codigo = await M.locator("#drgiga-pix-codigo").inputValue();
    await M.getByRole("button", { name: "Fechar" }).click(); await p.waitForTimeout(300);
    await p.locator("[role=dialog]").locator("button:visible", { hasText: /Pagar com Pix/i }).last().click(); await p.waitForTimeout(1200);
    ok(s.pedidos.length === 1, "pagar de novo com o Pix ainda aberto: nenhum pedido novo (" + s.pedidos.length + ")");
    ok((await M.locator("#drgiga-pix-codigo").inputValue().catch(() => "")) === codigo, "pagar de novo: o mesmo código Pix volta na tela");
    // mudou a observação: aí é outro pedido (com a observação nova) e o anterior vai junto para o servidor encerrar e cancelar o Pix velho
    await M.getByRole("button", { name: "Fechar" }).click(); await p.waitForTimeout(300);
    await p.locator("#co-notes").fill("Deixar com o porteiro"); await p.waitForTimeout(200);
    await p.locator("[role=dialog]").locator("button:visible", { hasText: /Pagar com Pix/i }).last().click(); await p.waitForTimeout(1200);
    ok(s.pedidos.length === 2 && s.pedidos[1].note === "Deixar com o porteiro" && s.pedidos[1].anterior?.id === "DG2001", "mudou a observação: pedido novo com ela, levando o anterior para encerrar");
  });
  await caso("pix", async ({ p, M, s }) => {
    // recarregou (o iPhone pode recarregar na volta do banco), fechou o QR que reabriu e tocou em pagar: o mesmo Pix
    s.pagoApos = 1e9;
    const codigo = await M.locator("#drgiga-pix-codigo").inputValue();
    await p.reload(); await p.waitForTimeout(2500);
    await M.getByRole("button", { name: "Fechar" }).click(); await p.waitForTimeout(300);
    await p.locator("[role=dialog]").locator("button:visible", { hasText: /Pagar com Pix/i }).last().click().catch(() => {}); await p.waitForTimeout(1200);
    const naTela = await M.locator("#drgiga-pix-codigo").inputValue().catch(() => "");
    ok(s.pedidos.length === 1 && (naTela === codigo || !(await p.locator("button:visible", { hasText: /Pagar com Pix/i }).count())), "recarregou e tocou em pagar: um pedido só, o mesmo código (" + s.pedidos.length + ")");
  });
  await caso("cartao", async ({ p }) => {
    const cfg = await p.evaluate(() => window.__mpCfg);
    ok(cfg?.payer?.email === "joao@exemplo.com", "e-mail do começo: chega pronto ao cartão do Mercado Pago");
  }, "joao@exemplo.com");
  await caso("pix", async ({ M }) => {
    ok(!(await M.locator("a", { hasText: /WhatsApp/i }).count()), "Pix na tela: sem saída pelo WhatsApp antes de pagar (Fernando 28/12)");
  });
  await caso("cartao", async ({ p, M, s }) => {
    ok(s.pedidos[0]?.paymentMethod === "cartao", "cartão: pedido criado no servidor");
    const cfg = await p.evaluate(() => ({ ...window.__mpCfg, chave: window.__mpChave }));
    ok(cfg.tipo === "cardPayment" && cfg.amount === 249.9 && cfg.max === 3 && cfg.chave === "APP_USR-publica", "cartão: campos do Mercado Pago com valor, 3x e chave pública " + JSON.stringify(cfg));
    ok(cfg.payer?.email === "maria@exemplo.com" && cfg.payer?.identification?.number === "12345678909", "cartão: e-mail e CPF do checkout chegam prontos aos campos do Mercado Pago " + JSON.stringify(cfg.payer));
    if (FOTO) await p.screenshot({ path: `${FOTO}/cartao-campos.png` });
    await M.locator("#mp-pagar").click(); await p.waitForTimeout(600);
    ok(/não tem limite/.test(await M.innerText()), "cartão: recusa explicada na tela");
    ok(s.cartoes[0]?.id === "DG2001" && s.cartoes[0]?.c === "cccccccccccccccccccccccc" && s.cartoes[0]?.cartao.token, "cartão: manda só o token, o pedido e o código do aparelho");
    if (FOTO) await p.screenshot({ path: `${FOTO}/cartao-recusado.png` });
    await M.locator("#mp-pagar").click(); await p.waitForTimeout(600);
    ok(/Pagamento confirmado!/i.test(await M.innerText()), "cartão: outro cartão aprovado, confirmado na tela");
    ok(!JSON.stringify(s.cartoes).match(/\b\d{16}\b/), "cartão: nenhum número de cartão passa pela loja");
  });
  for (const forma of ["pix", "cartao"]) await caso(forma, async ({ p, M, s }) => {
    s.pagoApos = 1e9;
    ok(s.pedidos[0]?.cpf === "52998224725", forma + " com CPF: o servidor recebe");
    const guardado = () => p.evaluate(() => JSON.stringify({ ...localStorage, ...sessionStorage }));
    const g = await guardado();
    ok(/drgiga-pagamento/.test(g) && !/529\D?982|12345678909|\\"cpf\\"/.test(g), forma + " com CPF: número não fica no aparelho");
    await p.reload(); await p.waitForTimeout(2500);
    ok(await M.count() === 1, forma + " com CPF: recarregar ainda retoma o pagamento");
    ok(!/529\D?982|12345678909/.test(await guardado()), forma + " com CPF: nem depois de recarregar");
    // mais de 1 dia: some quando a loja abre
    await p.evaluate(() => { const g = JSON.parse(localStorage.getItem("drgiga-pagamento")); g.em -= 25 * 3600e3; localStorage.setItem("drgiga-pagamento", JSON.stringify(g)); });
    await p.reload(); await p.waitForTimeout(2000);
    ok(!(await M.count()) && await p.evaluate(() => !localStorage.getItem("drgiga-pagamento")), forma + ": pagamento guardado há mais de 1 dia é apagado");
  }, "joao@exemplo.com", "529.982.247-25");
  await b.close(); srv.close(); process.exit(falhou ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
