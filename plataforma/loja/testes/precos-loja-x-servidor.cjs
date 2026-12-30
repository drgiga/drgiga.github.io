// Teste de navegador (auditoria 21/12): compra de verdade na loja (Chromium) até a mensagem do WhatsApp,
// e confere se o TOTAL, o frete e os descontos da mensagem batem com o cálculo do SERVIDOR (preco.ts).
// Uso: na raiz do repositório, `python3 -m http.server 8080` e depois
//      node plataforma/loja/testes/precos-loja-x-servidor.cjs [cel|tablet|pc]
// DADOS_JSON=<arquivo>: usa outro catálogo nos dois lados (a trava usa a amostra fixa dos testes do servidor).
// Requisitos: Playwright (Chromium) e bun. Nada é enviado: o wa.me é interceptado.
const { chromium, devices } = require("playwright");
const { execFileSync } = require("node:child_process");
const path = require("node:path");
const BASE = process.env.BASE || "http://localhost:8080";
const MODO = process.argv[2] || "cel";
const VP = { cel: devices["iPhone 13"], tablet: { viewport: { width: 820, height: 1180 }, isMobile: true, hasTouch: true }, pc: { viewport: { width: 1366, height: 800 } } }[MODO];
const TEL = "81999998888";

const centavos = (s) => Math.round(Number(String(s).replace(/[^\d,]/g, "").replace(",", ".")) * 100);
const servidor = (inp) => JSON.parse(execFileSync("bun", [path.join(__dirname, "calc-servidor.ts"), JSON.stringify(inp)], { encoding: "utf8" }));

// Cenários: itens (por página do produto), entrega, pagamento, cupom. Os valores esperados vêm do servidor.
const WHEY = { slug: "whey-2w-concentrado-e-isolado-907g-zero-lactose-byopure-byo10", id: null, sabor: "Chocolate" };
const CREAT = { slug: "creatina-100-210g-byopure-byo025" };      // está no "leve mais, pague menos"
const CAFE = { slug: "caffeine-200mg-60-capsulas-byopure-byo42" }; // R$ 44: abaixo do frete grátis
const TODOS = [
  { nome: "Whey, retirada, Pix", itens: [[WHEY, 1]], entrega: "retirada", pag: "pix" },
  { nome: "Whey + PRIMEIRA10, Pix", itens: [[WHEY, 1]], entrega: "retirada", pag: "pix", cupom: "PRIMEIRA10" },
  { nome: "Whey + PRIMEIRA10, cartão", itens: [[WHEY, 1]], entrega: "retirada", pag: "cartao", cupom: "PRIMEIRA10" },
  { nome: "Creatina x3 (leve mais 8%), Pix", itens: [[CREAT, 3]], entrega: "retirada", pag: "pix" },
  { nome: "Creatina x3 + PRIMEIRA10 (vale o maior)", itens: [[CREAT, 3]], entrega: "retirada", pag: "pix", cupom: "PRIMEIRA10" },
  { nome: "Cafeína, entrega perto (frete pago)", itens: [[CAFE, 1]], entrega: "54430050", pag: "pix" },
  { nome: "Whey, entrega perto (frete grátis)", itens: [[WHEY, 1]], entrega: "54430050", pag: "pix" },
  { nome: "Whey, dinheiro", itens: [[WHEY, 1]], entrega: "retirada", pag: "dinheiro" },
];
const CENARIOS = process.env.SO ? TODOS.filter((c, i) => process.env.SO.split(",").includes(String(i + 1))) : TODOS;

