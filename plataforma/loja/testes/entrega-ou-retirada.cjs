// Entrega ou retirada (Fernando, 30/12): nada vem marcado, o cliente sempre toca; sem tocar, não passa e a tela explica.
// Confere: cliente novo, cliente que volta (só o lembrete da última escolha), mesma compra (o toque fica), compra seguinte
// (escolhe de novo) e loja com uma opção só (já vale). Uso: [FOTO=<pasta>] node entrega-ou-retirada.cjs <pasta do site>
const { chromium, devices } = require("playwright");
const fs = require("node:fs"), path = require("node:path");
const RAIZ = path.resolve(process.argv[2] || path.join(__dirname, "../../..")), BASE = "http://loja.teste", FOTO = process.env.FOTO;
const TIPOS = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".json": "application/json", ".webp": "image/webp", ".jpg": "image/jpeg", ".png": "image/png", ".svg": "image/svg+xml" };
const DADOS = JSON.parse(fs.readFileSync(path.join(__dirname, "../../servidor/testes/amostra/dados.json")));
let falhas = 0; const ok = (c, m) => { if (!c) falhas++; console.log(c ? "ok   " : "FALHA", m); };
(async () => {
  const b = await chromium.launch(process.env.CANAL ? { channel: process.env.CANAL } : {});
  for (const [modo, aparelho] of [["celular", devices["iPhone 13"]], ["pc", { viewport: { width: 1366, height: 800 } }]]) {
    const abrir = async (loja, cliente) => {
      const { defaultBrowserType, ...o } = aparelho, ctx = await b.newContext({ ...o, deviceScaleFactor: FOTO ? 2 : 1 }), wa = [], erros = [];
      await ctx.route("**/*", (r) => {
        const u = new URL(r.request().url());
        if (/^(wa\.me|api\.whatsapp\.com)$/.test(u.hostname)) { wa.push(decodeURIComponent(u.href)); return r.fulfill({ body: "ok", contentType: "text/html" }); }
        if (/workers\.dev$/.test(u.hostname)) return r.fulfill({ json: { ativo: false }, headers: { "Access-Control-Allow-Origin": "*" } });
        if (u.origin !== BASE) return r.abort();
        if (u.pathname === "/dados.json") return r.fulfill({ json: { ...DADOS, config: { ...DADOS.config, loja: { ...DADOS.config.loja, retiradaAtiva: true, entregaAtiva: true, ...loja } } } });
        let f = path.join(RAIZ, decodeURIComponent(u.pathname));
        if (!fs.existsSync(f) || fs.statSync(f).isDirectory()) f = path.join(RAIZ, "index.html");
        return r.fulfill({ body: fs.readFileSync(f), contentType: TIPOS[path.extname(f)] || "text/plain" });
      });
      const p = await ctx.newPage(); p.setDefaultTimeout(15000); p.on("pageerror", (e) => erros.push(e.message));
      if (cliente) { await p.goto(BASE + "/robots.txt"); await p.evaluate((c) => localStorage.setItem("drgiga-cliente", JSON.stringify(c)), cliente); }
      const D = p.locator("[role=dialog]"), t = {
        p, D, wa, erros, ctx,
        toca: async (l) => { await l.evaluate((e) => e.click()); await p.waitForTimeout(500); },
        seguir: () => t.toca(D.locator("button:visible", { hasText: /^\s*(?:continuar|finalizar compra|ir para o pagamento)/i }).last()),
        op: (n) => D.locator("#co-receber button", { hasText: n }), titulo: () => D.locator("h2").first().innerText(),
        marcadas: () => D.locator('#co-receber button[aria-pressed="true"]').count(),
        comprar: async () => { await p.goto(BASE + "/produto/creatina-100-210g-byopure-byo025/"); await t.toca(p.locator("button:visible").filter({ hasText: /^\s*comprar(\s*[•·].*)?\s*$/i }).last()); await p.waitForTimeout(700); await t.seguir(); },
        dados: async () => { await D.locator("input[name=customerName]").fill("Maria Silva"); await D.locator("input[name=customerPhone]").fill("81999998888"); await t.seguir(); },
        foto: async (n) => { if (FOTO) { await p.waitForTimeout(700); await p.screenshot({ path: `${FOTO}/${modo}-${n}.png` }); } },
      };
      return t;
    };
    try {
      let t = await abrir(); await t.comprar(); await t.dados();
      ok((await t.marcadas()) === 0 && !(await t.D.locator("#co-cep").count()), `${modo}: cliente novo, nada marcado e sem campo de endereço`); await t.foto("1-nada-marcado");
      await t.seguir();
      ok(/2\. Entrega/.test(await t.titulo()) && /Escolha como quer receber/.test(await t.D.innerText()), `${modo}: sem escolher não passa e explica`); await t.foto("2-tentou-continuar");
      await t.toca(t.op("Retirada"));
      ok((await t.marcadas()) === 1 && !/Escolha como quer receber/.test(await t.D.innerText()), `${modo}: ao tocar, marca e o aviso sai`);
      await t.toca(t.op("Entrega")); await t.D.locator("#co-cep").fill("54430050"); await t.p.waitForTimeout(1500); await t.D.locator("#co-number").fill("120"); await t.foto("3-entrega");
      await t.seguir();
      ok(/3\. Pagamento/.test(await t.titulo()) && /Entrega no seu endereço/.test(await t.D.locator("[data-como-recebe]").innerText()), `${modo}: o pagamento diz que é entrega`);
      ok(/, 120/.test(await t.D.locator("[data-onde-recebe]:visible").first().innerText()), `${modo}: o endereço aparece junto do botão`); await t.foto("4-pagamento-entrega");
      // fecha para escolher mais produtos e volta: o toque desta compra continua valendo
      await t.comprar(); ok(!/2\. Entrega/.test(await t.titulo()) || (await t.marcadas()) === 1, `${modo}: na mesma compra não pergunta de novo`);
      if (!/3\. Pagamento/.test(await t.titulo())) await t.seguir();
      await t.toca(t.D.locator("a:visible", { hasText: /enviar pedido|prefiro finalizar pelo whatsapp/i }).last()); await t.p.waitForTimeout(500);
      ok(/Entrega/i.test(t.wa[0] ?? "") && !/Retirada na loja/.test(t.wa[0]), `${modo}: o WhatsApp vai como entrega`);
      await t.comprar();
      ok(/2\. Entrega/.test(await t.titulo()) && (await t.marcadas()) === 0, `${modo}: na compra seguinte escolhe de novo, sem pular para o pagamento`);
      ok(/última escolha/.test(await t.op("Entrega").innerText()) && !/última escolha/.test(await t.op("Retirada").innerText()), `${modo}: lembra a última escolha sem marcar`); await t.foto("5-ja-comprou");
      await t.toca(t.op("Retirada")); await t.seguir();
      ok(/Retirada na loja/.test(await t.D.locator("[data-como-recebe]").innerText()), `${modo}: o pagamento diz que é retirada`); await t.foto("6-pagamento-retirada");
      ok(!t.erros.length, `${modo}: sem erro de JavaScript ${t.erros.join("|")}`); await t.ctx.close();
      for (const [n, loja, campo] of [["entrega", { retiradaAtiva: false }, true], ["retirada", { entregaAtiva: false }, false]]) {
        t = await abrir(loja, { name: "Ana", phone: "(81) 99999-7777", delivery: n === "entrega" ? "retirada" : "entrega" }); await t.comprar();
        if (/1\. /.test(await t.titulo())) await t.seguir();
        if (n === "retirada") ok(/3\. Pagamento/.test(await t.titulo()), `${modo}: só retirada ligada, já vale e quem volta vai direto ao pagamento`);
        else ok((await t.marcadas()) === 1 && (await t.D.locator("#co-cep").count()) === 1, `${modo}: só entrega ligada, já vale`);
        await t.ctx.close();
      }
      // chave desligada no painel (Entrega e retirada): já vem marcada, como antes
      t = await abrir({ escolherEntrega: false }, { name: "Ana", phone: "(81) 99999-7777", delivery: "retirada" }); await t.comprar();
      ok(/3\. Pagamento/.test(await t.titulo()) && /Retirada na loja/.test(await t.D.locator("[data-como-recebe]").innerText()), `${modo}: chave desligada, quem já comprou vai direto com a última escolha`); await t.ctx.close();
      t = await abrir({ escolherEntrega: false }); await t.comprar(); await t.dados();
      ok((await t.marcadas()) === 1 && (await t.D.locator("#co-cep").count()) === 1, `${modo}: chave desligada, cliente novo vê Entrega marcada`); await t.ctx.close();
    } catch (e) { ok(false, `${modo}: ${e.message.split("\n").slice(0, 3).join(" ")}`); }
  }
  await b.close(); process.exit(falhas ? 1 : 0);
})();
