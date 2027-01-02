// Início pelo caminho do pedido do site (Fernando, 30/12): cada passo com quantos pedidos tem e há quanto tempo o mais antigo espera. O número tem que ser
// o mesmo que a tela de Pedidos mostra ao tocar. Servidor de verdade no banco local. Rode antes: ./montar-painel.sh
import { describe, it, expect, beforeAll, afterAll } from "vitest";
import { createRequire } from "node:module";
import { readFileSync, existsSync } from "node:fs";
import { resolve, join } from "node:path";
import { ambiente } from "./ambiente";
import worker from "../src/index";
import { importar } from "../src/catalogo";

const { chromium } = createRequire(import.meta.url)("playwright");
const PUB = resolve(__dirname, "../publico"), BASE = "https://painel.teste", FOTOS = process.env.FOTOS, J = { "Content-Type": "application/json" };
const dados = JSON.parse(readFileSync(resolve(__dirname, "./amostra/dados.json"), "utf8")), prod = dados.produtos.find((p: any) => p.at !== false && !p.v?.length);
let env: any, fim: any, nav: any, p: any, cookie = "", semPedidos = false; const erros: string[] = [];

describe.skipIf(!existsSync(resolve(PUB, "painel/index.html")))("Início do painel", () => {
  const enviar = async (ref: string, x: any = {}) => { const r = await worker.fetch(new Request(BASE + "/api/pedido/site", { method: "POST", headers: { "Content-Type": "text/plain", Origin: "https://drgiga.github.io", "CF-Connecting-IP": "1.1.1." + ref }, body: JSON.stringify({ ref, name: "Cliente " + ref, phone: "(81) 98888-12" + ref, delivery: "entrega", paymentMethod: "pix", discountCents: 0, pixDiscountCents: 0, shippingFeeCents: 0, subtotalCents: 5000, totalCents: 5000, address: { street: "Rua Exemplo", number: "1", neighborhood: "Candeias" }, items: [{ productId: Number(prod.id), flavor: null, qty: 1, unitCents: 5000, name: prod.n, sku: prod.sku }], ...x }) }), env); expect(r.status).toBe(200); return (await r.json()) as any; };
  const por = (id: string, situacao: string, pg: string, min: number) => env.DB.prepare("UPDATE pedidos SET situacao=?, pagamento_status=?, criado_em=?, atualizado_em=? WHERE id=?").bind(situacao, pg, new Date(Date.now() - min * 60000).toISOString(), new Date(Date.now() - min * 60000).toISOString(), id).run();
  const reler = () => p.evaluate(async () => { const P = (window as any).__painel; P.S.loja.hor = ""; await P.S.recarregarPedidos(); P.S.loja.hor = ""; P.go("inicio", ""); P.render(); });
  const linha = async (k: string) => { const l = p.locator(`[data-ini="${k}"]`); return { n: Number(await l.locator("em").innerText()), t: (await l.innerText()).replace(/\s+/g, " "), at: /\bat\b/.test(await l.getAttribute("class")) }; };
  beforeAll(async () => {
    ({ env, fim } = await ambiente({ SETUP_TOKEN: "codigo-de-instalacao-teste" })); await importar(env, dados, "teste"); nav = await chromium.launch();
    await worker.fetch(new Request(BASE + "/api/admin/instalar", { method: "POST", headers: J, body: JSON.stringify({ setup: "codigo-de-instalacao-teste", nome: "Dono", email: "d@exemplo.com", senha: "Senha-forte-123" }) }), env);
    const r = await worker.fetch(new Request(BASE + "/api/admin/entrar", { method: "POST", headers: J, body: JSON.stringify({ email: "d@exemplo.com", senha: "Senha-forte-123" }) }), env); cookie = r.headers.get("Set-Cookie")!.split(";")[0];
    p = await (await nav.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: FOTOS ? 2 : 1 })).newPage(); p.setDefaultTimeout(15000); p.on("pageerror", (e: any) => erros.push(String(e)));
    await p.route("**/*", async (rt: any) => {
      const q = rt.request(), u = new URL(q.url()); if (u.origin !== BASE) return rt.fulfill({ status: 404, body: "" });
      if (u.pathname.startsWith("/painel/")) { const f = resolve(PUB, "." + (u.pathname.endsWith("/") ? u.pathname + "index.html" : u.pathname)); return existsSync(f) ? rt.fulfill({ body: readFileSync(f), contentType: f.endsWith(".js") ? "application/javascript" : f.endsWith(".html") ? "text/html; charset=utf-8" : "application/octet-stream" }) : rt.fulfill({ status: 404, body: "" }); }
      if (semPedidos && u.pathname === "/api/admin/pedidos") return rt.fulfill({ status: 500, contentType: "application/json", body: '{"erro":"fora do ar"}' });
      const s = await worker.fetch(new Request(q.url(), { method: q.method(), headers: { ...q.headers(), Cookie: cookie }, body: q.postData() ?? undefined }), env); await rt.fulfill({ status: s.status, headers: Object.fromEntries(s.headers), body: Buffer.from(await s.arrayBuffer()) });
    });
    semPedidos = true; await p.goto(BASE + "/painel/#inicio"); await p.waitForSelector("body:not(.rl-abrindo) .hjl").catch(async (e: any) => { throw new Error(erros.join("\n") + await p.evaluate(() => document.body.className + document.body.innerText.slice(0, 500))); });
  }, 90_000);
  afterAll(async () => { await nav?.close(); await fim?.(); });
  const foto = async (n: string) => { if (FOTOS) { await p.waitForTimeout(500); await p.screenshot({ path: join(FOTOS, n + ".png") }); } };

  it("pedidos que não carregaram não viram 'nenhum pedido esperando'", async () => {
    expect(await p.innerText(".hjl")).toContain("Não consegui carregar os pedidos"); expect(await p.innerText("#main")).not.toContain("Nenhum pedido esperando");
    semPedidos = false; await p.click("[data-inire]"); await expect.poll(() => p.innerText(".hjl")).toContain("Nenhum pedido esperando"); await foto("i1-vazio");
    expect(await p.locator("#main .vbal, #main [data-lst]").count()).toBe(0);
  });
  it("cada passo conta certo, o atrasado fica vermelho e tocar abre os mesmos pedidos", async () => {
    const m = [["01", "novo", "pago", 180], ["02", "novo", "pago", 5], ["03", "novo", "aguardando", 60], ["04", "separando", "pago", 15], ["05", "saiu_entrega", "pago", 40], ["06", "pronto_retirada", "pago", 30], ["07", "nao_entregue", "pago", 20], ["08", "aguardando_pagamento", "aguardando", 10], ["09", "entregue", "pago", 9]] as const;
    for (const [ref, s, pg, min] of m) { const r = await enviar(ref, ref === "06" ? { delivery: "retirada", address: undefined } : {}); await por(r.id, s, pg, min); }
    const din = await enviar("10", { delivery: "retirada", address: undefined, paymentMethod: "dinheiro", direct: true }); await por(din.id, "novo", "aguardando", 2);
    await reler(); await foto("i2-com-pedidos");
    expect(await linha("at")).toMatchObject({ n: 1, t: expect.stringContaining("A entrega não deu certo · há 20 min") });
    expect(await linha("sep")).toMatchObject({ n: 3, at: true, t: expect.stringMatching(/^É só separar 1 atrasado, há 3 h/) }); // em dinheiro (direto do site, retirada) também dá para separar, mas não está pago
    expect(await linha("zap")).toMatchObject({ n: 1, at: false, t: expect.stringMatching(/Falta pagar R\$ 50,00 · há 1 h/) }); // quem ainda está pagando no site não entra
    expect(await linha("mon")).toMatchObject({ n: 1, at: false, t: expect.stringContaining("Há 15 min") }); expect(await linha("pro")).toMatchObject({ n: 2, at: false, t: expect.stringContaining("1 entrega, 1 retirada") });
    for (const k of ["at", "sep", "zap", "mon", "pro"]) {
      const n = (await linha(k)).n; await p.click(`[data-ini="${k}"]`); await p.waitForSelector(`.nv-pl [data-ppl="${k}"].on`); expect(await p.locator("#main .pcard").count(), k).toBe(n);
      expect(await p.locator(`.nv-pl [data-ppl="${k}"].on`).count(), k).toBe(1); expect(await p.locator(`.nv-pl [data-ppl="${k}"]`).evaluate((e: any) => { const r = e.getBoundingClientRect(); return r.left >= 0 && r.right <= innerWidth; }), k + " à vista").toBe(true); await p.click("#main .vb .back"); if (!(await p.locator(".hjt").count())) await p.evaluate(() => (window as any).__painel.go("inicio", ""));
    }
    // pelo menu, Pedidos abre inteiro, sem o filtro que veio do Início
    await p.click('[data-ini="at"]'); await p.click('#bot [data-go="inicio"]'); await p.click('#bot [data-go="pedidos"]'); expect(await p.locator(".nv-pl [data-ppl=at]").count()).toBe(0); expect(await p.locator(".nv-et [data-ofil='0'].on").count()).toBe(1);
  });
  it("compra já paga em outro pedido (NÃO COBRE) aparece em Precisa de atenção, não em Para separar, e sai quando o pedido termina", async () => {
    await reler(); const at = (await linha("at")).n, sep = (await linha("sep")).n, r = await enviar("11", { delivery: "retirada", address: undefined, paymentMethod: "dinheiro", direct: true }); await por(r.id, "novo", "aguardando", 200);
    await reler(); expect((await linha("sep")).n).toBe(sep + 1);
    await env.DB.prepare("UPDATE pedidos SET aviso='NÃO COBRE sem conferir: o cliente já pagou R$ 50,00 pelo site no pedido nº 1, da mesma compra.' WHERE id=?").bind(r.id).run(); await reler();
    expect((await linha("at")).n).toBe(at + 1); await env.DB.prepare("UPDATE pedidos SET situacao='entregue' WHERE situacao='nao_entregue'").run(); await reler(); // sozinho, o motivo dele aparece
    expect(await linha("at")).toMatchObject({ n: 1, t: expect.stringContaining("Não cobre sem conferir: já foi pago em outro pedido") }); expect((await linha("sep")).n).toBe(sep); await foto("i6-nao-cobre");
    await por(r.id, "separando", "aguardando", 200); await reler(); expect((await linha("at")).n).toBe(1); await por(r.id, "retirado", "pago", 200); await reler(); expect(await p.locator('[data-ini="at"]').count()).toBe(0);
  });
  it("os prazos mudam em Configurar, ficam guardados e não apagam os outros ajustes", async () => {
    await p.evaluate(() => { const P = (window as any).__painel; P.S.rec = { ...P.S.rec, cfg: { desc: 9 } }; P.go("mais", ""); }); await p.click("[data-inicfg]"); await foto("i3-prazos");
    expect(await p.innerText("#layer")).toContain("conta o dia todo"); await p.selectOption('[data-inip="sep"]', "240"); await p.click("[data-inicfgok]");
    await expect.poll(async () => ((await (await worker.fetch(new Request(BASE + "/api/admin/estado", { headers: { Cookie: cookie } }), env)).json()) as any).recompra?.cfg).toMatchObject({ desc: 9, ini: { sep: 240, zap: 24 } });
    await reler(); expect((await linha("sep")).at).toBe(false);
  });
  it("entende o horário da loja e conta só o tempo com ela aberta", async () => {
    const r = await p.evaluate(() => { const P = (window as any).__painel, { horLoja, minLoja } = P.INI.p(), d = (...a: number[]) => +new Date(...(a as [number, number, number])), h = "Seg a sex 10h às 20h · Sáb 10h às 14h"; P.S.loja.hor = h;
      const x = { h: horLoja(h), b: horLoja("Segunda a sexta-feira das 8:30 às 18:00, sábado das 9h às 13h"), todo: horLoja("Todos os dias"), noite: minLoja(d(2026, 11, 28, 19, 30), d(2026, 11, 29, 10, 20)), fds: minLoja(d(2026, 11, 26, 13), d(2026, 11, 28, 11)), dia: minLoja(d(2026, 11, 28, 11), d(2026, 11, 28, 14)) }; P.S.loja.hor = ""; return x; });
    expect(r.h).toEqual({ 1: [[600, 1200]], 2: [[600, 1200]], 3: [[600, 1200]], 4: [[600, 1200]], 5: [[600, 1200]], 6: [[600, 840]] }); expect(r.b[5]).toEqual([[510, 1080]]); expect(r.b[6]).toEqual([[540, 780]]); expect(r.todo).toBeNull();
    expect([r.noite, r.fds, r.dia]).toEqual([50, 120, 180]);
  });
  it("vendas abrem em Site sem mexer nos Relatórios, e o estoque mostra só o que vendeu", async () => {
    await p.evaluate(() => { const S = (window as any).__painel.S; S.ror = "todas"; const v = S.produtos.find((x: any) => x.sku === S.pedidos[0]._itens[0].sku), o = S.produtos.find((x: any) => x !== v && !x.v && x.site); v.st = 2; o.st = 1; (window as any).__painel.render(); (window as any).__painel.go("inicio", ""); });
    expect(await p.innerText("[data-irorab]")).toContain("Site"); expect(await p.evaluate(() => (window as any).__painel.S.ror)).toBe("todas");
    await p.click("[data-irorab]"); expect(await p.locator("#layer [data-iror]").evaluateAll((l: any[]) => l.map((b) => b.dataset.iror))).toEqual(["todas", "Site", "Olist"]); await p.click('[data-iror="Olist"]'); expect(await p.innerText("[data-irorab]")).toContain("Olist"); expect(await p.evaluate(() => (window as any).__painel.S.ror)).toBe("todas");
    expect(await p.innerText("[data-iniest] em")).toBe("1"); await p.evaluate(() => Object.assign((window as any).__painel.S, { pview: "produtos", estq: "zzz", ecat: "whey", ef: "z" })); // aba, busca e filtro de antes não atrapalham
    await p.click("[data-iniest]"); expect(await p.locator("#main .er2").count()).toBe(1); await foto("i4-estoque");
    await p.click("[data-evendx]"); expect(await p.locator("#main .er2").count()).toBeGreaterThan(1);
    await p.setViewportSize({ width: 1440, height: 850 }); await p.evaluate(() => (window as any).__painel.go("inicio", "")); await foto("i5-pc");
    for (const w of [320, 390, 768, 1024, 1440]) { await p.setViewportSize({ width: w, height: 850 }); await p.waitForTimeout(250); expect(await p.evaluate(() => document.documentElement.scrollWidth), "largura " + w).toBeLessThanOrEqual(w); }
    expect(erros).toEqual([]);
  });
  it("acabando conta também o que só vendeu no Mercado Livre, sem mostrar essa venda (Fernando, 30/12)", async () => {
    const s = await p.evaluate(() => { const P = (window as any).__painel, S = P.S, v = S.pedidos[0]._itens[0].sku, L = S.produtos.filter((x: any) => x.site && !x.v && x.sku && x.sku !== v).slice(0, 3); L.forEach((x: any) => { x.st = 1; }); return L.map((x: any) => x.sku); });
    const conta = async () => { await reler(); return Number(await p.innerText("[data-iniest] em")); }, antes = await conta();
    const venda = (id: number, sku: string, sit: string, dias: number) => env.DB.prepare("INSERT INTO olist_pedidos (olist_id, numero, data, nome, valor, situacao, canal, itens, itens_ok, lido_em) VALUES (?,?,date('now',?),'Cliente ML',1000,?,'Mercado Livre',?,1,'x')").bind(id, String(id), `-${dias} days`, sit, JSON.stringify([{ sku, nome: "Produto ML", q: 1, v: 1000 }])).run();
    await venda(8801, s[0], "Aprovado", 3); await venda(8802, s[1], "Cancelado", 3); await venda(8803, s[2], "Entregue", 45); // cancelada e antiga não contam
    expect(await conta()).toBe(antes + 1); expect(await p.evaluate(() => (window as any).__painel.S.skuMkt)).toEqual([s[0]]);
    await p.click("[data-iniest]"); expect(await p.locator("#main .er2").count()).toBe(antes + 1);
    expect(await p.evaluate(() => { const P = (window as any).__painel; P.S.ofil = "todos"; P.go("pedidos", ""); P.render(); return [P.S.pedOl.length, document.querySelector("#main")!.textContent!.includes("Cliente ML")]; })).toEqual([0, false]);
    await env.DB.prepare("DELETE FROM olist_pedidos WHERE olist_id IN (8801,8802,8803)").run(); expect(erros).toEqual([]);
  });
}, 120_000);