(async () => {
  const dados = require(path.resolve(process.env.DADOS_JSON || path.join(__dirname, "../../../dados.json")));
  const porSlug = (slug) => dados.produtos.find((p) => slug.endsWith("-" + String(p.sku).toLowerCase()));
  const b = await chromium.launch();
  const res = [];
  for (const cen of CENARIOS) {
    const ctx = await b.newContext({ ...VP, deviceScaleFactor: 1 });
    const wa = [], painel = [];
    const host = (re) => (u) => re.test(u.hostname);
    await ctx.route(host(/viacep|brasilapi|google\./), (r) => r.abort());
    await ctx.route(host(/^(wa\.me|api\.whatsapp\.com)$/), (r) => { wa.push(r.request().url()); r.fulfill({ body: "ok" }); });
    // cópia do pedido para o painel (22/12): interceptada, nada sai daqui
    await ctx.route(host(/workers\.dev$/), (r) => {
      // só a cópia do pedido; com o pagamento online ligado a loja também conta o funil no mesmo servidor
      if (r.request().method() === "POST" && new URL(r.request().url()).pathname === "/api/pedido/site") painel.push(r.request().postData());
      r.fulfill({ status: 200, body: r.request().method() === "POST" ? "{}" : '{"ativo":false}', headers: { "Access-Control-Allow-Origin": "*", "Content-Type": "application/json" } });
    });
    const p = await ctx.newPage();
    if (process.env.DEBUG) p.on("requestfailed", (r) => console.log("falhou", r.url().slice(0, 150), r.failure()?.errorText));
    if (process.env.DEBUG) p.on("framenavigated", (f) => f === p.mainFrame() && console.log("nav", f.url().slice(0, 120)));
    p.setDefaultTimeout(8000);
    const erros = [];
    p.on("pageerror", (e) => erros.push(e.message));
    const dlg = p.locator("[role=dialog]");
    const continuar = () => dlg.locator("button:visible", { hasText: /^\s*(?:continuar|finalizar compra|ir para o pagamento)/i }).last().click();
    try {
      for (const [prod, qtd] of cen.itens) {
        await p.goto(`${BASE}/produto/${prod.slug}/`); await p.waitForTimeout(1200);
        if (prod.sabor) await p.locator("main button").filter({ hasText: new RegExp(`^${prod.sabor}$`) }).first().click();
        for (let k = 1; k < qtd; k++) await p.locator('main [role=group][aria-label^="Quantidade"] button').last().click();
        await p.locator("button:visible").filter({ hasText: /^\s*comprar(\s*[•·].*)?\s*$/i }).last().click();
        await p.waitForTimeout(1200);
      }
      await continuar(); await p.waitForTimeout(600);
      await dlg.locator("input[name=customerName]").fill("Teste Auditoria");
      await dlg.locator("input[name=customerPhone]").fill(""); await dlg.locator("input[name=customerPhone]").pressSequentially(TEL);
      await continuar(); await p.waitForTimeout(700);
      if (cen.entrega === "retirada") {
        await dlg.locator("button:visible", { hasText: /Retirada/ }).first().click();
      } else {
        await dlg.locator("button:visible", { hasText: /^\s*Entrega/ }).first().click().catch(() => {});
        const cep = dlg.locator("input[name=cep]"); await cep.fill(""); await cep.pressSequentially(cen.entrega); await p.waitForTimeout(1800);
        for (const [n, v] of [["street", "Rua Teste"], ["neighborhood", "Candeias"], ["addressNumber", "100"]]) {
          const i = dlg.locator(`input[name=${n}]`); if ((await i.count()) && !(await i.inputValue())) await i.fill(v);
        }
      }
      await p.waitForTimeout(300); await continuar(); await p.waitForTimeout(800);
      await dlg.locator("label:visible,button:visible", { hasText: { pix: /^\s*Pix/i, cartao: /^\s*Cart/i, dinheiro: /Dinheiro/i }[cen.pag] }).first().click();
      await p.waitForTimeout(300);
      if (cen.cupom) {
        const t = dlg.locator("summary:visible,button:visible", { hasText: /Tem cupom/i }).first(); if (await t.count()) await t.click();
        await dlg.locator('#coupon-pagamento').fill(cen.cupom);
        await dlg.locator('button[aria-label="Aplicar cupom de desconto"]').click(); await p.waitForTimeout(900);
      }
      const direto = dlg.locator("button:visible", { hasText: /finalizar pedido/i }).last(); // dinheiro vai direto ao painel; a mensagem fica no botão opcional
      if (await direto.count()) { await direto.click(); await dlg.locator("#co-recebido a", { hasText: /WhatsApp/ }).first().click(); }
      else await dlg.locator("a:visible,button:visible", { hasText: /enviar pedido|prefiro finalizar pelo whatsapp/i }).last().click(); await p.waitForTimeout(1500);
      if (!wa.length) throw new Error("WhatsApp não abriu");
      const msg = decodeURIComponent(wa.at(-1).split("text=")[1] || "");
      const linha = (re) => (msg.split("\n").find((l) => re.test(l)) || "");
      if (process.env.DEBUG) console.log(msg);
      const loja = { total: centavos(linha(/^\W*TOTAL\b/i).split(/TOTAL:?/i)[1] || ""), frete: linha(/^\W*Frete/i) };
      const items = cen.itens.map(([prod, qty]) => ({ productId: porSlug(prod.slug).id, flavor: prod.sabor || null, qty }));
      const srv = servidor({ items, couponCode: cen.cupom, delivery: cen.entrega === "retirada" ? "retirada" : "entrega", cep: cen.entrega === "retirada" ? undefined : cen.entrega, paymentMethod: cen.pag, phone: TEL, installments: cen.pag === "cartao" ? 3 : 1 });
      await p.waitForTimeout(300);
      const cop = painel.length ? JSON.parse(painel.at(-1)) : null;
      const numMsg = (msg.match(/#\s*(\d{4,})/) || [])[1];
      if (cop) require("fs").writeFileSync(`/tmp/copia-painel-${res.length}.json`, JSON.stringify(cop));
      const copiaOk = !!cop && cop.totalCents === loja.total && cop.ref === numMsg && cop.items.length === cen.itens.length && painel.length === 1;
      const ok = loja.total === srv.totalCents && copiaOk;
      res.push([ok ? "OK" : "DIVERGE", cen.nome, `loja ${loja.total} x servidor ${srv.totalCents}`, `frete servidor ${srv.shippingStatus}/${srv.shippingFeeCents} · loja "${loja.frete.trim()}"`, `painel: ${cop ? `${painel.length}x ref ${cop.ref}/${numMsg} total ${cop.totalCents}` : "NÃO recebeu"}`, erros.join(" | ")]);
    } catch (e) {
      res.push(["FALHA", cen.nome, e.message.split("\n")[0].slice(0, 160), "", erros.join(" | ")]);
      await p.screenshot({ path: `/tmp/precos-${MODO}-${res.length}.png` }).catch(() => {});
    }
    await ctx.close();
  }
  await b.close();
  for (const r of res) console.log(r.filter(Boolean).join(" | "));
  const ruins = res.filter((r) => r[0] !== "OK").length;
  console.log(`${MODO}: ${res.length - ruins}/${res.length} cenários batem com o servidor`);
  process.exit(ruins ? 1 : 0);
})();
