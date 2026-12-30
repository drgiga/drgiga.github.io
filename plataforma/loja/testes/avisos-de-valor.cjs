// Dois valores que a tela mostrava diferente do pedido (corrigidos em 24/12 com ok do Fernando):
// 1) Pix desligado e dinheiro ligado: o carrinho e a finalização mostram o mesmo desconto que vai no pedido, sem falar em Pix;
// 2) cupom da loja toda com "leve mais": a faixa do topo diz quanto falta para o frete grátis só com o maior dos dois descontos.
// Uso: node avisos-de-valor.cjs <pasta do site>. Nada sai daqui: WhatsApp e servidor são interceptados.
const { chromium, devices } = require("playwright");
const fs = require("node:fs"), path = require("node:path");
const RAIZ = path.resolve(process.argv[2] || path.join(__dirname, "../../..")), BASE = "http://loja.teste";
const TIPOS = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".json": "application/json", ".webp": "image/webp", ".jpg": "image/jpeg", ".png": "image/png", ".svg": "image/svg+xml" };
const AMOSTRA = fs.readFileSync(path.join(__dirname, "../../servidor/testes/amostra/dados.json"), "utf8");
const SKU = "BYO025", ENDERECO = "/produto/creatina-100-210g-byopure-byo025/";
const real = (c) => "R$ " + (c / 100).toFixed(2).replace(".", ",").replace(/\B(?=(\d{3})+,)/g, "."), limpa = (s) => s.replace(/[\u00a0\s]+/g, " ");
(async () => {
  const b = await chromium.launch(process.env.CANAL ? { channel: process.env.CANAL } : {}); let falhas = 0;
  const confere = (nome, ok, viu) => { if (!ok) falhas++; console.log(`${ok ? "ok   " : "FALHA"} ${nome}${ok ? "" : ": " + viu}`); };
  // abre a loja com a configuração pedida, põe creatinas no carrinho e chega ao pagamento
  const ate = async (ajuste, qtd) => {
    const dados = JSON.parse(AMOSTRA), produto = dados.produtos.find((p) => p.sku === SKU); produto.st = null; ajuste(dados.config);
    const { defaultBrowserType, ...o } = devices["iPhone 13"], ctx = await b.newContext({ ...o, deviceScaleFactor: 1 }); let zap = "";
    await ctx.route("**/*", (r) => {
      const u = new URL(r.request().url());
      if (/^(wa\.me|api\.whatsapp\.com)$/.test(u.hostname)) { zap = limpa(u.searchParams.get("text") || ""); return r.fulfill({ body: "ok", contentType: "text/html" }); }
      if (/workers\.dev$/.test(u.hostname)) return r.fulfill({ json: { ativo: false }, headers: { "Access-Control-Allow-Origin": "*" } });
      if (u.origin !== BASE) return r.abort();
      if (u.pathname === "/dados.json") return r.fulfill({ json: dados });
      let f = path.join(RAIZ, decodeURIComponent(u.pathname)); if (!fs.existsSync(f) || fs.statSync(f).isDirectory()) f = path.join(RAIZ, "index.html");
      return r.fulfill({ body: fs.readFileSync(f), contentType: TIPOS[path.extname(f)] || "text/plain" });
    });
    const p = await ctx.newPage(); p.setDefaultTimeout(20000);
    const D = p.locator("[role=dialog]"), toca = async (l) => { await l.evaluate((e) => e.click()); await p.waitForTimeout(900); };
    const seguir = () => toca(D.locator("button:visible", { hasText: /^\s*(?:continuar|finalizar compra|ir para o pagamento)/i }).last());
    await p.goto(BASE + ENDERECO);
    for (let i = 1; i < qtd; i++) await toca(p.locator("[role=group][aria-label^=Quantidade] button").last());
    await toca(p.locator("button:visible").filter({ hasText: /^\s*comprar(\s*[•·].*)?\s*$/i }).last());
    const texto = async () => { await p.waitForTimeout(1500); return limpa(await D.first().innerText()); }, carrinho = await texto();
    await seguir(); await D.locator("input[name=customerName]").fill("Teste da Loja"); await D.locator("input[name=customerPhone]").fill("81999998888"); await seguir();
    const cupom = async (codigo) => {
      const campo = D.locator('#coupon-pagamento'); if (!(await campo.count())) await toca(D.locator("button:visible", { hasText: /cupom/i }).first());
      await campo.fill(codigo); await toca(D.locator('button[aria-label="Aplicar cupom de desconto"]')); await p.waitForTimeout(800);
    };
    return { p, D, cupom, toca, seguir, texto, carrinho, dados, preco: produto.pp ?? produto.pr, zap: () => zap, fim: () => ctx.close() };
  };

  for (const pixLigado of [false, true]) {
    const t = await ate((c) => { c.pagamento.metodosAceitos = { pix: pixLigado, dinheiro: true, cartao: true, online: false }; }, 1), nome = pixLigado ? "Pix e dinheiro" : "só dinheiro (Pix desligado)";
    const certo = real(t.preco - Math.round((t.preco * 5) / 100));
    confere(`${nome}: carrinho mostra ${certo}`, t.carrinho.includes(certo) && /\bPix\b/.test(t.carrinho) === pixLigado, t.carrinho.slice(0, 700));
    await t.toca(t.D.locator("button:visible", { hasText: /Retirada/ }).first()); await t.seguir();
    await t.toca(t.D.locator("button:visible", { hasText: /Dinheiro/ }).first()); const tela = await t.texto();
    confere(`${nome}: pagamento em dinheiro mostra 5% de desconto e ${certo}`, tela.includes(certo) && /5% de desconto/.test(tela), tela.slice(0, 900));
    await t.toca(t.D.locator("button:visible", { hasText: /finalizar pedido/i }).last()); // dinheiro vai direto ao painel; a mensagem fica no botão opcional
    await t.D.locator("#co-recebido a", { hasText: /WhatsApp/ }).first().evaluate((e) => e.click()); await t.p.waitForURL(/wa\.me|whatsapp/);
    confere(`${nome}: mensagem do pedido com ${certo}`, t.zap().includes(certo) && /Desconto em dinheiro \(5%\)/.test(t.zap()), t.zap()); await t.fim();
  }

  // cupom de 10% que não soma com o desconto à vista de 5%: vale o cupom, e o aviso só fala em Pix se a loja aceita Pix
  for (const pixLigado of [false, true]) {
    const t = await ate((c) => { c.pagamento.metodosAceitos = { pix: pixLigado, dinheiro: true, cartao: true, online: false }; c.cupons = [{ codigo: "TESTE10", tipo: "percent", valor: 10, min: null, ativo: true, somaComPix: false }]; }, 1);
    await t.toca(t.D.locator("button:visible", { hasText: /Retirada/ }).first()); await t.seguir(); await t.cupom("TESTE10");
    await t.toca(t.D.locator("button:visible", { hasText: /Dinheiro/ }).first()); const tela = await t.texto(), aviso = `não soma com o desconto ${pixLigado ? "do Pix e do dinheiro" : "do dinheiro"}.`;
    confere(`cupom que não soma, Pix ${pixLigado ? "ligado" : "desligado"}: "${aviso}"`, tela.includes(aviso), tela.slice(0, 900)); await t.fim();
  }

  // 3 creatinas: o leve mais dá 8% e o cupom 10%. Vale só o cupom, sobre o preço cheio. O frete grátis vai a R$ 1.000 para sempre faltar.
  const t = await ate((c) => { c.descontoQuantidade = { ativo: true, faixas: [{ min: 2, pct: 5 }, { min: 3, pct: 8 }], skus: [SKU], acumulaComPromocao: true }; c.cupons = [{ codigo: "TESTE10", tipo: "percent", valor: 10, min: null, ativo: true }]; for (const f of c.frete.faixasKm) f.freteGratisAPartirDeCentavos = 100000; }, 3);
  await t.toca(t.D.locator("#co-receber button", { hasText: /Entrega/ }));
  const cep = t.D.locator("input[name=cep]"); await cep.pressSequentially("54430050"); await t.p.waitForTimeout(2000);
  for (const [n, v] of [["street", "Rua Teste"], ["neighborhood", "Bairro Teste"], ["city", "Cidade Teste"], ["state", "PE"], ["addressNumber", "100"]]) { const i = t.D.locator(`input[name=${n}]:visible`); if ((await i.count()) && !(await i.inputValue())) await i.fill(v); }
  await t.seguir(); await t.cupom("TESTE10");
  await t.p.goto(BASE + "/"); await t.p.locator("main article").first().waitFor(); await t.p.waitForTimeout(1500);
  const cheio = t.preco * 3, falta = real(100000 - (cheio - Math.round(cheio * 0.1))), topo = limpa(await t.p.locator("body").innerText()).match(/Faltam R\$ [\d.,]+/)?.[0] ?? "sem aviso";
  confere(`faixa do topo: faltam ${falta}`, topo === "Faltam " + falta, topo); await t.fim();
  await b.close(); process.exit(falhas ? 1 : 0);
})().catch((e) => { console.log("FALHA", e.message); process.exit(1); });
