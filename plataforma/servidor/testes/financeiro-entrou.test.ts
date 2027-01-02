// Financeiro > Vendas: site e Olist (era "O que entrou" até 01/01; Fernando, 30/12): origem e filtro num botão cada, vendas do Olist somadas sem contar em dobro. Servidor de verdade no
// banco local, no tamanho do iPhone. Rode antes: ./montar-painel.sh
import { describe, it, expect, beforeAll, afterAll } from "vitest";
import { createRequire } from "node:module";
import { readFileSync, existsSync } from "node:fs";
import { resolve, join } from "node:path";
import { ambiente } from "./ambiente";
import worker from "../src/index";
import { importar } from "../src/catalogo";
import { diasNoCalendario } from "./calendario-escolha";

const { chromium } = createRequire(import.meta.url)("playwright");
const PUB = resolve(__dirname, "../publico"), BASE = "https://painel.teste", FOTOS = process.env.FOTOS, J = { "Content-Type": "application/json" };
let env: any, fim: any, nav: any;
beforeAll(async () => {
  ({ env, fim } = await ambiente({ SETUP_TOKEN: "codigo-de-instalacao-teste" })); await importar(env, JSON.parse(readFileSync(resolve(__dirname, "./amostra/dados.json"), "utf8")), "teste"); nav = await chromium.launch();
  await worker.fetch(new Request(BASE + "/api/admin/instalar", { method: "POST", headers: J, body: JSON.stringify({ setup: "codigo-de-instalacao-teste", nome: "Dono", email: "d@exemplo.com", senha: "Senha-forte-123" }) }), env);
}, 60_000);
afterAll(async () => { await nav?.close(); await fim?.(); });

const dados = JSON.parse(readFileSync(resolve(__dirname, "./amostra/dados.json"), "utf8"));
const comSabor = dados.produtos.find((p: any) => p.at !== false && p.v?.some((v: any) => v.st > 0)), semSabor = dados.produtos.find((p: any) => p.at !== false && !p.v?.length);
const sabor = comSabor.v.find((v: any) => v.st > 0);
const enviar = async (x: any) => { const r = await worker.fetch(new Request(BASE + "/api/pedido/site", { method: "POST", headers: { "Content-Type": "text/plain", Origin: "https://drgiga.github.io", "CF-Connecting-IP": "1.1.1.1" }, body: JSON.stringify({ name: "Maria Exemplo", phone: "(81) 98888-1234", discountCents: 0, pixDiscountCents: 0, shippingFeeCents: 0, ...x }) }), env); expect(r.status).toBe(200); return (await r.json()) as any; };
const endereco = { cep: "54430-050", street: "Rua Exemplo", number: "120", complement: "Apto 302", neighborhood: "Candeias", city: "Jaboatão dos Guararapes", state: "PE", reference: "perto da padaria" };
const itens = [{ productId: Number(comSabor.id), flavor: sabor.l, qty: 2, unitCents: 9990, name: "x", sku: "SKU-SABOR" }, { productId: Number(semSabor.id), flavor: null, qty: 1, unitCents: 5000, name: "y", sku: "SKU-UNICO" }];

const sit = async (id: string) => env.DB.prepare("SELECT situacao, pagamento_status AS pg FROM pedidos WHERE id=?").bind(id).first();
const recs = async (id: string) => (await env.DB.prepare("SELECT valor, forma, desfeito_em IS NOT NULL AS desf FROM recebimentos WHERE pedido_id=? ORDER BY id").bind(id).all()).results;

