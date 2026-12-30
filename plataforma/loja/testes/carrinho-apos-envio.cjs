// Pedido enviado em aparelho lento (24/12): o WhatsApp abre antes de a loja atualizar a tela, e o carrinho não pode voltar cheio.
// Envia um pedido com o processador normal e bem lento, volta para a loja e confere: carrinho vazio e pedido guardado para o "comprar de novo".
// Também confere a entrega em CEP de fora da base da loja: o fechamento não pode ficar esperando a internet.
// Uso: node carrinho-apos-envio.cjs <pasta do site>. Nada sai daqui: WhatsApp e servidor são interceptados.
const { chromium, devices } = require("playwright");
const fs = require("node:fs"), path = require("node:path");
const RAIZ = path.resolve(process.argv[2] || path.join(__dirname, "../../..")), BASE = "http://loja.teste";
const TIPOS = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".json": "application/json", ".webp": "image/webp", ".jpg": "image/jpeg", ".png": "image/png", ".svg": "image/svg+xml" };
(async () => {
  const b = await chromium.launch(process.env.CANAL ? { channel: process.env.CANAL } : {}); let falhas = 0;
  const enviar = async (lentidao, longe) => {
    const { defaultBrowserType, ...o } = devices["iPhone 13"], ctx = await b.newContext({ ...o, deviceScaleFactor: 1 });
    let consultas = 0;
    await ctx.route("**/*", (r) => {
      const u = new URL(r.request().url());
      if (u.hostname === "viacep.com.br") return consultas++ ? undefined : r.fulfill({ json: { logradouro: "Avenida Paulista", bairro: "Bela Vista", localidade: "São Paulo", uf: "SP" }, headers: { "Access-Control-Allow-Origin": "*" } }); // da segunda vez em diante, a internet não responde
      if (/^(wa\.me|api\.whatsapp\.com)$/.test(u.hostname)) return r.fulfill({ body: "ok", contentType: "text/html" });
      if (/workers\.dev$/.test(u.hostname)) return r.fulfill({ json: { ativo: false }, headers: { "Access-Control-Allow-Origin": "*" } });
      if (u.origin !== BASE) return r.abort();
      let f = path.join(RAIZ, decodeURIComponent(u.pathname));
      if (u.pathname === "/dados.json") f = path.join(__dirname, "../../servidor/testes/amostra/dados.json");
      else if (!fs.existsSync(f) || fs.statSync(f).isDirectory()) f = path.join(RAIZ, "index.html");
      return r.fulfill({ body: fs.readFileSync(f), contentType: TIPOS[path.extname(f)] || "text/plain" });
    });
    const p = await ctx.newPage(); p.setDefaultTimeout(20000);
    const D = p.locator("[role=dialog]"), toca = async (l) => { await l.evaluate((e) => e.click()); await p.waitForTimeout(600); };
    const seguir = () => toca(D.locator("button:visible", { hasText: /^\s*(?:continuar|finalizar compra|ir para o pagamento)/i }).last());
    await p.goto(BASE + "/produto/creatina-100-210g-byopure-byo025/");
    await toca(p.locator("button:visible").filter({ hasText: /^\s*comprar(\s*[•·].*)?\s*$/i }).last());
    await seguir(); await D.locator("input[name=customerName]").fill("Teste da Loja"); await D.locator("input[name=customerPhone]").fill("81999998888");
    await seguir();
    if (longe) { await toca(D.locator("#co-receber button", { hasText: /Entrega/ })); await D.locator("input[name=cep]").pressSequentially("01310100"); await p.waitForTimeout(1500); await D.locator("input[name=addressNumber]").fill("100"); } else await toca(D.locator("button:visible", { hasText: /Retirada/ }).first());
    await seguir();
    await toca(D.locator("label:visible,button:visible", { hasText: /^\s*Pix/i }).first());
    const antes = await p.evaluate(() => JSON.parse(localStorage.getItem("drgiga-carrinho")).length);
    const cdp = await ctx.newCDPSession(p); await cdp.send("Emulation.setCPUThrottlingRate", { rate: lentidao });
    await D.locator("a:visible,button:visible", { hasText: /enviar pedido|prefiro finalizar pelo whatsapp/i }).last().evaluate((e) => e.click()); await p.waitForURL(/wa\.me|whatsapp/);
    await cdp.send("Emulation.setCPUThrottlingRate", { rate: 1 }); await p.goto(BASE + "/"); await p.locator("main article").first().waitFor();
    const depois = await p.evaluate(() => ["drgiga-carrinho", "drgiga-pedidos"].map((k) => JSON.parse(localStorage.getItem(k) || "[]").length));
    await ctx.close(); return { antes, carrinho: depois[0], pedidos: depois[1] };
  };
  for (const [nome, lentidao, longe] of [["normal", 1], ["lento", 6], ["muito lento", 20], ["normal, entrega em CEP de fora", 1, true]]) {
    let r; try { r = await enviar(lentidao, longe); } catch (e) { r = { erro: e.message.split("\n")[0] }; }
    const ok = r.antes === 1 && r.carrinho === 0 && r.pedidos === 1; if (!ok) falhas++;
    console.log(`${ok ? "ok   " : "FALHA"} aparelho ${nome}: carrinho vazio e pedido guardado depois do envio ${JSON.stringify(r)}`);
  }
  await b.close(); process.exit(falhas ? 1 : 0);
})();
