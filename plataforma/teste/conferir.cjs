// Confere o ambiente de teste no navegador: a loja vende, o pedido chega ao painel de teste, o Publicar muda só a loja de teste
// e nada conversa com a loja, o servidor, o WhatsApp ou o Olist de verdade.
// Uso: NODE_PATH=plataforma/servidor/node_modules SENHA=teste-local-123 node plataforma/teste/conferir.cjs [endereço]
// Sem SENHA confere só a parte aberta (loja, telas e travas). FOTOS=<pasta> guarda imagens das telas.
const { chromium, devices } = require("playwright");
const BASE = (process.argv[2] ?? "http://localhost:8787").replace(/\/+$/, ""), { SENHA, FOTOS } = process.env;
const PERMITIDOS = /^(fonts\.(googleapis|gstatic)\.com|viacep\.com\.br|brasilapi\.com\.br|tile\.openstreetmap\.org)$/;
let falhas = 0;
const confere = (ok, n, extra = "") => { if (!ok) falhas++; console.log(`${ok ? "ok   " : "FALHA"} ${n}${ok ? "" : " " + String(extra).slice(0, 1200)}`); };

(async () => {
  const b = await chromium.launch(), { defaultBrowserType, ...cel } = devices["iPhone 13"];
  const ctx = await b.newContext(cel), fora = new Set(), erros = [];
  await ctx.route((u) => u.origin !== new URL(BASE).origin && /^https?:$/.test(u.protocol), (r) => { const h = new URL(r.request().url()).hostname; if (!PERMITIDOS.test(h)) fora.add(h); return r.abort(); });
  const p = await ctx.newPage(); p.setDefaultTimeout(20000); p.on("pageerror", (e) => erros.push(e.message));
  const foto = async (n) => { if (FOTOS) await p.screenshot({ path: `${FOTOS}/${n}.png` }); };
  const api = (m, c, corpo) => p.evaluate(async ([m, c, corpo]) => { const r = await fetch(c, { method: m, headers: { "Content-Type": "application/json" }, body: corpo ? JSON.stringify(corpo) : undefined }); return { st: r.status, j: await r.json().catch(() => null) }; }, [m, c, corpo]);
  try {
    const rd = await ctx.request.get(BASE + "/dados.json"), txt = await rd.text();
    if (!txt.startsWith("{")) throw new Error(`/dados.json devolveu ${rd.status()} ${JSON.stringify(rd.headers()).slice(0, 400)} ${txt.replace(/\s+/g, " ").slice(0, 600)}`);
    const dados = JSON.parse(txt);
    const ocultas = new Set(dados.config.categoriasOcultas ?? []);
    const prod = dados.produtos.find((x) => x.at !== false && !x.pc && x.img && !ocultas.has(x.c) && !(x.v ?? []).length && x.st > 1);

    const ini = await ctx.request.get(BASE + "/");
    confere(/connect-src 'self'/.test(ini.headers()["content-security-policy"] ?? "") && /noindex/.test(ini.headers()["x-robots-tag"] ?? ""), "páginas com a trava do navegador e fora do Google", JSON.stringify(ini.headers()));
    const texto = (await ini.text()) + (await (await ctx.request.get(BASE + "/app.js")).text()) + (await (await ctx.request.get(BASE + "/painel/real.js")).text());
    confere(!/drgiga\.github\.io|drgiga-plataforma\.|wa\.me\//.test(texto), "nenhum endereço de verdade na loja e no painel");
    confere((await ctx.request.get(BASE + "/ajustes/")).status() === 404, "páginas que gravam na loja de verdade ficaram de fora");
    confere((await ctx.request.post(BASE + "/api/teste/recomecar", { headers: { Origin: BASE } })).status() === 401, "recomeçar exige login");

    await p.goto(BASE + "/teste/"); await p.getByText("Ambiente de teste").first().waitFor(); await foto("1-central");
    await p.goto(BASE + "/"); await p.locator("main article, main button:visible").first().waitFor(); await p.waitForTimeout(800); await foto("2-loja");
    confere(await p.getByText("TESTE", { exact: true }).count() === 1, "a loja mostra a marca TESTE");

    // compra completa até a tela do WhatsApp
    const slug = prod.n.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 80).replace(/-+$/g, "") + "-" + prod.sku.toLowerCase();
    await p.goto(`${BASE}/produto/${slug}/`); await p.locator("main h1").first().waitFor();
    await p.locator("button:visible").filter({ hasText: /^\s*comprar(\s*[•·].*)?\s*$/i }).last().click();
    const D = p.locator("[role=dialog]"), seguir = () => D.locator("button:visible", { hasText: /^\s*(?:continuar|finalizar compra|ir para o pagamento)/i }).last().click();
    await D.first().waitFor(); await p.waitForTimeout(800); await seguir();
    const nome = "Compra de Teste " + String(Date.now()).slice(-5);
    await D.locator("input[name=customerName]").fill(nome); await D.locator("input[name=customerPhone]").pressSequentially("81900001234");
    await seguir(); await p.waitForTimeout(500);
    await D.locator("button:visible", { hasText: /Retirada/ }).first().click(); await p.waitForTimeout(300); await seguir();
    await D.locator("label:visible,button:visible", { hasText: /^\s*Pix/i }).first().click(); await p.waitForTimeout(300);
    await D.locator("a:visible,button:visible", { hasText: /enviar pedido|prefiro finalizar pelo whatsapp/i }).last().click();
    await p.waitForURL(/\/teste\/zap\//); await foto("3-whatsapp");
    confere(/TOTAL/i.test(await p.locator("pre").innerText()), "o pedido termina na tela de WhatsApp de teste, com o total");

    if (SENHA) {
      await p.goto(BASE + "/painel/"); await p.locator("#rl-e").fill("teste@exemplo.com"); await p.locator("#rl-s").fill(SENHA); await foto("4-login");
      await p.locator("#rl-login form button:not([type=button])").click(); await p.locator("#rl-login").waitFor({ state: "detached" }); await p.waitForTimeout(2500); await foto("5-painel");
      const ped = await api("GET", "/api/admin/pedidos?completo=1");
      confere(ped.j?.itens?.some((x) => x.nome === nome), "o pedido da loja de teste chegou ao painel de teste", JSON.stringify(ped).slice(0, 200));
      const pr = (await api("GET", "/api/admin/produtos?completo=1")).j.itens.find((x) => x.id === prod.id);
      const est = await api("POST", "/api/admin/estoque", { produtoId: prod.id, modo: "E", quantidade: 1, motivo: "teste" });
      const dep = (await api("GET", "/api/admin/produtos?completo=1")).j.itens.find((x) => x.id === prod.id);
      confere(est.st === 200 && dep.estoque === pr.estoque + 1, "o estoque muda no painel de teste", JSON.stringify(est));
      const letra = structuredClone(dados.config.letreiroTopo), promo = prod.pr - 100;
      const pub = await api("POST", "/api/admin/config/publicar", { config: { letreiroTopo: letra }, produtos: [{ id: prod.id, preco_promo: promo }] });
      const novo = await (await ctx.request.get(BASE + "/dados.json")).json();
      confere(pub.j?.publicado === true && novo.produtos.find((x) => x.id === prod.id).pp === promo, "Publicar muda a loja de teste na hora", JSON.stringify(pub));
      const integ = (await api("GET", "/api/admin/integracoes")).j;
      confere(integ && !integ.asaas.chave && !integ.olist.app && !integ.olist.conectado, "sem chave do Olist nem de pagamento", JSON.stringify(integ));
      const rec = await api("POST", "/api/teste/recomecar"), zero = await (await ctx.request.get(BASE + "/dados.json")).json();
      const ped2 = await api("GET", "/api/admin/pedidos?completo=1");
      confere(rec.j?.ok && ped2.j.itens.length === rec.j.pedidos && !ped2.j.itens.some((x) => x.nome === nome) && zero.produtos.find((x) => x.id === prod.id).pp === prod.pp, "recomeçar volta tudo ao começo e mantém o login", JSON.stringify([rec, ped2.st]));
    } else console.log("aviso: sem SENHA, o painel não foi conferido");
  } catch (e) { confere(false, "parou no meio:", e.message); await foto("erro"); }
  confere(!fora.size, "nenhuma chamada para fora do ambiente de teste", [...fora].join(", "));
  confere(!erros.length, "sem erro de JavaScript", erros.join(" | "));
  await b.close(); process.exit(falhas ? 1 : 0);
})();