describe.skipIf(!existsSync(resolve(PUB, "painel/index.html")))("Financeiro > O que entrou", () => {
  let cookie = ""; const erros: string[] = [], lentidao = { ms: 0 };
  const api = async (c: string, corpo?: unknown) => { const r = await worker.fetch(new Request(BASE + "/api/admin/" + c, { method: corpo === undefined ? "GET" : "POST", headers: { ...J, Cookie: cookie }, ...(corpo === undefined ? {} : { body: JSON.stringify(corpo) }) }), env); return { st: r.status, j: (await r.json()) as any }; };
  async function abrir(tam = { width: 390, height: 844 }) {
    const p = await (await nav.newContext({ viewport: tam, timezoneId: "America/Recife", deviceScaleFactor: FOTOS ? 2 : 1 })).newPage();
    p.setDefaultTimeout(15000); p.on("pageerror", (e: any) => erros.push(String(e)));
    await p.route("**/*", async (rt: any) => {
      const q = rt.request(), u = new URL(q.url()); if (u.origin !== BASE) return rt.fulfill({ status: 404, body: "" });
      if (u.pathname.startsWith("/painel/")) { const f = resolve(PUB, "." + (u.pathname.endsWith("/") ? u.pathname + "index.html" : u.pathname)); return existsSync(f) ? rt.fulfill({ body: readFileSync(f), contentType: f.endsWith(".js") ? "application/javascript" : f.endsWith(".html") ? "text/html; charset=utf-8" : "application/octet-stream" }) : rt.fulfill({ status: 404, body: "" }); }
      const s = await worker.fetch(new Request(q.url(), { method: q.method(), headers: { ...q.headers(), Cookie: cookie }, body: q.postData() ?? undefined }), env), corpo = Buffer.from(await s.arrayBuffer());
      if (lentidao.ms) await new Promise((f) => setTimeout(f, lentidao.ms));
      await rt.fulfill({ status: s.status, headers: Object.fromEntries(s.headers), body: corpo });
    });
    await p.goto(BASE + "/painel/#receber"); await p.waitForSelector(".clgoals"); await p.waitForFunction(() => (window as any).__painel?.S.pedidos.every((x: any) => x.real));
    return p;
  }
  const foto = async (p: any, n: string) => { if (FOTOS) { await p.waitForTimeout(600); await p.screenshot({ path: join(FOTOS, n + ".png") }); } };
  const etapa = (p: any, k: string) => p.click(`.nv-et [data-ofil="${k}"]`);
  const cartao = (p: any, n: number) => p.locator(`.pcard[data-ped="${n}"]`);
  const base = { subtotalCents: 24980, totalCents: 24980, items: itens };
  beforeAll(async () => {
    const r = await worker.fetch(new Request(BASE + "/api/admin/entrar", { method: "POST", headers: J, body: JSON.stringify({ email: "d@exemplo.com", senha: "Senha-forte-123" }) }), env); cookie = r.headers.get("Set-Cookie")!.split(";")[0];
  });

  const hero = (p: any) => p.innerText(".feh"), linhas = (p: any) => p.locator(".fel").count(), tela = (p: any) => p.innerText("#main");
  const origem = async (p: any, k: string) => { await p.click('[data-feop="or"]'); await p.click(`[data-feor="${k}"]`); };
  // datas em Recife, como a loja; os valores fixos deixam a soma fácil de conferir
  const dia = (n: number) => new Date(Date.now() - 3 * 3600e3 - n * 86400e3).toISOString().slice(0, 10);
  let pago: any, dobro: any, aberto: any;
  beforeAll(async () => {
    pago = await enviar({ ref: "8101", delivery: "retirada", paymentMethod: "pix", ...base });
    dobro = await enviar({ ref: "8102", delivery: "retirada", paymentMethod: "pix", ...base });
    aberto = await enviar({ ref: "8103", delivery: "retirada", paymentMethod: "pix", ...base });
    for (const x of [pago, dobro]) expect((await api("recebimentos", { pedidoId: x.id, valor: 24980, forma: "Pix", conta: "Itaú", em: dia(0) + "T00:01" })).s ?? 200).toBeLessThan(300);
    const v = (id: number, d: number, nome: string, valor: number, sit: string, forma: string | null, canal: string | null, obs: string | null = null, fone: string | null = null) =>
      env.DB.prepare("INSERT INTO olist_pedidos (olist_id, numero, data, nome, valor, situacao, forma, canal, itens, itens_ok, obs_nums, cliente_fone, lido_em) VALUES (?,?,?,?,?,?,?,?,'[]',1,?,?,'x')").bind(id, String(id), dia(d), nome, valor, sit, forma, canal, obs, fone).run();
    await v(9001, 0, "Balcão Cartão", 10000, "Entregue", "Cartão de crédito", null);
    await v(9002, 0, "Digitada Dinheiro", 5000, "Aprovado", "Dinheiro", null);
    await v(9003, 0, "Sem Forma", 700, "Aprovado", null, null);
    await v(9004, 0, "Cancelada", 99900, "Cancelado", "Pix", null);
    await v(9005, 0, "Cliente ML", 88800, "Aprovado", "Pix", "Mercado Livre");
    await v(9006, 0, "Maria Exemplo", 24980, "Aprovado", "Pix", null, " 8102 ", "81988881234"); // é o pedido 8102 do site, lançado no Olist
    await v(9007, 1, "Venda de Ontem", 3000, "Entregue", "Pix", null);
    await v(9008, 20, "Venda Antiga", 1100, "Entregue", "Pix", null);
    await env.DB.prepare("INSERT INTO olist_pedido_origem (olist_id, origem, em) VALUES (9001,1,'x')").run();
  });

  it("Total soma Site e Olist uma vez só; cancelada, marketplace e pedido sem pagamento ficam fora", async () => {
    const p = await abrir(); expect(await p.locator(".fnor button").allInnerTexts()).toEqual(["A receber · 1", "Vendas"]); await p.click("[data-fnhoje]");
    expect(await hero(p)).toMatch(/TOTAL DE HOJE[\s\S]*R\$ 656,60[\s\S]*5 vendas[\s\S]*R\$ 499,60[\s\S]*R\$ 157,00/i); expect(await linhas(p)).toBe(5);
    expect(await p.innerText(".feg")).toMatch(/Pix\s+R\$ 499,60\s+Cartão\s+R\$ 100,00\s+Dinheiro\s+R\$ 50,00\s+Outras\s+R\$ 7,00/);
    const t = await tela(p); expect(t).not.toMatch(/Cancelada|Cliente ML|Taxas da maquininha/); expect(t).toContain("Fora do total: 1 pedido do site sem pagamento registrado, R$ 249,80"); expect(t).toMatch(/Balcão Cartão\s+Olist PDV · Cartão · vendido/);
    await foto(p, "f1-total"); await p.click('[data-feop="or"]'); expect(await p.innerText(".fem")).toMatch(/Total[\s\S]*656,60[\s\S]*Site[\s\S]*499,60[\s\S]*Olist[\s\S]*157,00/); await foto(p, "f2-origem");
    await p.click(".feh", { position: { x: 200, y: 215 }, force: true }).catch(() => {}); await p.mouse.click(200, 300); await p.keyboard.press("Escape"); expect(await p.locator(".fem").count()).toBe(0);
    await origem(p, "o"); expect(await hero(p)).toMatch(/OLIST · VENDIDO HOJE[\s\S]*R\$ 157,00[\s\S]*3 vendas/i); expect(await tela(p)).not.toContain("Fora do total");
    await origem(p, "s"); expect(await hero(p)).toMatch(/SITE · RECEBIDO HOJE[\s\S]*R\$ 499,60[\s\S]*2 vendas/i);
    expect(await p.evaluate(() => document.documentElement.scrollWidth)).toBe(390); expect(erros).toEqual([]); await p.close();
  });
  it("Filtrar: um painel só, que fica aberto enquanto escolhe; etiquetas, valor, conta, busca e limpar", async () => {
    const p = await abrir(); await p.click("[data-fnhoje]"); await p.click('[data-feop="fi"]'); await foto(p, "f3-filtrar");
    await p.click('[data-fef="fm|car"]'); expect(await p.innerText("[data-fever]")).toBe("Ver 1 venda"); await p.click("[data-fever]"); expect(await p.locator(".fnpan").count()).toBe(0); expect(await hero(p)).toContain("R$ 100,00"); await foto(p, "f4-cartao");
    await p.click('[data-fetira="fm"]'); expect(await linhas(p)).toBe(5);
    await p.click('[data-feop="fi"]'); await p.fill("#feV0", "50"); await p.fill("#feV1", "100,00"); expect(await p.innerText("[data-fever]")).toBe("Ver 2 vendas");
    await p.click('[data-fef="q|7"]'); expect(await p.inputValue("#feV0")).toBe("50"); await p.fill("#feV1", "10"); await p.click("[data-fever]"); expect(await p.locator("#feV1.err").count()).toBe(1); await p.fill("#feV1", ""); await p.click("[data-fever]");
    expect(await hero(p)).toMatch(/TOTAL DOS 7 DIAS[\s\S]*R\$ 649,60/i); expect(await p.locator(".fnc.on").count()).toBe(2);
    await p.click('[data-feop="fi"]'); await p.click("[data-felimpa]"); expect(await p.locator(".fnc.on").count()).toBe(0); await p.click('[data-fef="q|ontem"]'); await p.click("[data-fever]"); expect(await hero(p)).toMatch(/TOTAL DE ONTEM[\s\S]*R\$ 30,00/i);
    // conta é só do site: escolher uma mostra o Site; ir para o Olist tira a conta
    await p.click('[data-feop="fi"]'); await p.click("[data-felimpa]"); await p.click('[data-fef="ct|Itaú"]'); await p.click("[data-fever]"); expect(await hero(p)).toMatch(/SITE · RECEBIDO HOJE[\s\S]*499,60/i); await origem(p, "o"); expect(await p.locator(".fnc.on").count()).toBe(0);
    await p.click('[data-feop="fi"]'); expect(await p.locator('[data-fef^="ct|"]').count()).toBe(0); await diasNoCalendario(p, '[data-fef="q|int"]', dia(90), dia(10)); await p.click("[data-cok]");
    expect(await hero(p)).toContain("R$ 11,00"); expect(await tela(p)).toContain("só dos últimos 60 dias");
    await p.click("[data-fnhome]"); await p.click("[data-fnhoje]"); expect(await p.locator(".fnc.on").count()).toBe(0);
    await p.click('[data-rcbusca="1"]'); await p.fill("#rcQ", "antiga"); await p.click("[data-fe60]"); expect(await hero(p)).toContain("R$ 11,00"); expect(await p.inputValue("#rcQ")).toBe("antiga");
    expect(erros).toEqual([]); await p.close();
  });
  it("pago pelo site, sem recebimento lançado, entra no dia em que foi pago; devolvido sai; nada é gravado no servidor por causa disso", async () => {
    const o = await enviar({ ref: "8104", name: "Rita Online", phone: "(81) 98888-7777", delivery: "retirada", paymentMethod: "pix", ...base });
    // pago às 23h30 de ontem em Recife: no horário do servidor já é o dia seguinte
    await env.DB.batch([env.DB.prepare("UPDATE pedidos SET situacao='pago', pagamento_status='pago', asaas_pagamento_id='ip:teste-1' WHERE id=?").bind(o.id), env.DB.prepare("INSERT INTO pedido_eventos (pedido_id, de, para, nota, por, em) VALUES (?,'aguardando_pagamento','pago','Pagamento confirmado','sistema',?)").bind(o.id, dia(0) + "T02:30:00.000Z")]);
    const n = async () => (await env.DB.prepare("SELECT COUNT(*) AS n FROM recebimentos").first()).n, antes = await n(), p = await abrir(); await p.click("[data-fnhoje]"); expect(await hero(p)).toContain("R$ 656,60");
    await p.click('[data-feop="fi"]'); await p.click('[data-fef="q|ontem"]'); await p.click("[data-fever]"); expect(await hero(p)).toMatch(/R\$ 279,80[\s\S]*2 vendas/); expect(await p.locator(".fel", { hasText: "Rita Online" }).innerText()).toMatch(/Site · Pix · recebido 23:30/);
    await p.locator(".fel", { hasText: "Rita Online" }).click(); expect(await p.innerText("#layer")).toMatch(/Infinite Pay[\s\S]*Pago pelo site/); expect(await p.locator("#layer [data-rcdesf]").count()).toBe(0); await p.evaluate(() => (window as any).__painel.closeSheet());
    for (let i = 0; i < 3; i++) { await p.evaluate(() => document.body.click()); await p.waitForTimeout(500); } expect(await n()).toBe(antes);
    await env.DB.prepare("UPDATE pedidos SET pagamento_status='estornado' WHERE id=?").bind(o.id).run(); await p.reload(); await p.waitForSelector("[data-fnhoje]"); await p.waitForFunction(() => (window as any).__painel.S.pedidos.every((x: any) => x.real)); await p.click("[data-fnhoje]"); await p.click('[data-feop="fi"]'); await p.click('[data-fef="q|ontem"]'); await p.click("[data-fever]"); expect(await hero(p)).toContain("R$ 30,00");
    expect(erros).toEqual([]); await p.close();
  });
  it("Pix do site que expirou não esconde a venda digitada no Olist para o mesmo cliente", async () => {
    const x = await enviar({ ref: "8105", name: "Davi Desistiu", phone: "(81) 97777-1010", delivery: "retirada", paymentMethod: "pix", ...base }); await env.DB.prepare("UPDATE pedidos SET situacao='expirado' WHERE id=?").bind(x.id).run();
    await env.DB.prepare("INSERT INTO olist_pedidos (olist_id, numero, data, nome, valor, situacao, forma, itens, itens_ok, cliente_fone, lido_em) VALUES (9010,'9010',?,'Davi Desistiu',24980,'Aprovado','Pix','[]',1,'81977771010','x')").bind(dia(0)).run();
    const p = await abrir(); await p.click("[data-fnhoje]"); expect(await hero(p)).toContain("R$ 906,40"); expect(await p.locator(".fel", { hasText: "Davi Desistiu" }).innerText()).toMatch(/Olist · Pix/);
    await env.DB.prepare("DELETE FROM olist_pedidos WHERE olist_id=9010").run(); expect(erros).toEqual([]); await p.close();
  });
  it("A receber e Vendas lado a lado; o voltar do aparelho volta ao Financeiro antes de sair, e quem veio do Início tem a seta (01/01)", async () => {
    const p = await abrir(), modo = () => p.locator(".fnor .on").innerText(), ir = (t: string) => p.evaluate((t: string) => { const b = document.createElement("button"); b.dataset.go = t; document.querySelector("#main")!.append(b); b.click(); }, t);
    await p.evaluate(() => (window as any).__painel.go("inicio")); await ir("receber"); await expect.poll(() => p.locator("#main .back").getAttribute("aria-label")).toBe("Voltar para Início"); expect(await p.locator("#main .back").isVisible()).toBe(true); expect(await modo()).toContain("A receber");
    await p.click("[data-fnhoje]"); expect(await modo()).toBe("Vendas"); await foto(p, "f8-vendas"); await p.locator(".fel").first().click(); await p.waitForSelector("#layer .sheet"); await p.goBack(); await expect.poll(() => p.locator("#layer .sheet").count()).toBe(0); expect(await modo()).toBe("Vendas");
    await p.goBack(); await expect.poll(modo).toContain("A receber"); await foto(p, "f9-receber");
    await p.click('[data-fngo="ab|Contas em aberto"]'); await p.waitForSelector(".clmh"); expect(await p.locator("#main .back").getAttribute("aria-label")).toBe("Voltar para Financeiro"); expect(await p.locator(".fnor").count()).toBe(0); await p.goBack(); await expect.poll(() => p.locator(".fnor").count()).toBe(1);
    await p.click("[data-fnhoje]"); await p.click("[data-fnhome]"); expect(await modo()).toContain("A receber"); await p.goBack(); await expect.poll(() => p.evaluate(() => location.hash)).toBe("#inicio"); // troca pelos botões não deixa passo sobrando
    await ir("receber"); await p.click("#main .back"); await expect.poll(() => p.evaluate(() => location.hash)).toBe("#inicio"); expect(erros).toEqual([]); await p.close();
  });
  it("no celular, imprimir e planilha ficam nos três pontinhos ao lado da busca, sem título repetido (01/01)", async () => {
    for (const width of [390, 320]) {
      const p = await abrir({ width, height: 844 }); await p.click("[data-fnhoje]"); await foto(p, "f7-topo-" + width);
      expect(await p.locator("#main [data-fnprint], #main [data-plan]").count()).toBe(0); expect((await p.locator("#main h1").boundingBox())!.width).toBeLessThan(3);
      expect(await p.evaluate(() => { const b = [...document.querySelectorAll(".feb>button")].map((e) => e.getBoundingClientRect()); return b.length === 4 && b.every((r, i) => r.right <= innerWidth && (!i || r.left >= b[i - 1].right)) && [...document.querySelectorAll(".feb>button")].every((e) => e.scrollWidth <= e.clientWidth + 1); })).toBe(true);
      await p.click("[data-tmais]"); await p.click("#layer [data-fnprint]"); expect(await p.innerText("#printArea")).toContain("Vendas: site e Olist"); await p.evaluate(() => (window as any).__painel.closeSheet());
      await p.click("[data-rcbusca]"); await p.click("[data-tmais]"); expect(await p.locator('#layer [data-plan="receber"]').count()).toBe(1); await p.evaluate(() => (window as any).__painel.closeSheet()); await p.context().close();
    }
  });
  it("tocar na linha abre a venda certa, imprimir leva o que está na tela, e o computador não estica", async () => {
    const p = await abrir({ width: 1366, height: 800 }); await p.click("[data-fnhoje]"); await foto(p, "f5-pc");
    await p.locator(".fel", { hasText: "Balcão Cartão" }).click(); expect(await p.innerText("#layer")).toContain("#9001"); await p.keyboard.press("Escape"); await p.evaluate(() => (window as any).__painel.closeSheet());
    await p.locator('.fel[data-fnr]').first().click(); expect(await p.innerText("#layer")).toContain("Itaú"); await p.evaluate(() => (window as any).__painel.closeSheet());
    await origem(p, "o"); await p.click("[data-fnprint]"); const f = await p.innerText("#printArea"); expect(f).toContain("Olist hoje"); expect(f).toContain("3 vendas, R$ 157,00"); expect(f).not.toContain("Maria"); await p.evaluate(() => (window as any).__painel.closeSheet());
    const [dl] = await Promise.all([p.waitForEvent("download"), p.click('[data-plan="receber"]')]), pl = readFileSync(await dl.path(), "utf8").replace("\ufeff", "").split("\r\n"); // a planilha é a desta tela, não a lista aberta antes
    expect(dl.suggestedFilename()).toMatch(/^vendas-/); expect(pl).toHaveLength(4); expect(pl.join("\n")).toMatch(/Balcão Cartão";"9001";"Olist PDV";"Vendido";"Cartão";"";"100,00"/); expect(pl.join("\n")).not.toContain("Maria");
    // as contas a receber usam o mesmo botão Filtrar, num painel só
    await p.click("[data-fnhome]"); await p.click('[data-fngo="ab|Contas em aberto"]'); await p.click('[data-fnop="f"]'); for (const s of ["[data-fnq]", "[data-fnfm]", "[data-fnct]", "#fnVde"]) expect(await p.locator(s).count()).toBeGreaterThan(0);
    await p.fill("#fnVde", "10"); await p.click('[data-fnfm="din"]'); expect(await p.inputValue("#fnVde")).toBe("10,00"); await p.click("[data-fnvok]"); expect(await tela(p)).toContain("Nenhuma conta com esse filtro"); expect(await p.locator(".fnc.on").count()).toBe(2);
    await p.click('[data-fnx="fm"]'); expect(await tela(p)).toContain("249,80"); await foto(p, "f6-contas"); expect(erros).toEqual([]); await p.close();
  });
});
