// Avise-me quando chegar (27/12): a janela pede e-mail ou WhatsApp, manda ao painel e guarda o cancelar; desligado some; sem painel, vale o de antes.
// Uso: servidor na raiz (porta 8080), node aviseme.cjs
const { chromium, devices } = require("playwright");
const fs = require("fs"), path = require("path");
const BASE = process.env.BASE || "http://localhost:8080", FOTO = process.env.FOTO, RAIZ = path.resolve(__dirname, "../../..");
const dados = JSON.parse(fs.readFileSync(path.join(RAIZ, "dados.json"), "utf8")), pastas = fs.readdirSync(path.join(RAIZ, "produto"));
const slugDe = (p) => pastas.find((d) => d.endsWith("-" + String(p.sku).toLowerCase()));
const prod = dados.produtos.find((p) => p.at !== false && p.v?.length >= 2 && slugDe(p)), CORS = { "Access-Control-Allow-Origin": "*" };
const res = [], ok = (c, n, d) => res.push([!!c, n, d]);
(async () => {
  if (!prod) { console.log("FALHA sem produto de teste"); process.exit(1); }
  const b = await chromium.launch(), sabor = prod.v[0].l;
  // tudo: o produto inteiro esgotado; senão, só o primeiro sabor
  const abrir = async ({ avise, tudo = true, falha, pc }) => {
    const ctx = await b.newContext(pc ? { viewport: { width: 1280, height: 850 } } : { ...devices["iPhone 13"], deviceScaleFactor: FOTO ? 2 : 1 }), mandou = [], erros = [];
    await ctx.route((u) => /viacep|brasilapi|google\./.test(u.hostname), (r) => r.abort());
    await ctx.route((u) => /workers\.dev$/.test(u.hostname), async (r) => {
      const c = new URL(r.request().url()).pathname;
      if (c === "/api/estoque") return r.fulfill({ status: 200, contentType: "application/json", headers: CORS, body: JSON.stringify({ ativo: true, p: { [prod.id]: { st: tudo ? 0 : 9, v: Object.fromEntries(prod.v.map((v, i) => [v.l, tudo || !i ? 0 : 9])) } }, ...(avise ? { avise } : {}) }) });
      if (c.startsWith("/api/avise")) { mandou.push([c, JSON.parse(r.request().postData())]); if (falha && mandou.length === 1) return r.fulfill({ status: 429, headers: CORS, contentType: "application/json", body: '{"erro":"Muitos pedidos agora."}' }); return r.fulfill({ status: 200, headers: CORS, contentType: "application/json", body: '{"ok":true,"token":"tk-1"}' }); }
      r.fulfill({ status: 200, body: "{}", headers: CORS });
    });
    const p = await ctx.newPage(); p.setDefaultTimeout(6000); p.on("pageerror", (e) => erros.push(e.message));
    await p.goto(`${BASE}/produto/${slugDe(prod)}/`); await p.locator("main").first().waitFor(); await p.waitForTimeout(1200);
    return { ctx, p, mandou, erros, bt: p.locator("main button", { hasText: /avise-me/i }), jan: p.getByRole("dialog", { name: "Avise-me quando chegar" }) };
  };
  const fechar = async (t, n) => { ok(!t.erros.length, n + ": sem erro de JavaScript", t.erros); await t.ctx.close(); };
  { const t = await abrir({ avise: { ativo: true, email: true }, falha: true }), url = t.p.url();
    await t.bt.first().click(); await t.jan.waitFor(); if (FOTO) { await t.p.waitForTimeout(500); await t.p.screenshot({ path: FOTO + "/loja-pedir.png" }); }
    await t.jan.getByText("Quero ser avisado").click(); ok(/Deixe seu e-mail ou seu WhatsApp/.test(await t.jan.innerText()) && !t.mandou.length, "vazio: pede um dos dois, sem mandar nada");
    await t.jan.locator("#avm-email").fill("ana@"); await t.jan.getByText("Quero ser avisado").click(); ok(/Confira o e-mail/.test(await t.jan.innerText()), "e-mail incompleto é avisado");
    await t.jan.locator("#avm-email").fill("ana@exemplo.com"); await t.jan.getByText("Quero ser avisado").click(); await t.jan.getByText("Muitos pedidos agora.").waitFor({ timeout: 3000 }); ok(true, "recusa do painel aparece e o que ele escreveu fica");
    await t.jan.getByText("Quero ser avisado").click(); await t.jan.getByText("Pronto, aviso ligado!").waitFor({ timeout: 3000 });
    ok(t.mandou[1][1].produto === prod.id && t.mandou[1][1].email === "ana@exemplo.com" && t.mandou[1][1].telefone === "", "mandou produto e e-mail", t.mandou[1]);
    if (FOTO) { await t.p.waitForTimeout(600); await t.p.screenshot({ path: FOTO + "/loja-pronto.png" }); }
    await t.p.goBack(); await t.jan.waitFor({ state: "hidden", timeout: 3000 }); ok(t.p.url() === url, "Voltar do celular fecha a janela e fica no produto", t.p.url());
    await t.p.reload(); await t.p.waitForTimeout(1500); await t.p.locator("main button", { hasText: /avis/i }).first().click(); await t.jan.getByText("Cancelar aviso").click(); await t.jan.waitFor({ state: "hidden", timeout: 3000 });
    ok(t.mandou.at(-1)[0] === "/api/avise/cancelar" && t.mandou.at(-1)[1].token === "tk-1", "reabriu a loja e cancelou no painel", t.mandou.at(-1));
    await t.bt.first().click(); ok((await t.jan.locator("#avm-email").inputValue()) === "ana@exemplo.com", "não digita o e-mail de novo"); await fechar(t, "com e-mail"); }
  { const t = await abrir({ avise: { ativo: true, email: false }, tudo: false }); 
    ok(await t.bt.count(), "sabor esgotado com outros à venda: tem Avise-me"); if (await t.bt.count()) { await t.p.locator("main button", { hasText: sabor }).first().click(); await t.jan.waitFor(); ok(!(await t.jan.locator("#avm-email").count()), "sem domínio: só WhatsApp");
      if (FOTO) { await t.p.waitForTimeout(500); await t.p.screenshot({ path: FOTO + "/loja-so-whats.png" }); }
      await t.jan.locator("#avm-telefone").fill("81988887777"); await t.jan.getByText("Quero ser avisado").click(); await t.jan.getByText("Pronto, aviso ligado!").waitFor({ timeout: 3000 }); ok(t.mandou[0][1].sabor === sabor && t.mandou[0][1].telefone === "81988887777", "mandou o sabor e o WhatsApp", t.mandou[0]); }
    await fechar(t, "só WhatsApp"); }
  { const t = await abrir({ avise: { ativo: false, email: false } }); ok(!(await t.bt.count()) && /esgotad/i.test(await t.p.locator("main").innerText()), "desligado no painel: some o botão, continua esgotado"); await fechar(t, "desligado"); }
  { const t = await abrir({}); await t.bt.first().click(); await t.p.waitForTimeout(400); ok(!(await t.jan.count()) && !t.mandou.length && /aviso|avis/i.test(await t.p.evaluate(() => localStorage.getItem("drgiga-avise") || "")) === false && (await t.p.evaluate(() => JSON.parse(localStorage.getItem("drgiga-avise") || "[]").length)) === 1, "painel sem resposta: guarda no aparelho, como antes"); await fechar(t, "sem painel"); }
  { const t = await abrir({ avise: { ativo: true, email: true }, pc: true }); await t.bt.first().click(); await t.jan.waitFor(); if (FOTO) { await t.p.waitForTimeout(500); await t.p.screenshot({ path: FOTO + "/loja-pc.png" }); } await t.p.keyboard.press("Escape"); await t.p.waitForTimeout(500); ok(!(await t.jan.count()), "computador: Esc fecha"); await fechar(t, "computador"); }
  await b.close();
  for (const [c, n, d] of res) console.log(c ? "ok   " : "FALHA", n, c || d === undefined ? "" : JSON.stringify(d));
  process.exit(res.every((r) => r[0]) ? 0 : 1);
})().catch((e) => { for (const [c, n] of res) console.log(c ? "ok   " : "FALHA", n); console.log("FALHA", e.message); process.exit(1); });
