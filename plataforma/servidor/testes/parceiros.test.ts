// Parceiros (22/12): vendas pelo cupom viram crédito na loja; cadastro, percentuais e crédito usado pelo painel real.
import { describe, it, expect, beforeAll, afterAll, vi } from "vitest";
import { calcularPedido } from "../src/preco";
import { createRequire } from "node:module";
import { readFileSync, existsSync } from "node:fs";
import { resolve } from "node:path";
import { ambiente } from "./ambiente";
import worker from "../src/index";
import { importar, exportar } from "../src/catalogo";
import { copiarDoSite } from "../src/espelho-site";
import { publicar } from "../src/publicar";
import { abrirCupomReservado } from "../../loja/src/shim/selo";

const { chromium } = createRequire(import.meta.url)("playwright");
const PUB = resolve(__dirname, "../publico"), BASE = "https://drgiga-plataforma.teste";
const dados = JSON.parse(readFileSync(resolve(__dirname, "./amostra/dados.json"), "utf8"));
let GRAVAR: (() => Response | null) | null = null; // simula o GitHub recusando a gravação
let env: any, fim: any, nav: any, cookie = "", NO_SITE = JSON.stringify(dados);
const prod = dados.produtos.find((p: any) => p.at !== false && !p.v?.length);
const api = async (m: string, c: string, b?: any) => { const r = await worker.fetch(new Request(BASE + c, { method: m, headers: { "Content-Type": "application/json", Cookie: cookie }, body: b ? JSON.stringify(b) : undefined }), env); return { st: r.status, j: (await r.json()) as any }; };
// lê o cupom como a loja lê: o de parceiro está cifrado no arquivo e só abre com o código
const noSite = async (codigo: string) => { const l = JSON.parse(NO_SITE).config.cupons; await abrirCupomReservado(l, codigo); return l.find((c: any) => c.codigo === codigo); };
let ref = 1000;
const pedir = async (extra: any = {}) => {
  const r = await worker.fetch(new Request(BASE + "/api/pedido/site", { method: "POST", body: JSON.stringify({ ref: String(++ref), name: "Cliente Parceiro", phone: "81988881234", delivery: "entrega", paymentMethod: "pix",
    items: [{ productId: prod.id, qty: 1, unitCents: 14900, name: "x" }], subtotalCents: 14900, discountCents: 745, couponCode: "SAMUELNUTRI", typedCoupon: "SAMUELNUTRI", pixDiscountCents: 708, shippingFeeCents: 1000, totalCents: 14447, ...extra }) }), env);
  expect(r.status).toBe(200); return ((await r.json()) as any).id as string;
};
const situacao = (id: string, s: string) => env.DB.prepare("UPDATE pedidos SET situacao=? WHERE id=?").bind(s, id).run();
const SUBIU: Record<string, Buffer> = {};
const parceiro = async () => (await api("GET", "/api/admin/parceiros")).j.itens.find((x: any) => x.cupom === "SAMUELNUTRI");

beforeAll(async () => {
  ({ env, fim } = await ambiente({ SETUP_TOKEN: "codigo-de-instalacao-teste", GITHUB_TOKEN: "chave-de-teste", PUBLICAR_SITE: "ligado" }));
  const antes = globalThis.fetch;
  vi.stubGlobal("fetch", async (url: any, init?: any) => {
    if (String(url).includes("/contents/dados.json")) {
      if (init?.method === "PUT") { const r = GRAVAR?.(); if (r) return r; }
      if (init?.method === "PUT") NO_SITE = Buffer.from(JSON.parse(init.body).content, "base64").toString();
      return new Response(JSON.stringify({ sha: "s", content: Buffer.from(NO_SITE).toString("base64") }));
    }
    if (String(url).startsWith("https://drgiga.github.io/dados.json")) return new Response(NO_SITE);
    // fotos: guarda o que subiu para o site
    const ft = String(url).match(/\/contents\/(parceiros\/[^?]+)/);
    if (ft) { if (init?.method === "PUT") { SUBIU[ft[1]] = Buffer.from(JSON.parse(init.body).content, "base64"); return new Response("{}", { status: 201 }); } return new Response("{}", { status: SUBIU[ft[1]] ? 200 : 404 }); }
    return antes(url, init);
  });
  await importar(env, dados, "teste");
  await env.KV.put("dono:estoque", "plataforma"); await env.KV.put("publicado:base", NO_SITE);
  await api("POST", "/api/admin/instalar", { setup: "codigo-de-instalacao-teste", nome: "Dono", email: "d@exemplo.com", senha: "Senha-forte-123" });
  const e = await worker.fetch(new Request(BASE + "/api/admin/entrar", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ email: "d@exemplo.com", senha: "Senha-forte-123" }) }), env);
  cookie = e.headers.get("Set-Cookie")!.split(";")[0];
  nav = await chromium.launch();
});
afterAll(async () => { await nav?.close(); await fim?.(); });

const abrirPainel = async () => {
  const ctx = await nav.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 }), p = await ctx.newPage(); p.setDefaultTimeout(8000);
  const erros: string[] = []; p.on("pageerror", (e: any) => erros.push(String(e))); p.on("dialog", (d: any) => { if (d.type() === "alert") erros.push(d.message()); d.accept(); });
  await ctx.addCookies([{ name: cookie.split("=")[0], value: cookie.slice(cookie.indexOf("=") + 1), url: BASE }]);
  await p.route("**/*", async (rt: any) => {
    const q = rt.request(), u = new URL(q.url());
    if (u.origin !== BASE) return rt.fulfill({ status: 404, body: "" });
    if (u.pathname.startsWith("/painel/")) { const f = resolve(PUB, "." + (u.pathname.endsWith("/") ? u.pathname + "index.html" : u.pathname)); return existsSync(f) ? rt.fulfill({ status: 200, body: readFileSync(f), contentType: f.endsWith(".js") ? "application/javascript" : "text/html" }) : rt.fulfill({ status: 404, body: "" }); }
    const r = await worker.fetch(new Request(q.url(), { method: q.method(), headers: { ...q.headers(), Cookie: cookie }, body: q.postData() ?? undefined }), env);
    await rt.fulfill({ status: r.status, headers: Object.fromEntries(r.headers), body: Buffer.from(await r.arrayBuffer()) });
  });
  // a lista de produtos vem recolhida: o teste abre antes de mexer
  await p.addInitScript(() => new MutationObserver(() => document.querySelectorAll(".rl-dt:not([data-t])").forEach((d: any) => { d.dataset.t = "1"; d.open = true; })).observe(document, { subtree: true, childList: true }));
  return { p, erros };
};

