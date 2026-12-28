// Endereço completo na entrega (Fernando 28/12): nenhum campo vazio, nem traço ou ponto no lugar, deixa o pedido seguir.
// Uso: node endereco-completo.cjs <pasta do site> . FOTOS=<pasta> grava as telas. Nada sai daqui: tudo é interceptado.
const { chromium, devices } = require("playwright");
const http = require("node:http"), fs = require("node:fs"), path = require("node:path");
const RAIZ = path.resolve(process.argv[2] || path.join(__dirname, "../../.."));
const TIPOS = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".json": "application/json", ".webp": "image/webp", ".jpg": "image/jpeg", ".png": "image/png", ".svg": "image/svg+xml" };
const dados = JSON.parse(fs.readFileSync(path.join(RAIZ, "dados.json"), "utf8"));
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
    const { defaultBrowserType, ...o } = opt; const ctx = await b.newContext({ ...o, deviceScaleFactor: process.env.FOTOS ? 2 : 1 }); const wa = [], erros = [];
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
      if ((simples || comSabor) && forma && entrega) {
      const D = p.locator("[role=dialog]"), seguir = () => D.locator("button:visible", { hasText: /^\s*(?:continuar|finalizar compra|ir para o pagamento)/i }).last().click();
      await p.waitForTimeout(800); await seguir();
      await D.locator("input[name=customerName]").fill("Teste da Trava"); await D.locator("input[name=customerPhone]").pressSequentially("81999998888");
      for (const [n, v] of [["email", "teste@exemplo.com.br"], ["cpf", "52998224725"]]) { const i = D.locator(`input[name=${n}]:visible`); if (await i.count()) await i.fill(v); }
      await seguir(); await p.waitForTimeout(500);
      const be = D.locator("button:visible", { hasText: /^\s*Entrega/ }).first(); if (await be.count()) await be.click();
      const campo = (n) => D.locator(`input[name=${n}]`), botao = (t) => D.locator("button:visible", { hasText: t }).first();
      const cheio = { cep: "54430-050", street: "Rua Teste", addressNumber: "100", complement: "Casa", neighborhood: "Candeias", city: "Jaboatão", state: "PE" };
      await campo("cep").fill(cheio.cep); await p.waitForTimeout(1500); for (const n in cheio) if (n !== "cep") await campo(n).fill(cheio[n]);
      if (process.env.FOTOS) { await campo("complement").fill("Apto 301"); await campo("street").evaluate((e) => e.scrollIntoView({ block: "start" })); await p.mouse.wheel(0, -60); await p.waitForTimeout(500); await p.screenshot({ path: `${process.env.FOTOS}/${modo}-apto.png` }); await campo("complement").fill("Casa"); }
      const ruins = [["cep", ["", "54430"]], ["street", ["", " ", "."]], ["addressNumber", ["", "-", ".", "abc"]], ["complement", ["", "-", "Apto", "ap. "]], ["neighborhood", ["", "-"]], ["city", ["", "."]], ["state", ["", "P", "--"]]];
      for (const [n, vs] of ruins) {
        for (const v of vs) {
          await campo(n).fill(v); await seguir(); await p.waitForTimeout(250);
          const parou = await campo("street").isVisible(), aviso = (await D.locator("[role=alert]:visible").allInnerTexts()).join(" ");
          confere(parou && aviso.length > 5, `${modo}: ${n} "${v}" não passa: ${aviso}`);
          if (process.env.FOTOS && n === "complement" && v === "") { await p.waitForTimeout(700); await p.screenshot({ path: `${process.env.FOTOS}/${modo}-aviso.png` }); }
        }
        await campo(n).fill(cheio[n]); if (n === "cep") { await p.waitForTimeout(1500); await campo("street").fill(cheio.street); }
      }
      await botao(/^\s*Sem número/).click(); confere((await campo("addressNumber").inputValue()) === "S/N", `${modo}: Sem número preenche S/N`);
      await botao(/^\s*Apartamento\s*$/).click(); confere(await campo("complement").evaluate((e) => e === document.activeElement), `${modo}: Apartamento leva o cursor ao campo`);
      await p.keyboard.type("301"); confere((await campo("complement").inputValue()) === "Apto 301", `${modo}: escreve Apto 301`);
      await seguir(); await D.locator("label:visible,button:visible", { hasText: FORMAS[forma] }).first().click();
      await D.locator("a:visible,button:visible", { hasText: /enviar pedido/i }).last().click();
      for (let i = 0; i < 20 && !wa.length; i++) await p.waitForTimeout(250);
      confere(/Rua Teste, S\/N/.test(wa[0] ?? "") && /Apto 301/.test(wa[0] ?? ""), `${modo}: a mensagem leva o endereço completo`);
      }
    } catch (e) { confere(false, `${modo}: ${e.message.split("\n")[0].slice(0, 200)}`); }
    confere(!erros.length, `${modo}: sem erro de JavaScript ${erros.join(" | ").slice(0, 300)}`);
    await ctx.close();
  }));
  await b.close(); servidor.close(); process.exit(falhas ? 1 : 0);
})();
