// Teste rápido da trava: com os dados que vão ao ar, o cliente consegue abrir a loja, um produto, o carrinho e mandar o pedido?
// Uso: node fumaca.cjs <pasta do site> . Celular e PC. Nada sai daqui: WhatsApp, servidor e CEP são interceptados.
// Segue as escolhas do painel (formas de pagamento, entrega, retirada, e-mail e CPF): desligar uma opção não pode reprovar.
// VARIAR='{"loja":{"retiradaAtiva":false}}' testa com outra configuração (usado por fumaca-config.cjs).
// CANAL=chrome usa o Chrome já instalado na máquina (GitHub Actions).
const { chromium, devices } = require("playwright");
const http = require("node:http"), fs = require("node:fs"), path = require("node:path");
const RAIZ = path.resolve(process.argv[2] || path.join(__dirname, "../../.."));
const TIPOS = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".json": "application/json", ".webp": "image/webp", ".jpg": "image/jpeg", ".png": "image/png", ".svg": "image/svg+xml" };
const dados = JSON.parse(fs.readFileSync(path.join(RAIZ, "dados.json"), "utf8"));
// Pagamento online ligado (meta pagamento-servidor): o Pix vira "Pagar com Pix" e o pedido segue pelo "Prefiro finalizar pelo WhatsApp"
const ONLINE = /<meta name="pagamento-servidor"/.test(fs.readFileSync(path.join(RAIZ, "index.html"), "utf8"));
const junta = (a, b) => { for (const k in b) b[k] && typeof b[k] === "object" && !Array.isArray(b[k]) ? junta((a[k] ??= {}), b[k]) : (a[k] = b[k]); };
if (process.env.VARIAR) junta(dados.config, JSON.parse(process.env.VARIAR));
const servidor = http.createServer((q, r) => {
  if (q.url.split("?")[0] === "/dados.json") { r.writeHead(200, { "content-type": "application/json" }); return r.end(JSON.stringify(dados)); }
  let f = path.join(RAIZ, decodeURIComponent(q.url.split("?")[0])); if (fs.existsSync(f) && fs.statSync(f).isDirectory()) f = path.join(f, "index.html");
  fs.readFile(f, (e, d) => { r.writeHead(e ? 404 : 200, { "content-type": TIPOS[path.extname(f)] || "text/plain" }); r.end(e ? "" : d); });
});
const pastas = fs.readdirSync(path.join(RAIZ, "produto"));
const slugDe = (p) => pastas.find((d) => d.endsWith("-" + String(p.sku).toLowerCase()));
const { loja = {}, pagamento = {} } = dados.config, aceita = pagamento.metodosAceitos ?? {};
const retirada = loja.retiradaAtiva !== false, entrega = loja.entregaAtiva !== false;
const FORMAS = { pix: /^\s*Pix/i, dinheiro: /Dinheiro/i, cartao: /^\s*Cart/i }, forma = Object.keys(FORMAS).find((k) => aceita[k]);
const ocultas = new Set(dados.config.categoriasOcultas ?? []);
// produtos com foto, com estoque e na vitrine: um simples e um com sabor (o que existir)
const bons = dados.produtos.filter((p) => p.at !== false && !p.pc && p.img && !ocultas.has(p.c) && slugDe(p));
const simples = bons.find((p) => !(p.v ?? []).length && p.st > 0);
const comSabor = bons.find((p) => (p.v ?? []).length > 1 && p.v.some((v) => v.st > 0 && v.at !== false));
(async () => {
  await new Promise((ok) => servidor.listen(0, ok)); const BASE = `http://localhost:${servidor.address().port}`;
  const b = await chromium.launch(process.env.CANAL ? { channel: process.env.CANAL } : {}); let falhas = 0;
  const confere = (ok, n) => { if (!ok) falhas++; console.log(`${ok ? "ok   " : "FALHA"} ${n}`); };
  if (!simples && !comSabor) console.log("aviso: nenhum produto com estoque; só a página inicial é testada");
  await Promise.all([["celular", devices["iPhone 13"]], ["pc", { viewport: { width: 1366, height: 768 } }]].map(async ([modo, opt]) => {
    const { defaultBrowserType, ...o } = opt; const ctx = await b.newContext({ ...o, deviceScaleFactor: 1 }); const wa = [], erros = [];
    await ctx.route((u) => u.hostname !== "localhost", (r) => {
      const u = new URL(r.request().url());
      if (/^(wa\.me|api\.whatsapp\.com)$/.test(u.hostname)) { wa.push(decodeURIComponent(u.href)); return r.fulfill({ body: "ok" }); }
      if (/workers\.dev$/.test(u.hostname)) return r.fulfill({ status: 200, body: r.request().method() === "POST" ? "{}" : '{"ativo":false}', headers: { "Access-Control-Allow-Origin": "*", "Content-Type": "application/json" } });
      return r.abort();
    });
    const p = await ctx.newPage(); p.setDefaultTimeout(15000); p.on("pageerror", (e) => erros.push(e.message));
    try {
      await p.goto(BASE + "/"); await p.locator("main article, main button:visible").first().waitFor();
      confere(true, `${modo}: a página inicial abre com produtos`);
      for (const prod of [simples, comSabor].filter(Boolean)) {
        await p.goto(`${BASE}/produto/${slugDe(prod)}/`); await p.locator("main h1").first().waitFor();
        const sabor = (prod.v ?? []).find((v) => v.st > 0 && v.at !== false);
        if (sabor) await p.locator("main button").filter({ hasText: new RegExp(`^\\s*${sabor.l.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}`) }).first().click();
        await p.locator("button:visible").filter({ hasText: /^\s*comprar(\s*[•·].*)?\s*$/i }).last().click();
        await p.locator("[role=dialog]").first().waitFor();
        confere(true, `${modo}: ${prod.sku}${sabor ? " (com sabor)" : ""} entra no carrinho`);
      }
      if ((simples || comSabor) && forma && (retirada || entrega)) {
      const D = p.locator("[role=dialog]"), seguir = () => D.locator("button:visible", { hasText: /^\s*(?:continuar|finalizar compra|ir para o pagamento)/i }).last().click();
      await p.waitForTimeout(800); await seguir();
      await D.locator("input[name=customerName]").fill("Teste da Trava"); await D.locator("input[name=customerPhone]").pressSequentially("81999998888");
      for (const [n, v] of [["email", "teste@exemplo.com.br"], ["cpf", "52998224725"]]) { const i = D.locator(`input[name=${n}]:visible`); if (await i.count()) await i.fill(v); }
      await seguir(); await p.waitForTimeout(500);
      if (retirada) { const b1 = D.locator("button:visible", { hasText: /Retirada/ }).first(); if (await b1.count()) await b1.click(); }
      else {
        const cep = D.locator("input[name=cep]"); await cep.pressSequentially("54430050"); await p.waitForTimeout(1500);
        for (const [n, v] of [["street", "Rua Teste"], ["neighborhood", "Candeias"], ["addressNumber", "100"]]) { const i = D.locator(`input[name=${n}]`); if ((await i.count()) && !(await i.inputValue())) await i.fill(v); }
      }
      await p.waitForTimeout(300); await seguir();
      await D.locator("label:visible,button:visible", { hasText: FORMAS[forma] }).first().click(); await p.waitForTimeout(300);
      if (ONLINE && forma === "pix") confere((await D.locator("button:visible", { hasText: /pagar com pix/i }).count()) > 0, `${modo}: com o pagamento online ligado, o Pix mostra "Pagar com Pix"`);
      // dinheiro: a loja manda direto ao painel e o WhatsApp fica opcional (26/12; o painel pode desligar)
      const direto = D.locator("button:visible", { hasText: /finalizar pedido/i }).last();
      if (forma === "dinheiro" && (await direto.count())) { await direto.click(); await D.locator("#co-recebido a", { hasText: /WhatsApp/ }).first().click(); }
      else await D.locator("a:visible,button:visible", { hasText: /enviar pedido|prefiro finalizar pelo whatsapp/i }).last().click();
      for (let i = 0; i < 20 && !wa.length; i++) await p.waitForTimeout(250);
      confere(/TOTAL:? ?R\$/i.test(wa[0] ?? ""), `${modo}: o pedido abre o WhatsApp com o total (${retirada ? "retirada" : "entrega"}, ${forma})`);
      } else console.log(`aviso: ${modo}: sem produto, forma de pagamento ou entrega ligada; pedido não testado`);
    } catch (e) { confere(false, `${modo}: ${e.message.split("\n")[0].slice(0, 200)}`); }
    confere(!erros.length, `${modo}: sem erro de JavaScript ${erros.join(" | ").slice(0, 300)}`);
    await ctx.close();
  }));
  await b.close(); servidor.close(); process.exit(falhas ? 1 : 0);
})();