describe("parceiros", () => {
  it("sem login não mostra nem cadastra", async () => {
    const r = await worker.fetch(new Request(BASE + "/api/admin/parceiros"), env);
    expect(r.status).toBe(401);
  });

  it.skipIf(!existsSync(resolve(PUB, "painel/index.html")))("no painel: cadastra, cria o cupom no site, muda os percentuais, conta a venda e usa o crédito", async () => {
    const antigo = await pedir(); // venda feita antes do cadastro também conta
    const { p, erros } = await abrirPainel();
    const foto = async (n: string) => { if (process.env.FOTOS) await p.screenshot({ path: `${process.env.FOTOS}/${n}.png` }); };
    await p.goto(BASE + "/painel/"); await p.waitForSelector("#rl-faixa");
    await p.evaluate(() => (window as any).__painel.go("parceiros", ""));
    await p.waitForSelector("text=Nenhum parceiro ainda");
    await p.click("[data-rpnovo]"); await p.fill("#rpN", "Samuel Nutri"); await p.fill("#rpC", "samuelnutri");
    expect(await p.inputValue("#rpP")).toBe("8"); // crédito do nutricionista (Fernando, 22/12); o desconto do cliente ele preenche
    await p.click("[data-rpok]"); expect((await api("GET", "/api/admin/parceiros")).j.itens.length).toBe(0);
    expect(await p.inputValue("#rpO1")).toBe("linha"); // nutricionista: por padrão o cupom vale em uma linha só
    await p.fill("#rpD", "5"); await p.fill("#rpP", "5"); await p.click("[data-rpok]"); // sem escolher a marca não salva
    expect((await api("GET", "/api/admin/parceiros")).j.itens.length).toBe(0);
    await p.selectOption("#rpO1", "loja"); await p.waitForTimeout(400); await foto("1-cadastro");
    await p.click("[data-rpok]"); await p.waitForSelector("text=O parceiro ganha 5%");
    expect(JSON.parse(NO_SITE).config.cupons.find((c: any) => c.codigo === "SAMUELNUTRI")).toMatchObject({ tipo: "percent", valor: 5, ativo: true });
    expect(JSON.parse(NO_SITE).config.cupons.length).toBe(dados.config.cupons.length + 1);
    expect(await parceiro()).toMatchObject({ vendido: 13447, aLiberar: 672, saldo: 0 });
    // os dois percentuais mudam aqui; a venda anterior continua com 5%
    await p.click("[data-rpedit]"); await p.fill("#rpD", "7,5"); await p.fill("#rpP", "6"); await p.click("[data-rpok]");
    await p.waitForSelector("text=O parceiro ganha 6%");
    expect(JSON.parse(NO_SITE).config.cupons.find((c: any) => c.codigo === "SAMUELNUTRI").valor).toBe(7.5);
    await p.click("[data-close]");
    await situacao(antigo, "entregue");
    // leve mais venceu: o pedido vem sem cupom com desconto, mas conta para o parceiro, já com 6%
    await pedir({ couponCode: "", discountCents: 0, subtotalCents: 22077, pixDiscountCents: 1104, totalCents: 21973 });
    await p.evaluate(() => (window as any).__painel.go("inicio", "")); await p.click('[data-go="crm"]:visible'); await p.click('[data-go="parceiros"]:visible');
    await p.waitForSelector("[data-rpver]"); await expect.poll(() => p.textContent(".pxbig")).toContain("6,72");
    expect(await parceiro()).toMatchObject({ saldo: 672, aLiberar: Math.round(20973 * 0.06) });
    expect(await p.textContent(".pxhero")).toContain("Crédito na loja, não é dinheiro"); await foto("2-parceiros");
    await p.click("[data-rpver]"); await p.waitForTimeout(400); await foto("3-ficha");
    await p.click("[data-rpuso]"); await p.fill("#rpV", "5,00"); await p.fill("#rpO", "1 barra"); await p.click("[data-rpusook]");
    await p.waitForSelector("[data-rpdesf]"); expect(await parceiro()).toMatchObject({ usado: 500, saldo: 172 });
    await p.click("[data-rpdesf]"); await expect.poll(async () => (await parceiro()).saldo).toBe(672); await p.waitForSelector("[data-rpdesf]", { state: "detached" }); // a ficha se redesenha depois de o servidor gravar
    // cupom só na linha: escolhe a marca, tira um produto e ganha a página com link
    expect(await p.textContent(".rl-pg")).toContain("Vale na loja toda");
    const linha = dados.produtos.filter((x: any) => x.b === "Byopure");
    await p.click("[data-rpedit]"); await p.selectOption("#rpO1", "linha"); await p.selectOption("#rpM", "Byopure");
    expect(await p.textContent("#rpQt")).toBe(`${linha.length} de ${linha.length} no cupom`);
    await p.click(`[data-rpsku="${linha[0].sku}"]`); expect(await p.textContent("#rpQt")).toBe(`${linha.length - 1} de ${linha.length} no cupom`);
    await p.locator("#rpO1").scrollIntoViewIfNeeded(); await foto("4-linha");
    await p.click("[data-rpok]"); await p.waitForSelector("[data-rpzap]"); await p.waitForTimeout(400); await foto("5-ficha-link");
    const c = (await noSite("SAMUELNUTRI"));
    expect(c).toMatchObject({ valor: 7.5, ativo: true, pagina: { nome: "Samuel Nutri", titulo: "Indicação do nutricionista", marca: "Byopure" } });
    expect([...c.skus].sort()).toEqual(linha.slice(1).map((x: any) => x.sku).sort());
    // no arquivo público não dá para ler código, nome do parceiro nem os produtos; código errado não abre
    expect(JSON.stringify(JSON.parse(NO_SITE).config.cupons)).not.toMatch(/samuel|nutricionista|pagina|Byopure|BYO/i); expect(await noSite("OUTRO")).toBeUndefined();
    // publicar de novo não muda nada, e copiar o site de volta para o painel não perde o cupom
    expect(await publicar(env, "simular", "teste")).toMatchObject({ muda: false, conflitos: [] });
    const antesCopia = (await exportar(env)).config.cupons; await copiarDoSite(env, "teste", true);
    expect((await exportar(env)).config.cupons).toEqual(antesCopia);
    expect(await p.textContent(".rl-pg .lk")).toBe("drgigasuplementos.com.br/?nutri=SAMUELNUTRI");
    expect(await p.textContent(".sbody")).toContain(`em ${linha.length - 1} dos ${linha.length} produtos da linha Byopure`);
    // abrir e salvar sem mudar nada mantém a lista; mudar só o desconto também
    await p.click("[data-rpedit]"); expect(await p.isChecked(`[data-rpsku="${linha[0].sku}"]`)).toBe(false);
    await p.fill("#rpD", "8"); await p.click("[data-rpok]"); await p.waitForSelector("text=8% para o cliente");
    const c2 = (await noSite("SAMUELNUTRI")); expect({ ...c2, valor: 7.5 }).toEqual(c);
    // o crédito passa a contar só os produtos do cupom
    const antes = (await parceiro()).vendas.length, b = linha[1], fora = linha[0];
    const item = (x: any, v: number) => ({ productId: x.id, flavor: x.v?.[0]?.l ?? null, qty: 1, unitCents: v, name: x.n, sku: x.v?.[0]?.sku ?? x.sku });
    await pedir({ items: [item(b, 10000), item(fora, 5000)], subtotalCents: 15000, discountCents: 800, pixDiscountCents: 710, totalCents: 14490 });
    expect((await parceiro()).vendas[0].base).toBe(9200 - Math.round((710 * 9200) / 14200));
    await pedir({ items: [item(fora, 5000)], subtotalCents: 5000, discountCents: 0, couponCode: "", pixDiscountCents: 250, totalCents: 5750 });
    expect((await parceiro()).vendas.length).toBe(antes + 1); // sem produto do cupom não é venda do parceiro
    // volta para a loja toda: a lista e a página saem do site
    await p.click("[data-rpedit]"); await p.selectOption("#rpO1", "loja"); await p.click("[data-rpok]"); await p.waitForSelector("text=Vale na loja toda");
    const c3 = (await noSite("SAMUELNUTRI")); expect([c3.skus, c3.pagina]).toEqual([undefined, undefined]);
    expect(erros).toEqual([]);
  }, 60000);

  it.skipIf(!existsSync(resolve(PUB, "painel/index.html")))("padrão dos nutricionistas: preenche os próximos cadastros, muda em um lugar só e não mexe em quem já existe", async () => {
    // a migração 0022 monta o padrão com os produtos que estão no banco (linha Byopure menos o Byohydro 907g)
    const sql = readFileSync(resolve(__dirname, "../migrations/0022_parceiro_padrao.sql"), "utf8").replace(/--.*$/gm, "").split(";").slice(1, 3);
    for (const q of sql) await env.DB.prepare(q).run();
    const linha = dados.produtos.filter((x: any) => x.b === "Byopure"), padrao = async () => (await api("GET", "/api/admin/parceiros")).j.padroes.nutri;
    const d0 = await padrao();
    expect(d0).toMatchObject({ desconto: 20, credito: 8, marca: "Byopure", titulo: "Indicação do nutricionista", pcts: { BYO74: 15, BYO28: 15, BYO08: 15, BYO55: 15, BYO91: 15, BYO37: 15 } });
    expect([...d0.skus].sort()).toEqual(linha.map((x: any) => x.sku).filter((x: string) => x !== "BYO20").sort());
    expect((await api("PUT", "/api/admin/parceiros/padrao/nutri", { ...d0, skus: [] })).st).toBe(400);
    expect((await api("PUT", "/api/admin/parceiros/padrao/outro", d0)).st).toBe(400);
    expect((await worker.fetch(new Request(BASE + "/api/admin/parceiros/padrao/nutri", { method: "PUT", body: JSON.stringify(d0) }), env)).status).toBe(401);

    const { p, erros } = await abrirPainel(), foto = async (n: string) => { if (process.env.FOTOS) { await p.waitForTimeout(500); await p.screenshot({ path: `${process.env.FOTOS}/${n}.png` }); } };
    await p.goto(BASE + "/painel/"); await p.waitForSelector("#rl-faixa"); await p.evaluate(() => (window as any).__painel.go("parceiros", ""));
    await p.waitForSelector("[data-rppad]"); expect(await p.textContent("[data-rppad]")).toContain("20% para o cliente · 8% de crédito"); await foto("p1-lista");
    // cadastro novo: só nome e cupom, o resto já vem do padrão
    await p.click("[data-rpnovo]");
    const campos = () => p.evaluate(() => ["rpD", "rpP", "rpO1", "rpM", "rpPt"].map((i) => (document.getElementById(i) as any).value));
    expect(await campos()).toEqual(["20", "8", "linha", "Byopure", "Indicação do nutricionista"]);
    expect(await p.isChecked('[data-rpsku="BYO20"]')).toBe(false); expect(await p.textContent("#rpQt")).toBe(`${linha.length - 1} de ${linha.length} no cupom`);
    // outro tipo não herda o padrão do nutricionista, e o que já foi digitado fica
    await p.fill("#rpN", "Maria Nutri"); await p.fill("#rpC", "marianutri"); await p.selectOption("#rpT", "acad");
    expect([await p.inputValue("#rpD"), await p.inputValue("#rpO1"), await p.inputValue("#rpN"), await p.inputValue("#rpC")]).toEqual(["5", "loja", "Maria Nutri", "MARIANUTRI"]);
    await p.selectOption("#rpT", "nutri"); expect(await campos()).toEqual(["20", "8", "linha", "Byopure", "Indicação do nutricionista"]); await foto("p2-novo");
    await p.click('[data-rpok="0"]'); await p.waitForSelector("[data-rpzap]"); await foto("p3-ficha");
    const maria = await noSite("MARIANUTRI");
    expect(maria).toMatchObject({ valor: 20, tipo: "percent", ativo: true, pagina: { nome: "Maria Nutri", titulo: "Indicação do nutricionista", marca: "Byopure" } });
    expect(maria.somaComPix).toBeUndefined(); expect(maria.skus.includes("BYO20")).toBe(false); expect(maria.skus.length).toBe(linha.length - 1);
    expect(JSON.stringify(JSON.parse(NO_SITE).config.cupons)).not.toMatch(/maria/i);
    // desconto próprio de um produto na ficha dela: vai para o cupom, volta preenchido e sai quando fica em branco
    const alvo = linha.find((x: any) => x.sku === "BYO10"), px = `[data-rppct="${alvo.sku}"]`, precoDe = () => p.evaluate((s: string) => (document.querySelector(s) as any).closest(".rl-pi").querySelector(".rl-pv").textContent.replace(/\u00a0/g, " "), px);
    const rs = (v: number) => "R$ " + (v / 100).toFixed(2).replace(".", ","), cheio = alvo.pp ?? alvo.pr;
    await p.click("[data-rpedit]"); expect(await p.isDisabled('[data-rppct="BYO20"]')).toBe(true); const c20 = cheio - Math.round(cheio * 0.2);
    expect(await precoDe()).toBe(`Sem cupom${rs(cheio)}Cartão${rs(c20)}Pix ou dinheiro${rs(c20 - Math.round(c20 * 0.05))}`);
    await p.fill(px, "12,5"); expect(await precoDe()).toContain(rs(cheio - Math.round(cheio * 0.125))); await p.locator(px).scrollIntoViewIfNeeded(); await foto("p5-produto");
    await p.fill(px, "95"); await p.click("[data-rpok]:not([data-rpok='0'])"); expect((await noSite("MARIANUTRI")).pcts).toEqual(d0.pcts); // recusado
    await p.fill(px, "12,5"); await p.click("[data-rpok]:not([data-rpok='0'])"); await p.waitForSelector("[data-rpzap]");
    expect(await noSite("MARIANUTRI")).toMatchObject({ valor: 20, pcts: { ...d0.pcts, BYO10: 12.5 } }); expect(await p.textContent(".sheet")).toContain("7 com desconto próprio");
    await p.click("[data-rpedit]"); expect(await p.inputValue(px)).toBe("12,5"); await p.fill(px, ""); await p.click("[data-rpok]:not([data-rpok='0'])"); await p.waitForSelector("[data-rpzap]");
    expect((await noSite("MARIANUTRI")).pcts).toEqual(d0.pcts);
    await p.click("[data-close]");
    // o preço mostrado em cada produto = o que o servidor cobra por 1 unidade no cartão e no Pix, dentro e fora do cupom
    await p.click("[data-rppad]");
    const telaPrecos = await p.evaluate(() => [...document.querySelectorAll(".rl-pi")].map((l: any) => ({ sku: l.querySelector("[data-rpsku]").dataset.rpsku, v: [...l.querySelectorAll(".rl-pv b")].map((b: any) => Number(b.textContent.replace(/\D/g, ""))) })));
    const semEstoque = JSON.parse(JSON.stringify(dados)); semEstoque.config.cupons = [{ codigo: "P", ativo: true, tipo: "percent", valor: d0.desconto, skus: d0.skus, pcts: d0.pcts }];
    for (const x of semEstoque.produtos) { x.st = null; for (const v of x.v ?? []) v.st = null; }
    expect(telaPrecos.length).toBe(linha.length);
    for (const t of telaPrecos) {
      const x = linha.find((y: any) => y.sku === t.sku); if (x.at === false || x.pc) continue;
      const total = async (paymentMethod: any) => (await calcularPedido(semEstoque, { items: [{ productId: x.id, flavor: x.v?.[0]?.l ?? null, qty: 1 }], couponCode: "P", delivery: "retirada", paymentMethod, phone: "81999999999" }, { jaComprou: async () => false, usosCupom: async () => 0, coordsCep: async () => null, hoje: "2026-12-24" })).totalCents;
      expect(t, t.sku).toEqual({ sku: t.sku, v: [x.pp ?? x.pr, await total("cartao"), await total("pix")] });
    }
    // busca: em qualquer ordem, sem acento e por SKU; o que ela esconde continua no cupom, e "só estes" mexe só no que aparece
    const vis = () => p.$$eval(".rl-pi:not([hidden]) [data-rpsku]", (l: any[]) => l.map((x) => x.dataset.rpsku));
    const marcados = () => p.$$eval("[data-rpsku]:checked", (l: any[]) => l.length), antesBusca = await marcados();
    await p.evaluate(() => { (document.querySelector(".rl-dt") as any).open = true; }); await p.locator("#rpBusca").scrollIntoViewIfNeeded(); const topo = async () => (await p.locator("#rpBusca").boundingBox())!.y, y0 = await topo();
    await p.fill("#rpBusca", "907g 2w"); expect(await vis()).toEqual(["BYO10"]); expect(await p.isVisible("#rpNada")).toBe(false); expect(await topo()).toBe(y0); expect(await marcados()).toBe(antesBusca);
    await p.click("[data-rptodos]"); expect(await marcados()).toBe(antesBusca - 1); await p.click("[data-rptodos]"); expect(await marcados()).toBe(antesBusca);
    await p.fill("#rpBusca", "MAGNÉSIO"); expect((await vis()).length).toBeGreaterThan(0); await p.fill("#rpBusca", "byo37"); expect(await vis()).toEqual(["BYO37"]);
    await p.fill("#rpBusca", "xyz"); expect(await vis()).toEqual([]); expect(await p.isVisible("#rpNada")).toBe(true); expect(await p.isDisabled("[data-rptodos]")).toBe(true);
    // número errado num produto escondido pela busca: ao salvar, ele volta a aparecer com o aviso
    await p.fill("#rpBusca", ""); await p.fill(px, "95"); await p.fill("#rpBusca", "byo37"); await p.click("[data-rppadok]"); expect(await p.isVisible(px)).toBe(true); expect(await p.inputValue("#rpBusca")).toBe("");
    await p.click("[data-close]");
    // muda o padrão: vale para o próximo, não para a Maria
    await p.click("[data-rppad]"); await p.fill("#rpD", "15"); await p.fill("#rpP", "7"); await p.click(`[data-rpsku="${linha[0].sku}"]`); await p.fill(px, "10"); await foto("p4-padrao"); await p.click("[data-rppadok]");
    await expect.poll(async () => (await padrao()).desconto).toBe(15); expect((await padrao()).skus.length).toBe(linha.length - 2); expect((await padrao()).pcts).toEqual({ BYO10: 10 });
    await expect.poll(() => p.textContent("[data-rppad]")).toContain("15% para o cliente");
    expect((await noSite("MARIANUTRI")).valor).toBe(20); expect((await api("GET", "/api/admin/parceiros")).j.itens.find((x: any) => x.cupom === "MARIANUTRI").pct).toBe(8);
    await p.click("[data-rpnovo]"); expect((await campos()).slice(0, 2)).toEqual(["15", "7"]); expect(await p.inputValue(px)).toBe("10"); expect(await p.isChecked(`[data-rpsku="${linha[0].sku}"]`)).toBe(false);
    await p.click("[data-close]");
    expect(erros).toEqual([]);
    const id = (await api("GET", "/api/admin/parceiros")).j.itens.find((x: any) => x.cupom === "MARIANUTRI").id; await api("DELETE", "/api/admin/parceiros/" + id);
  }, 60000);

  it.skipIf(!existsSync(resolve(PUB, "painel/index.html")))("preços da lista = servidor com Pix em 0%, Pix ou dinheiro desligado, condição escondida e cupom que não soma", async () => {
    const x = dados.produtos.find((y: any) => y.sku === "BYO10"), ctx = { jaComprou: async () => false, usosCupom: async () => 0, coordsCep: async () => null, hoje: "2026-12-24" };
    const casos = [
      { pix: 0, aceita: { pix: true, cartao: true, dinheiro: true }, rotulos: ["Sem cupom", "Com o cupom"] },
      { pix: 5, visivel: false, aceita: { pix: true, cartao: true, dinheiro: true }, rotulos: ["Sem cupom", "Com o cupom"] },
      { pix: 5, aceita: { pix: false, cartao: true, dinheiro: true }, rotulos: ["Sem cupom", "Cartão", "Dinheiro"] },
      { pix: 7.5, aceita: { pix: true, cartao: true, dinheiro: false }, rotulos: ["Sem cupom", "Cartão", "Pix"] },
      { pix: 5, aceita: { pix: false, cartao: true, dinheiro: false }, rotulos: ["Sem cupom", "Com o cupom"] },
      { pix: 5, soma: false, aceita: { pix: true, cartao: true, dinheiro: true }, rotulos: ["Sem cupom", "Cartão", "Pix ou dinheiro"] },
      { pix: 30, soma: false, aceita: { pix: true, cartao: true, dinheiro: true }, rotulos: ["Sem cupom", "Cartão", "Pix ou dinheiro"] }, // o Pix sozinho vence o cupom
    ];
    for (const k of casos) {
      const d = JSON.parse(JSON.stringify(dados)), onde = JSON.stringify(k);
      for (const y of d.produtos) { y.st = null; for (const v of y.v ?? []) v.st = null; }
      Object.assign(d.config.pagamento.metodosAceitos, k.aceita); Object.assign(d.config.pagamento.condicoes, { descontoPixPercentual: k.pix, visivel: k.visivel !== false });
      d.config.cupons = [{ codigo: "NAOSOMA", ativo: true, tipo: "percent", valor: 20, skus: ["BYO10"], ...(k.soma === false ? { somaComPix: false } : {}) }];
      const { p, erros } = await abrirPainel();
      await p.route("**/api/admin/config", async (rt: any) => { if (rt.request().method() !== "GET") return rt.fallback(); const r = await (await worker.fetch(new Request(rt.request().url(), { headers: { Cookie: cookie } }), env)).json() as any; const c = r.config ?? r; Object.assign(c, { pagamento: d.config.pagamento, cupons: d.config.cupons }); await rt.fulfill({ json: r }); });
      await p.goto(BASE + "/painel/"); await p.waitForSelector("#rl-faixa"); await p.evaluate(() => (window as any).__painel.go("parceiros", ""));
      await p.waitForSelector("[data-rpnovo]"); await p.click("[data-rpnovo]"); await p.selectOption("#rpO1", "linha"); await p.selectOption("#rpM", "Byopure"); await p.fill("#rpC", "NAOSOMA"); await p.fill("#rpD", "20"); await p.check('[data-rpsku="BYO10"]'); await p.fill('[data-rppct="BYO10"]', "");
      const tela = await p.$eval('[data-rppct="BYO10"]', (i: any) => [...i.closest(".rl-pi").querySelectorAll(".rl-pv span")].map((e: any) => [e.firstChild.textContent, Number(e.querySelector("b").textContent.replace(/\D/g, ""))]));
      const total = async (paymentMethod: any) => (await calcularPedido(d, { items: [{ productId: x.id, flavor: x.v[0].l, qty: 1 }], couponCode: "NAOSOMA", delivery: "retirada", paymentMethod, phone: "81999999999" }, ctx)).totalCents;
      const avista = k.aceita.pix ? "pix" : k.aceita.dinheiro ? "dinheiro" : "cartao", valores = [x.pp ?? x.pr, ...(k.rotulos.length === 3 ? [await total("cartao")] : []), await total(avista)];
      expect(tela, onde).toEqual(k.rotulos.map((r, n) => [r, valores[n]]));
      expect(erros).toEqual([]); await p.context().close();
    }
  }, 60000);

  it.skipIf(!existsSync(resolve(PUB, "painel/index.html")))("link único dos clientes antigos: mesmos descontos, sem crédito, e não mistura com os parceiros", async () => {
    const { p, erros } = await abrirPainel(), foto = async (n: string) => { if (process.env.FOTOS) { await p.waitForTimeout(4500); await p.screenshot({ path: `${process.env.FOTOS}/${n}.png` }); } };
    await env.DB.prepare("DELETE FROM parceiro_padrao").run(); // volta ao padrão que a migração grava
    for (const q of readFileSync(resolve(__dirname, "../migrations/0022_parceiro_padrao.sql"), "utf8").replace(/--.*$/gm, "").split(";").slice(1, 3)) await env.DB.prepare(q).run();
    const pad = (await api("GET", "/api/admin/parceiros")).j.padroes.nutri, topo = () => p.textContent(".pxhero");
    await p.goto(BASE + "/painel/"); await p.waitForSelector("#rl-faixa"); await p.evaluate(() => (window as any).__painel.go("parceiros", ""));
    await p.waitForSelector("[data-rpcli]"); const antes = await topo(); await p.click("[data-rpcli]");
    const cod = await p.inputValue("#rpC"); expect(cod).toMatch(/^PARCEIRO[A-Z2-9]{4}$/);
    expect(await p.locator("#rpP").count()).toBe(0); expect(await p.isVisible("#rpT")).toBe(false); expect(await p.textContent(".sheet")).not.toMatch(/nutricionista|crédito do parceiro/i);
    expect(await p.evaluate(() => ["rpD", "rpM", "rpPt", "rpPn"].map((i) => (document.getElementById(i) as any).value))).toEqual([String(pad.desconto), "Byopure", "Desconto especial para", "Cliente Parceiro Dr. Giga"]);
    await foto("c1-criar"); await p.click('[data-rpok="0"]'); await p.waitForSelector("[data-rpzap]"); await foto("c2-ficha");
    expect(await p.textContent(".rl-pg .lk")).toBe("drgigasuplementos.com.br/?cliente=" + cod); expect(await p.textContent(".sheet")).not.toMatch(/nutricionista|crédito|o parceiro/i);
    const c = await noSite(cod); expect(c).toMatchObject({ tipo: "percent", valor: pad.desconto, pcts: pad.pcts, ativo: true, pagina: { nome: "Cliente Parceiro Dr. Giga", titulo: "Desconto especial para", marca: "Byopure", tipo: "cli" } }); expect(c.skus.sort()).toEqual([...pad.skus].sort());
    expect(NO_SITE).not.toContain(cod); expect(JSON.stringify(JSON.parse(NO_SITE).config.cupons)).not.toMatch(/Cliente Parceiro/);
    // venda: conta para o link, com crédito zero, e o total de crédito dos parceiros não muda
    const b = dados.produtos.find((x: any) => x.sku === "BYO024");
    const ped = await pedir({ couponCode: cod, typedCoupon: cod, items: [{ productId: b.id, flavor: null, qty: 1, unitCents: 10000, name: b.n, sku: b.sku }], subtotalCents: 10000, discountCents: 2000, pixDiscountCents: 400, totalCents: 7600 }); await situacao(ped, "entregue");
    const doLink = async () => (await api("GET", "/api/admin/parceiros")).j.itens.find((x: any) => x.cupom === cod);
    expect(await doLink()).toMatchObject({ tipo: "cli", pct: 0, vendido: 7600, saldo: 0, aLiberar: 0, liberado: 0 });
    await p.click("[data-close]"); await p.evaluate(() => (window as any).__painel.go("inicio", "")); await p.click('[data-go="crm"]:visible'); await p.click('[data-go="parceiros"]:visible');
    const id = (await doLink()).id; await expect.poll(() => p.textContent(`[data-rpver="${id}"]`)).toContain("76,00"); expect(await topo()).toBe(antes); expect(await p.locator("[data-rpcli]").count()).toBe(0); await foto("c3-lista");
    // mudar o desconto dos clientes não mexe no dos nutricionistas
    await p.click(`[data-rpver="${id}"]`); await p.click("[data-rpedit]"); await p.fill("#rpD", "18"); await p.click(`[data-rpok="${id}"]`); await p.waitForSelector("[data-rpzap]");
    expect((await noSite(cod)).valor).toBe(18); expect((await noSite(cod)).pagina.tipo).toBe("cli"); expect((await api("GET", "/api/admin/parceiros")).j.padroes.nutri).toEqual(pad);
    // link pausado: dá para criar outro
    const cs = (await exportar(env)).config.cupons.map((x: any) => (x.codigo === cod ? { ...x, ativo: false } : x));
    expect((await api("POST", "/api/admin/config/publicar", { config: { cupons: cs } })).st).toBe(200);
    await p.reload(); await p.waitForSelector("#rl-faixa"); await p.evaluate(() => (window as any).__painel.go("parceiros", "")); await p.waitForSelector("[data-rpcli]");
    // com crédito e sem crédito não se misturam
    expect((await api("PATCH", `/api/admin/parceiros/${id}`, { nome: "Clientes antigos", tipo: "nutri", pct: 8 })).st).toBe(400);
    expect((await api("PATCH", `/api/admin/parceiros/${(await parceiro()).id}`, { nome: "Samuel Nutri", tipo: "cli" })).st).toBe(400);
    expect(erros).toEqual([]);
  }, 90000);

  it.skipIf(!existsSync(resolve(PUB, "painel/index.html")))("figurinha do parceiro: escolhe, recorta, sobe junto com o cupom, continua ao editar e dá para tirar", async () => {
    const { p, erros } = await abrirPainel(), foto = async (n: string) => { if (process.env.FOTOS) { await p.waitForTimeout(4500); await p.screenshot({ path: `${process.env.FOTOS}/${n}.png` }); } };
    // imagem alta de teste: metade de cima vermelha, metade de baixo azul
    const png = await p.evaluate(() => { const c = document.createElement("canvas"); c.width = 600; c.height = 1200; const x = c.getContext("2d")!; x.fillStyle = "#d00"; x.fillRect(0, 0, 600, 600); x.fillStyle = "#00d"; x.fillRect(0, 600, 600, 600); return c.toDataURL("image/png").split(",")[1]; });
    await p.goto(BASE + "/painel/"); await p.waitForSelector("#rl-faixa"); await p.evaluate(() => (window as any).__painel.go("parceiros", "")); await p.waitForSelector("[data-rpnovo]");
    await p.click("[data-rpnovo]"); await p.fill("#rpN", "Joana Nutri"); await p.fill("#rpC", "JOANANUTRI"); expect(await p.textContent("#rpF")).toContain("Sem foto");
    const arq = process.env.FOTO_TESTE ? process.env.FOTO_TESTE : { name: "foto.png", mimeType: "image/png", buffer: Buffer.from(png, "base64") };
    await p.setInputFiles("#rpFi", arq as any); await p.waitForSelector("#rpFz");
    const cor = (y: number) => p.evaluate((y: number) => [...(document.getElementById("rpFc") as HTMLCanvasElement).getContext("2d")!.getImageData(160, y, 1, 1).data].slice(0, 3), y);
    await p.locator("#rpF").scrollIntoViewIfNeeded(); await foto("f1-foto");
    if (!process.env.FOTO_TESTE) {
      expect(await cor(20)).toEqual([221, 0, 0]); expect(await cor(300)).toEqual([0, 0, 221]);
      const q = (await p.locator("#rpFc").boundingBox())!; await p.mouse.move(q.x + 50, q.y + 30); await p.mouse.down(); await p.mouse.move(q.x + 50, q.y + 100, { steps: 4 }); await p.mouse.up(); // arrasta para baixo: só a parte de cima
      expect(await cor(300)).toEqual([221, 0, 0]);
      await p.locator("#rpFz").fill("2"); expect(await cor(300)).toEqual([221, 0, 0]);
    }
    await p.selectOption("#rpT", "pers"); expect(await p.locator("#rpFz").count()).toBe(1); await p.selectOption("#rpT", "nutri"); // trocar o tipo não perde a foto
    await p.click('[data-rpok="0"]'); await p.waitForSelector("[data-rpzap]");
    const c = await noSite("JOANANUTRI"); expect(c.pagina.foto).toMatch(/^parceiros\/[0-9a-f]{12}\.(webp|jpg)$/);
    expect(Object.keys(SUBIU)).toEqual([c.pagina.foto]); expect(SUBIU[c.pagina.foto].length).toBeGreaterThan(200); expect(NO_SITE).not.toContain(c.pagina.foto);
    expect((await env.KV.list({ prefix: "arquivo:parceiros" })).keys.length).toBe(0);
    // editar outra coisa mantém a foto; tirar volta ao desenho
    await p.click("[data-rpedit]"); expect(await p.textContent("#rpF")).toContain("Trocar"); await p.fill("#rpD", "12"); await p.click("[data-rpok]:not([data-rpok='0'])"); await p.waitForSelector("[data-rpzap]");
    expect(await noSite("JOANANUTRI")).toMatchObject({ valor: 12, pagina: { foto: c.pagina.foto } });
    await p.click("[data-rpedit]"); await p.click("[data-rpfotox]"); await p.click("[data-rpok]:not([data-rpok='0'])"); await p.waitForSelector("[data-rpzap]"); expect((await noSite("JOANANUTRI")).pagina.foto).toBeUndefined();
    expect((await api("POST", "/api/admin/parceiros/foto", { foto: "data:image/svg+xml;base64,AAAA" })).st).toBe(400);
    expect((await api("POST", "/api/admin/parceiros/foto", { foto: "data:image/png;base64," + "A".repeat(410_000) })).st).toBe(400);
    expect((await worker.fetch(new Request(BASE + "/api/admin/parceiros/foto", { method: "POST", body: "{}" }), env)).status).toBe(401);
    expect(erros).toEqual([]);
    await api("DELETE", "/api/admin/parceiros/" + (await api("GET", "/api/admin/parceiros")).j.itens.find((x: any) => x.cupom === "JOANANUTRI").id);
  }, 90000);

  it.skipIf(!existsSync(resolve(PUB, "painel/index.html")))("parceiro que ficou sem cupom no site: Editar vem preenchido com o padrão e salvar conserta", async () => {
    await env.DB.prepare("DELETE FROM parceiro_padrao").run();
    for (const q of readFileSync(resolve(__dirname, "../migrations/0022_parceiro_padrao.sql"), "utf8").replace(/--.*$/gm, "").split(";").slice(1, 3)) await env.DB.prepare(q).run();
    const { j } = await api("POST", "/api/admin/parceiros", { nome: "Leo Nutri", tipo: "nutri", pct: 8, cupom: "LEONUTRI" });
    const { p, erros } = await abrirPainel();
    await p.goto(BASE + "/painel/"); await p.waitForSelector("#rl-faixa"); await p.evaluate(() => (window as any).__painel.go("parceiros", ""));
    await p.click(`[data-rpver="${j.id}"]`); await p.click("[data-rpedit]");
    expect(await p.evaluate(() => ["rpD", "rpP", "rpO1", "rpM", "rpPn"].map((i) => (document.getElementById(i) as any).value))).toEqual(["20", "8", "linha", "Byopure", "Leo Nutri"]);
    await p.click(`[data-rpok="${j.id}"]`); await p.waitForSelector("[data-rpzap]");
    expect(await noSite("LEONUTRI")).toMatchObject({ valor: 20, pagina: { marca: "Byopure" } }); expect(erros).toEqual([]);
    await api("DELETE", "/api/admin/parceiros/" + j.id);
  }, 60000);

  it.skipIf(!existsSync(resolve(PUB, "painel/index.html")))("cadastro à prova de erro: campo errado, página atualizada no meio, toque duplo, internet caindo e sessão vencida", async () => {
    const { p, erros } = await abrirPainel(), quem = async (c: string) => (await api("GET", "/api/admin/parceiros")).j.itens.filter((x: any) => x.cupom === c);
    const ir = async () => { await p.waitForSelector("#rl-faixa"); await p.evaluate(() => (window as any).__painel.go("parceiros", "")); await p.waitForSelector("[data-rpnovo]"); };
    const val = (i: string) => p.inputValue("#" + i), ruim = async (i: string, msg: RegExp) => { await p.click("[data-rpok]"); expect(await p.textContent(`label.f:has(#${i}) .rl-er`)).toMatch(msg); expect(await p.evaluate((i: string) => document.activeElement?.id === i, i)).toBe(true); expect((await quem("ANALUCIA")).length).toBe(0); };
    const rui = (await api("POST", "/api/admin/parceiros", { nome: "Rui Nutri", tipo: "nutri", cupom: "RUINUTRI", pct: 8 })).j.id;
    await env.DB.prepare("DELETE FROM parceiro_padrao").run(); for (const q of readFileSync(resolve(__dirname, "../migrations/0022_parceiro_padrao.sql"), "utf8").replace(/--.*$/gm, "").split(";").slice(1, 3)) await env.DB.prepare(q).run();
    await p.goto(BASE + "/painel/"); await ir(); await p.click("[data-rpnovo]");
    // cada erro aparece no próprio campo e some ao corrigir
    await ruim("rpN", /nome/);
    await p.locator("#rpN").pressSequentially("Ana Lúcia Nutri"); expect(await val("rpC")).toBe("ANALUCIA"); expect(await p.locator(".rl-er").count()).toBe(0); // o cupom se escreve sozinho, sem acento
    await p.fill("#rpW", "99999"); await ruim("rpW", /DDD/); await p.fill("#rpW", "+55 (081) 99999-0000".replace("(0", "(")); await p.locator("#rpW").blur(); expect(await val("rpW")).toBe("(81) 99999-0000");
    await p.fill("#rpC", "a"); await ruim("rpC", /3 a 20/); await p.fill("#rpC", "rui nutri"); expect(await val("rpC")).toBe("RUINUTRI"); await p.evaluate(() => { const c = window.confirm; window.confirm = () => { window.confirm = c; return false; }; }); await ruim("rpC", /já é de Rui/); await p.fill("#rpC", "ana lúcia-"); expect(await val("rpC")).toBe("ANALUCIA");
    for (const v of ["", "0", "91", "-5", "abc", "1,234"]) { await p.fill("#rpD", v); await ruim("rpD", /até 90/); } await p.fill("#rpD", " 20 %");
    for (const v of ["0", "41"]) { await p.fill("#rpP", v); await ruim("rpP", /até 40/); } await p.fill("#rpP", "8,5");
    await p.selectOption("#rpM", ""); await ruim("rpM", /marca/); await p.selectOption("#rpM", "Byopure");
    await p.click("[data-rptodos]"); if (await p.isChecked('[data-rpsku="BYO10"]')) await p.click("[data-rptodos]"); await p.click("[data-rpok]"); await p.waitForSelector("text=Marque pelo menos um produto"); expect((await quem("ANALUCIA")).length).toBe(0); await p.click('[data-rpsku="BYO10"]');
    await p.fill('[data-rppct="BYO10"]', "12,5"); await p.fill("#rpPt", "Indicação da Ana");
    // arquivo que não é foto: avisa e deixa escolher de novo; foto boa entra
    await p.setInputFiles("#rpFi", { name: "x.heic", mimeType: "image/heic", buffer: Buffer.from("nada") }); await p.waitForSelector("text=Não consegui abrir essa foto"); expect(await p.locator("#rpFz").count()).toBe(0);
    const png = await p.evaluate(() => { const c = document.createElement("canvas"); c.width = 3000; c.height = 2000; const x = c.getContext("2d")!; x.fillStyle = "#0a0"; x.fillRect(0, 0, 3000, 2000); return c.toDataURL("image/png").split(",")[1]; });
    await p.setInputFiles("#rpFi", { name: "f.png", mimeType: "image/png", buffer: Buffer.from(png, "base64") }); await p.waitForSelector("#rpFz");
    // atualiza a página no meio: tudo volta, com a foto
    const antes = await p.evaluate(() => [...document.querySelectorAll("#rpForm input:not([type=file]):not([type=range]), #rpForm select")].map((e: any) => (e.type === "checkbox" ? e.checked : e.value)));
    await p.reload(); await ir(); expect(await p.textContent("[data-rpnovo]")).toContain("Continuar cadastroAna Lúcia Nutri"); await p.click("[data-rpnovo]"); await p.waitForSelector("#rpFz");
    expect(await p.evaluate(() => [...document.querySelectorAll("#rpForm input:not([type=file]):not([type=range]), #rpForm select")].map((e: any) => (e.type === "checkbox" ? e.checked : e.value)))).toEqual(antes);
    // fechar no X também guarda; Cancelar joga fora
    await p.click("[data-close]"); await p.evaluate(() => (window as any).__painel.render()); expect(await p.textContent("[data-rpnovo]")).toContain("Continuar"); await p.click("[data-rpnovo]"); await p.waitForSelector("#rpFz");
    // GitHub recusou: nada salvo, tela continua preenchida
    GRAVAR = () => new Response("{}", { status: 500 }); const avisos = erros.length; await p.click("[data-rpok]"); await expect.poll(() => erros.length).toBe(avisos + 1); expect(erros.pop()).toMatch(/^Nada foi salvo/); GRAVAR = null; expect(await val("rpN")).toBe("Ana Lúcia Nutri"); expect((await quem("ANALUCIA")).length).toBe(0);
    // internet caiu antes de chegar: avisa e deixa tentar de novo
    const rota = (u: URL) => u.pathname === "/api/admin/parceiros"; await p.route(rota, (r: any) => r.abort()); await p.click("[data-rpok]"); await expect.poll(() => erros.length).toBe(avisos + 1); expect(erros.pop()).toMatch(/Sem internet/); await p.unroute(rota); expect((await quem("ANALUCIA")).length).toBe(0);
    // sessão vencida: avisa, recarrega e o cadastro continua lá
    await p.route(rota, (r: any) => r.fulfill({ status: 401, body: "{}" })); await p.click("[data-rpok]"); await expect.poll(() => erros.length).toBe(avisos + 1); expect(erros.pop()).toMatch(/entrada venceu/); await p.unroute(rota);
    await ir(); await p.waitForSelector("text=Continuar cadastro"); await p.click("[data-rpnovo]"); await p.waitForSelector("#rpFz");
    // o servidor salvou mas a resposta se perdeu, com toque duplo: um cadastro só, e a tela entende que deu certo
    let postou = 0; await p.route(rota, async (r: any) => { if (r.request().method() !== "POST") return r.fallback(); postou++; await worker.fetch(new Request(r.request().url(), { method: "POST", headers: { "Content-Type": "application/json", Cookie: cookie }, body: r.request().postData() }), env); await r.abort(); });
    await p.evaluate(() => { const b = document.querySelector("[data-rpok]") as HTMLElement; b.click(); b.click(); }); await p.waitForSelector("[data-rpzap]"); await p.unroute(rota);
    expect(postou).toBe(1); const [ana, ...mais] = await quem("ANALUCIA"); expect(mais).toEqual([]); expect(ana).toMatchObject({ nome: "Ana Lúcia Nutri", telefone: "81999990000", pct: 8.5 });
    const c = await noSite("ANALUCIA"); expect(c).toMatchObject({ valor: 20, pcts: { BYO10: 12.5 }, pagina: { titulo: "Indicação da Ana", nome: "Ana Lúcia Nutri" } }); expect(SUBIU[c.pagina.foto]).toBeTruthy();
    await p.waitForSelector("text=No ar. O link já pode ser enviado."); expect(await p.evaluate(() => localStorage.getItem("rl-rascunho-parceiro"))).toBeNull();
    // editar: rascunho separado, e Começar do zero volta ao que está salvo
    await p.click("[data-rpedit]"); await p.fill("#rpD", "33"); await p.waitForTimeout(400); await p.reload(); await ir(); await p.click(`[data-rpver="${ana.id}"]`); await p.click("[data-rpedit]"); expect(await val("rpD")).toBe("33"); await p.click("[data-rpzero]"); expect(await val("rpD")).toBe("20"); await p.waitForTimeout(400);
    await p.fill("#rpD", "18"); await p.click("[data-rpcanc]"); await p.click(`[data-rpver="${ana.id}"]`); await p.click("[data-rpedit]"); expect(await val("rpD")).toBe("20");
    await p.fill("#rpD", "18"); await p.click(`[data-rpok="${ana.id}"]`); await expect.poll(async () => (await noSite("ANALUCIA")).valor).toBe(18); expect((await noSite("ANALUCIA")).pagina.foto).toBe(c.pagina.foto);
    expect(erros).toEqual([]); for (const x of [ana.id, rui]) await api("DELETE", "/api/admin/parceiros/" + x);
  }, 90000);

  it("cadastro e cupom são uma coisa só: ou os dois ficam salvos, ou nenhum", async () => {
    const existe = async (c: string) => !!(await api("GET", "/api/admin/parceiros")).j.itens.find((x: any) => x.cupom === c);
    const novo = (cupom: string, x: any = {}) => ({ nome: "Bia Nutri", tipo: "nutri", pct: 8, cupom, cupomSite: { valor: 20, skus: ["BYO024"], pagina: { nome: "Bia Nutri", titulo: "Indicação", marca: "Byopure" } }, ...x });
    const noAr = async (c: string) => (await api("GET", "/api/admin/parceiros/no-ar?cupom=" + c)).j.noAr;
    const cupons = JSON.stringify((await exportar(env)).config.cupons), site = NO_SITE;
    const nada = async () => { expect(await existe("BIANUTRI")).toBe(false); expect(JSON.stringify((await exportar(env)).config.cupons)).toBe(cupons); expect(NO_SITE).toBe(site); };
    // GitHub fora do ar
    GRAVAR = () => new Response("{}", { status: 500 }); expect((await api("POST", "/api/admin/parceiros", novo("BIANUTRI"))).st).toBe(502); await nada();
    // chave sem permissão: a tela diz o motivo, em vez de "Erro inesperado"
    GRAVAR = () => new Response("{}", { status: 403 }); expect((await api("POST", "/api/admin/parceiros", novo("BIANUTRI"))).j.erro).toMatch(/GitHub recusou.*403.*chave/); await nada(); GRAVAR = null;
    // dados errados: não chega nem a publicar
    for (const x of [{ nome: "B" }, { telefone: "123" }, { pct: 41 }, { cupom: "bia nutri" }, { cupom: "BÍA" }, { tipo: "x" }, { cupomSite: { valor: 0, skus: ["BYO024"] } }, { cupomSite: { valor: 20, skus: [] } }, { cupomSite: { valor: 20, skus: ["BYO024"], pagina: { nome: "Bia", titulo: "", marca: "Byopure", foto: "parceiros/0123456789ab.webp" } } }])
      expect((await api("POST", "/api/admin/parceiros", novo("BIANUTRI", x))).st, JSON.stringify(x)).toBe(400);
    await nada();
    // cupom que já existe na loja não é trocado sem querer
    const r = await api("POST", "/api/admin/parceiros", novo("PRIMEIRA10")); expect([r.st, r.j.campo]).toEqual([409, "cupom_existe"]); await nada();
    // outro programa grava no mesmo instante: tenta de novo sozinho
    let n = 0; GRAVAR = () => (++n < 3 ? new Response("{}", { status: 409 }) : null);
    expect(await noAr("BIANUTRI")).toBe(false);
    const ok = await api("POST", "/api/admin/parceiros", novo("BIANUTRI")); GRAVAR = null; expect([ok.st, ok.j.publicado, n]).toEqual([200, true, 3]);
    expect(await noSite("BIANUTRI")).toMatchObject({ valor: 20, ativo: true, pagina: { nome: "Bia Nutri" } }); expect(await noAr("BIANUTRI")).toBe(true);
    // dois toques: o segundo é recusado e não duplica
    expect((await api("POST", "/api/admin/parceiros", novo("BIANUTRI"))).st).toBe(409);
    // duas mudanças seguidas, com o KV ainda devolvendo a base velha: não vira conflito
    for (const valor of [15, 12]) { await env.KV.put("publicado:base", site); expect((await api("PATCH", "/api/admin/parceiros/" + ok.j.id, novo("BIANUTRI", { cupomSite: { ...novo("x").cupomSite, valor } }))).st).toBe(200); expect((await noSite("BIANUTRI")).valor).toBe(valor); }
    // alguém exclui um cupom direto no arquivo do site: o painel continua publicando
    const fora = JSON.parse(NO_SITE); fora.config.cupons = fora.config.cupons.filter((c: any) => c.codigo !== "PRIMEIRA10"); NO_SITE = JSON.stringify(fora);
    expect((await api("PATCH", "/api/admin/parceiros/" + ok.j.id, novo("BIANUTRI"))).st).toBe(200);
    expect(JSON.parse(NO_SITE).config.cupons.some((c: any) => c.codigo === "PRIMEIRA10")).toBe(false); expect((await noSite("BIANUTRI")).valor).toBe(20);
    // só o nome muda: o cupom não é mexido
    expect((await api("PATCH", "/api/admin/parceiros/" + ok.j.id, { nome: "Bia Souza", tipo: "nutri", pct: 8 })).j.publicado).toBe(false);
    await api("DELETE", "/api/admin/parceiros/" + ok.j.id); NO_SITE = site; await env.DB.prepare("UPDATE config SET valor=? WHERE chave='cupons'").bind(cupons).run(); await env.DB.prepare("DELETE FROM estado_sync WHERE chave='publicado:base:qual'").run(); await env.KV.put("publicado:base", site);
  });

  // Samuel, 22/12: ficou cadastrado sem cupom; cadastrar de novo não passava, o código não deixava editar e outra mudança parada na loja travava tudo
  it("cadastro que ficou sem cupom: recupera pelo Novo parceiro, muda o código e não depende do resto da loja", async () => {
    const id = (await api("POST", "/api/admin/parceiros", { nome: "Teo Nutri", tipo: "nutri", pct: 8, cupom: "TEONUTRI" })).j.id, eu = async () => (await api("GET", "/api/admin/parceiros")).j.itens.filter((x: any) => x.nome === "Teo Nutri");
    // o mesmo produto mudou no site e no banco (conflito): a publicação completa para, o cupom não
    const alvo = prod.id, precoBanco = (await env.DB.prepare("SELECT preco FROM produtos WHERE id=?").bind(alvo).first()).preco, site = JSON.parse(NO_SITE), noArq = site.produtos.find((x: any) => x.id === alvo), precoSite = noArq.pr;
    noArq.pr = precoSite + 700; NO_SITE = JSON.stringify(site); await env.DB.prepare("UPDATE produtos SET preco=? WHERE id=?").bind(precoBanco + 300, alvo).run();
    await env.KV.put("arquivo:p/outra-mudanca.webp", "YQ=="); // foto de outra mudança ainda não publicada
    expect((await publicar(env, "simular", "teste")).conflitos.length).toBe(1);
    const { p, erros } = await abrirPainel(); await p.goto(BASE + "/painel/"); await p.waitForSelector("#rl-faixa"); await p.evaluate(() => (window as any).__painel.go("parceiros", ""));
    await p.click("[data-rpnovo]"); await p.fill("#rpN", "Teo Nutri"); expect(await p.inputValue("#rpC")).toBe("TEONUTRI"); await p.click('[data-rpok="0"]'); await p.waitForSelector(`[data-rpok="${id}"]`); // abre o cadastro que já existe
    expect([await p.isDisabled("#rpC"), await p.inputValue("#rpD")]).toEqual([false, "20"]);
    await p.click(`[data-rpok="${id}"]`); await p.waitForSelector("[data-rpzap]"); expect(await noSite("TEONUTRI")).toMatchObject({ valor: 20, ativo: true, pcts: { BYO74: 15 } }); expect((await eu()).length).toBe(1);
    expect(JSON.parse(NO_SITE).produtos.find((x: any) => x.id === alvo).pr).toBe(precoSite + 700); expect(await env.KV.get("arquivo:p/outra-mudanca.webp")).toBe("YQ==");
    // muda o código: o link novo entra e o antigo sai
    await p.click("[data-rpedit]"); await p.fill("#rpC", "TEO20"); await p.click(`[data-rpok="${id}"]`); await expect.poll(async () => (await eu())[0].cupom).toBe("TEO20"); expect([await noSite("TEONUTRI"), (await noSite("TEO20")).valor]).toEqual([undefined, 20]);
    const muda = (cupom: string) => api("PATCH", "/api/admin/parceiros/" + id, { nome: "Teo Nutri", tipo: "nutri", pct: 8, cupom, cupomSite: { valor: 20, skus: ["BYO024"] } });
    expect([(await muda("PRIMEIRA10")).st, (await muda("a b")).st]).toEqual([409, 400]);
    await pedir({ couponCode: "TEO20", typedCoupon: "TEO20" }); const x = await muda("TEO30"); expect([x.st, x.j.erro]).toEqual([409, "Esse cupom já tem pedidos, então o código não muda mais."]);
    await p.reload(); await p.waitForSelector("#rl-faixa"); await p.evaluate(() => (window as any).__painel.go("parceiros", "")); await p.click(`[data-rpver="${id}"]`); await p.click("[data-rpedit]"); expect(await p.isDisabled("#rpC")).toBe(true); expect(await p.isDisabled("#rpD")).toBe(false);
    expect(erros).toEqual([]);
    await env.DB.prepare("DELETE FROM pedidos WHERE cupom='TEO20'").run(); expect((await api("DELETE", "/api/admin/parceiros/" + id)).st).toBe(200);
    await env.DB.prepare("UPDATE produtos SET preco=? WHERE id=?").bind(precoBanco, alvo).run(); const fimS = JSON.parse(NO_SITE); fimS.produtos.find((y: any) => y.id === alvo).pr = precoSite; NO_SITE = JSON.stringify(fimS); await env.KV.delete("arquivo:p/outra-mudanca.webp");
  }, 60000);

  it("fila que completa cadastro sem cupom: cria com o padrão, guarda o motivo se falhar e não toca em quem já tem", async () => {
    const id = (await api("POST", "/api/admin/parceiros", { nome: "Iva Nutri", tipo: "nutri", pct: 8, cupom: "IVANUTRI" })).j.id, fila = async () => { const r = await env.DB.prepare("SELECT valor FROM estado_sync WHERE chave='parceiros:completar'").first(); return r.valor.startsWith("{") ? JSON.parse(r.valor) : null; };
    const por = async (itens: any[]) => env.DB.prepare("INSERT OR REPLACE INTO estado_sync (chave, valor, em) VALUES ('parceiros:completar', ?, 'x')").bind(JSON.stringify({ itens })).run();
    const roda = async () => { const esp: Promise<any>[] = []; await worker.scheduled({ cron: "* * * * *", scheduledTime: Date.UTC(2026, 11, 22, 21, 1) } as any, env, { waitUntil: (x: any) => esp.push(x) } as any); await Promise.all(esp); };
    // a migração 0024 põe na fila quem é nutricionista, com a foto só no do Samuel
    const sql = readFileSync(resolve(__dirname, "../migrations/0024_completar_cadastro_nutricionista.sql"), "utf8").replace(/^--.*$/gm, ""), sam = (await api("POST", "/api/admin/parceiros", { nome: "Samuel Nutri", tipo: "nutri", pct: 8, cupom: "SAMTESTE" })).j.id;
    await env.DB.prepare(sql).run(); expect((await fila()).itens).toEqual(expect.arrayContaining([{ id }, { id: sam, foto: "parceiros/03e649133e6f.webp" }])); await api("DELETE", "/api/admin/parceiros/" + sam);
    await por([{ id }, { id: 99999 }]); GRAVAR = () => new Response("{}", { status: 403 }); await roda(); expect(await noSite("IVANUTRI")).toBeUndefined(); expect(await fila()).toMatchObject({ itens: [{ id }], vez: 1, erro: expect.stringContaining("403") }); expect((await env.DB.prepare("SELECT depois FROM auditoria WHERE acao='não publicou' ORDER BY id DESC LIMIT 1").first()).depois).toContain("403"); GRAVAR = null;
    await roda(); expect(await noSite("IVANUTRI")).toMatchObject({ valor: 20, ativo: true, pcts: { BYO74: 15 }, pagina: { nome: "Iva Nutri", marca: "Byopure" } }); expect((await noSite("IVANUTRI")).skus).not.toContain("BYO20"); expect((await env.DB.prepare("SELECT valor FROM estado_sync WHERE chave='publicar:conflitos'").first()).valor).toBe("[]"); expect(await fila()).toBeNull();
    const antes = NO_SITE; await por([{ id }]); await roda(); expect(NO_SITE).toBe(antes); expect(await fila()).toBeNull();
    // clientes antigos (0025): mesmos descontos, página própria e nenhum crédito
    const cli = (await api("POST", "/api/admin/parceiros", { nome: "Clientes antigos", tipo: "cli", cupom: "ANTIGOS1" })).j.id;
    await env.DB.prepare(readFileSync(resolve(__dirname, "../migrations/0025_completar_link_clientes_antigos.sql"), "utf8").replace(/^--.*$/gm, "")).run(); await roda();
    const a = await noSite("ANTIGOS1"), n = await noSite("IVANUTRI"); expect([a.valor, a.skus, a.pcts]).toEqual([n.valor, n.skus, n.pcts]); expect(a.pagina).toEqual({ nome: "Cliente Parceiro Dr. Giga", titulo: "Desconto especial para", marca: "Byopure", tipo: "cli" });
    expect((await env.DB.prepare("SELECT COUNT(*) n FROM parceiro_taxas WHERE parceiro_id=?").bind(cli).first()).n).toBe(0); expect(await fila()).toBeNull(); expect((await api("DELETE", "/api/admin/parceiros/" + cli)).st).toBe(200);
    expect((await api("DELETE", "/api/admin/parceiros/" + id)).st).toBe(200);
  });

  // check-up de 22/12: uma tela aberta antes apagava o cupom criado em outro aparelho; excluir deixava o desconto valendo no site
  it("dois aparelhos, desligar link e excluir: o cupom certo muda e os outros ficam", async () => {
    const lista = async () => (await exportar(env)).config.cupons as any[], tem = async (c: string) => (await lista()).find((x) => x.codigo === c);
    const vistos = await lista(), pub = (cupons: any[], v = vistos) => api("POST", "/api/admin/config/publicar", { config: { cupons }, cuponsVistos: v });
    const novo = (await api("POST", "/api/admin/parceiros", { nome: "Lia Nutri", tipo: "nutri", pct: 8, cupom: "LIANUTRI", cupomSite: { valor: 20, skus: ["BYO024"], pcts: {}, pagina: { nome: "Lia", titulo: "", marca: "Byopure" } } })).j.id;
    // a outra tela, que não viu a Lia, desliga o PRIMEIRA10 e cria um cupom
    expect((await pub([...vistos.map((c) => (c.codigo === "PRIMEIRA10" ? { ...c, ativo: false } : c)), { codigo: "NATAL", tipo: "percent", valor: 5, ativo: true }])).st).toBe(200);
    expect([(await tem("PRIMEIRA10")).ativo, !!(await tem("NATAL")), (await tem("LIANUTRI"))?.valor]).toEqual([false, true, 20]); expect(await noSite("LIANUTRI")).toBeTruthy();
    // as duas mexeram no MESMO cupom: avisa em vez de escolher
    const r = await pub(vistos.map((c) => (c.codigo === "PRIMEIRA10" ? { ...c, valor: 7 } : c))); expect(r.st).toBe(409); expect(r.j.erro).toContain("PRIMEIRA10");
    // desligar e ligar o link
    const link = (ligar: boolean, id = novo) => api("POST", `/api/admin/parceiros/${id}/link`, { ligar });
    expect((await link(false)).j.ligado).toBe(false); expect(await noSite("LIANUTRI")).toMatchObject({ ativo: false, valor: 20, skus: ["BYO024"] }); await link(true); expect((await noSite("LIANUTRI")).ativo).toBe(true);
    expect((await link(false, 99999)).st).toBe(404); expect((await worker.fetch(new Request(`${BASE}/api/admin/parceiros/${novo}/link`, { method: "POST", body: "{}" }), env)).status).toBe(401);
    // excluir: se o site não aceita, o parceiro fica; aceitando, sai com o cupom, e cupom comum da loja não sai
    GRAVAR = () => new Response("{}", { status: 500 }); expect((await api("DELETE", "/api/admin/parceiros/" + novo)).st).toBe(502); GRAVAR = null; expect(!!(await tem("LIANUTRI"))).toBe(true);
    expect((await api("DELETE", "/api/admin/parceiros/" + novo)).st).toBe(200); expect(await tem("LIANUTRI")).toBeUndefined(); expect(await noSite("LIANUTRI")).toBeUndefined();
    const comum = (await api("POST", "/api/admin/parceiros", { nome: "Natal", tipo: "infl", pct: 5, cupom: "NATAL" })).j.id; await api("DELETE", "/api/admin/parceiros/" + comum); expect(!!(await tem("NATAL"))).toBe(true);
    expect((await pub(vistos, await lista())).st).toBe(200); expect((await lista()).map((c) => c.codigo)).toEqual(vistos.map((c) => c.codigo));
  });

  it("pedido fechado pelo servidor (pagamento online) também guarda o cupom que não descontou", async () => {
    const livre = dados.produtos.find((p: any) => p.at !== false && !p.pc && !p.v?.length && (p.st == null || p.st > 0));
    Object.assign(env, { PAGAMENTO_ONLINE: "ligado", ASAAS_API_KEY: "chave-falsa" });
    const r = await api("POST", "/api/pedido", { name: "Cliente Online", phone: "81977776666", delivery: "retirada", paymentMethod: "pix", couponCode: "", typedCoupon: "SAMUELNUTRI", items: [{ productId: livre.id, qty: 1 }] });
    expect(r.st).toBe(200);
    Object.assign(env, { PAGAMENTO_ONLINE: "desligado", ASAAS_API_KEY: undefined });
    expect(await env.DB.prepare("SELECT cupom, cupom_digitado FROM pedidos ORDER BY numero DESC LIMIT 1").first()).toEqual({ cupom: null, cupom_digitado: "SAMUELNUTRI" });
  });

  it("não deixa gastar mais que o crédito; cancelado e teste não contam; com venda não exclui; cupom repetido é recusado", async () => {
    const p0 = await parceiro();
    expect((await api("POST", `/api/admin/parceiros/${p0.id}/usos`, { valor: p0.saldo + 1 })).st).toBe(409);
    const a = await pedir(), b = await pedir();
    await situacao(a, "cancelado"); await env.DB.prepare("UPDATE pedidos SET teste=1, situacao='entregue' WHERE id=?").bind(b).run();
    const p1 = await parceiro();
    expect(p1.vendas.length).toBe(p0.vendas.length); expect(p1.saldo).toBe(p0.saldo);
    expect((await api("DELETE", `/api/admin/parceiros/${p0.id}`)).st).toBe(409);
    expect((await api("POST", "/api/admin/parceiros", { nome: "Outro", tipo: "nutri", cupom: "samuelnutri", pct: 5 })).st).toBe(409);
    expect((await api("POST", "/api/admin/parceiros", { nome: "Outro", tipo: "nutri", cupom: "OUTRO", pct: 41 })).st).toBe(400);
    const novo = await api("POST", "/api/admin/parceiros", { nome: "Digitado errado", tipo: "nutri", cupom: "ERRADO", pct: 5 });
    expect((await api("DELETE", `/api/admin/parceiros/${novo.j.id}`)).st).toBe(200);
  });
});
