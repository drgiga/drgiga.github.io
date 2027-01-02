// Um dia de loja na tela de Pedidos nova (28/12): cobrar, separar, conferir, entregar, entrega que não deu certo, dinheiro devolvido. Servidor de verdade no
// banco local, no tamanho do iPhone. Rode antes: ./montar-painel.sh
import { describe, it, expect, beforeAll, afterAll } from "vitest";
import { createRequire } from "node:module";
import { readFileSync, existsSync } from "node:fs";
import { resolve, join } from "node:path";
import { ambiente } from "./ambiente";
import worker from "../src/index";
import { importar } from "../src/catalogo";

const { chromium } = createRequire(import.meta.url)("playwright");
const PUB = resolve(__dirname, "../publico"), BASE = "https://painel.teste", FOTOS = process.env.FOTOS, J = { "Content-Type": "application/json" };
let env: any, fim: any, nav: any;
beforeAll(async () => {
  ({ env, fim } = await ambiente({ SETUP_TOKEN: "codigo-de-instalacao-teste" })); await importar(env, JSON.parse(readFileSync(resolve(__dirname, "./amostra/dados.json"), "utf8")), "teste"); nav = await chromium.launch();
  await worker.fetch(new Request(BASE + "/api/admin/instalar", { method: "POST", headers: J, body: JSON.stringify({ setup: "codigo-de-instalacao-teste", nome: "Dono", email: "d@exemplo.com", senha: "Senha-forte-123" }) }), env);
  // aqui a loja está com "Separar bipando" desligado (confere marcando na tela); ligado, quem testa é painel-bipar.test.ts
  await env.DB.prepare("INSERT INTO painel_estado (chave, valor, atualizado_em, por) VALUES ('pedBipCfg', '{\"on\":false}', '2027-01-02', 'teste')").run();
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

describe.skipIf(!existsSync(resolve(PUB, "painel/index.html")))("um dia na tela de Pedidos", () => {
  let cookie = ""; const erros: string[] = [], lentidao = { ms: 0 };
  const api = async (c: string, corpo?: unknown) => { const r = await worker.fetch(new Request(BASE + "/api/admin/" + c, { method: corpo === undefined ? "GET" : "POST", headers: { ...J, Cookie: cookie }, ...(corpo === undefined ? {} : { body: JSON.stringify(corpo) }) }), env); return { st: r.status, j: (await r.json()) as any }; };
  async function abrir(tam = { width: 390, height: 844 }) {
    const p = await (await nav.newContext({ viewport: tam, deviceScaleFactor: FOTOS ? 2 : 1 })).newPage();
    p.setDefaultTimeout(15000); p.on("pageerror", (e: any) => erros.push(String(e)));
    await p.route("**/*", async (rt: any) => {
      const q = rt.request(), u = new URL(q.url()); if (u.origin !== BASE) return rt.fulfill({ status: 404, body: "" });
      if (u.pathname.startsWith("/painel/")) { const f = resolve(PUB, "." + (u.pathname.endsWith("/") ? u.pathname + "index.html" : u.pathname)); return existsSync(f) ? rt.fulfill({ body: readFileSync(f), contentType: f.endsWith(".js") ? "application/javascript" : f.endsWith(".html") ? "text/html; charset=utf-8" : "application/octet-stream" }) : rt.fulfill({ status: 404, body: "" }); }
      const s = await worker.fetch(new Request(q.url(), { method: q.method(), headers: { ...q.headers(), Cookie: cookie }, body: q.postData() ?? undefined }), env), corpo = Buffer.from(await s.arrayBuffer());
      if (lentidao.ms) await new Promise((f) => setTimeout(f, lentidao.ms));
      await rt.fulfill({ status: s.status, headers: Object.fromEntries(s.headers), body: corpo });
    });
    await p.goto(BASE + "/painel/#pedidos"); await p.waitForSelector(".nv-et, .nv-col"); await p.waitForFunction(() => (window as any).__painel?.S.pedidos.every((x: any) => x.real));
    return p;
  }
  const foto = async (p: any, n: string) => { if (FOTOS) { await p.waitForTimeout(600); await p.screenshot({ path: join(FOTOS, n + ".png") }); } };
  const etapa = (p: any, k: string) => p.click(`.nv-et [data-ofil="${k}"]`);
  const cartao = (p: any, n: number) => p.locator(`.pcard[data-ped="${n}"]`);
  const base = { subtotalCents: 24980, totalCents: 24980, items: itens };
  beforeAll(async () => {
    const r = await worker.fetch(new Request(BASE + "/api/admin/entrar", { method: "POST", headers: J, body: JSON.stringify({ email: "d@exemplo.com", senha: "Senha-forte-123" }) }), env); cookie = r.headers.get("Set-Cookie")!.split(";")[0];
  });

  it("Pix na retirada: cobrar, registrar o pagamento, separar conferindo os produtos, avisar e concluir", async () => {
    const a = await enviar({ ref: "7901", delivery: "retirada", paymentMethod: "pix", ...base }); const p = await abrir();
    const c = cartao(p, a.numero); expect(await c.innerText()).toMatch(/Maria Exemplo[\s\S]*Retirada[\s\S]*Falta pagar · Pix/); expect(await c.innerText()).not.toMatch(/\dx /); expect(await p.innerText(".pcards")).toContain("Esperando pagamento");
    const zap = decodeURIComponent(await c.locator("a.w").getAttribute("href")); expect(zap).toContain("wa.me/5581988881234"); expect(zap).toContain("7901"); expect(zap).toMatch(/249,80/);
    expect(await c.locator("a.w").getAttribute("target")).toBeNull(); // mesma aba
    // registra e separa em seguida, com o servidor lento: o pagamento não pode se perder no meio
    lentidao.ms = 500; await c.click({ position: { x: 60, y: 20 } }); await foto(p, "d1-nao-pagou"); await p.click(`#layer [data-rcb="${a.numero}"]`); await p.click(`[data-rcbok="${a.numero}"]`);
    await p.click(`#layer .jc-r [data-setst="${a.numero}|1"]`); await p.click(`[data-dost="${a.numero}|1"]`);
    await expect.poll(async () => sit(a.id), { timeout: 15000 }).toEqual({ situacao: "separando", pg: "pago" }); expect(await recs(a.id)).toEqual([{ valor: 24980, forma: "Pix", desf: 0 }]);
    await p.waitForSelector("#layer [data-pck]"); lentidao.ms = 0; expect(await p.innerText("#layer .st-h")).toContain("0 de 2 conferidos");
    await p.click(`[data-pck="${a.numero}|1"]`); expect(await p.innerText("#layer .st-h")).toContain("1 de 2 conferidos"); await foto(p, "d2-separando");
    await expect.poll(async () => (await api("estado")).j.pedConf?.[a.numero]).toEqual([1]);
    // outro aparelho vê o que já foi conferido, e o aviso aparece se for concluir faltando produto
    const q = await abrir({ width: 1280, height: 800 }); expect(await q.locator(".nv-col").count()).toBe(4); // 29/12: Concluídos entrou como quarta coluna
     await cartao(q, a.numero).click({ position: { x: 60, y: 20 } }); expect(await q.innerText("#layer .st-h")).toContain("1 de 2 conferidos");
    await q.click(`#layer .jc-r [data-setst="${a.numero}|6"]`); expect(await q.innerText("#layer")).toContain("Falta conferir 1 produto"); await q.click("#layer [data-jcnao]"); await q.click(`[data-pck="${a.numero}|0"]`); expect(await q.innerText("#layer .st-h")).toContain("Tudo conferido");
    await q.click(`#layer .jc-r [data-setst="${a.numero}|6"]`); expect(await q.innerText("#layer")).not.toContain("Falta conferir"); await q.click(`[data-dost="${a.numero}|6"]`); await expect.poll(async () => (await sit(a.id)).situacao).toBe("pronto_retirada");
    await q.waitForSelector("#layer .st-h.ok"); expect(await q.innerText("#layer .st-h")).toContain("Já está pago"); const pr = decodeURIComponent(await q.locator("#layer .st-m a.z").getAttribute("href")); expect(pr).toContain("pronto para retirar"); expect(pr).toContain("Endereço:"); expect(pr).not.toContain("Total a pagar"); await foto(q, "d3-pronto-pc");
    await q.click(`#layer .jc-r [data-setst="${a.numero}|4"]`); await q.click(`[data-dost="${a.numero}|4"]`); await expect.poll(async () => (await sit(a.id)).situacao).toBe("retirado");
    await q.waitForSelector("[data-dost]", { state: "detached" }); // a limpeza vai na gravação seguinte
    await expect.poll(async () => { await q.evaluate(() => document.body.click()); await q.waitForTimeout(600); return (await api("estado")).j.pedConf?.[a.numero] ?? null; }, { timeout: 10000 }).toBeNull(); // conferência velha não fica guardada
    await q.close(); await p.close(); expect(erros).toEqual([]);
  }, 90_000);

  it("dinheiro na entrega: sai, não dá certo, vai para Resolver agora, sai de novo e recebe com troco", async () => {
    const b = await enviar({ ref: "7902", name: "João Exemplo", phone: "(81) 98888-4321", delivery: "entrega", address: endereco, paymentMethod: "dinheiro", changeForCents: 30000, ...base }); const p = await abrir();
    expect(await cartao(p, b.numero).innerText()).toContain("em dinheiro"); expect(await p.innerText(".pcards .nv-g")).toContain("Pode separar");
    await p.click(`.pcard [data-setst="${b.numero}|1"]`); await p.click(`[data-dost="${b.numero}|1"]`); await expect.poll(async () => (await sit(b.id)).situacao).toBe("separando"); await p.waitForSelector("[data-dost]", { state: "detached" });
    await etapa(p, "1"); await cartao(p, b.numero).click({ position: { x: 60, y: 20 } }); expect(await p.locator("#layer .st-m").innerText()).not.toContain("Cancelar"); await foto(p, "d3b-separando-entrega"); await p.click("#layer [data-close]"); await p.click(`.pcard [data-setst="${b.numero}|2"]`); await p.click(`[data-dost="${b.numero}|2"]`); await expect.poll(async () => (await sit(b.id)).situacao).toBe("saiu_entrega"); await p.waitForSelector("[data-dost]", { state: "detached" });
    await etapa(p, "2"); expect(await cartao(p, b.numero).innerText()).toContain("saiu há"); await cartao(p, b.numero).click({ position: { x: 60, y: 20 } }); await foto(p, "d4-na-rua");
    const at = await p.$$eval("#layer .st-m > *", (l: any[]) => l.map((x) => [x.textContent, decodeURIComponent(x.href || "")])); expect(at.map((x: any) => x[0])).toEqual(["Avisar que saiu", "Entregador", "Mapa", "Imprimir"]); // cancelar em toda etapa (29/12)
    expect(at[1][1]).toContain("Rua Exemplo, 120"); expect(at[1][1]).toMatch(/Cobrar R\$\s249,80/); expect(at[2][1]).toContain("Rua Exemplo, 120, Candeias"); expect(at[2][1]).not.toContain("padaria");
    // quando a base conhece a rua, o botão passa a levar o ponto dela
    await env.KV.put("cep:54a", JSON.stringify({ r: { "430050": ["Rua Exemplo", 0, 0, -81976, -349242] } })); await p.reload(); await etapa(p, "2"); await expect.poll(async () => p.evaluate((n: number) => (window as any).__painel.S.pedidos.find((x: any) => x.n === n).mapaUrl, b.numero)).toContain("query=-8.1976"); await cartao(p, b.numero).click({ position: { x: 60, y: 20 } });
    await expect.poll(async () => p.getAttribute("#layer [data-pmapa]", "href")).toBe("https://www.google.com/maps/search/?api=1&query=-8.1976,-34.9242"); await env.KV.delete("cep:54a");
    await p.click(`[data-pnd="${b.numero}"]`); await p.click(`[data-pndok="${b.numero}"]`); expect(await p.innerText("#pndE")).toContain("Escolha"); expect((await sit(b.id)).situacao).toBe("saiu_entrega");
    await p.click(`[data-pndm="${b.numero}|Cliente não estava"]`); await foto(p, "d5-nao-deu-certo"); await p.click(`[data-pndok="${b.numero}"]`); await expect.poll(async () => (await sit(b.id)).situacao).toBe("nao_entregue");
    await p.waitForSelector("#layer .st-h.fa"); expect(await p.innerText("#layer .st-h")).toContain("Cliente não estava"); await foto(p, "d6-resolver"); await p.click("#layer [data-close]");
    expect(await p.innerText(".pcards .nv-g.re")).toContain("Resolver agora"); expect(await cartao(p, b.numero).innerText()).toContain("Cliente não estava"); expect(await p.locator('.nv-et [data-ofil="2"] em').count()).toBe(1); await foto(p, "d7-lista");
    await p.click(`.pcard [data-setst="${b.numero}|2"]`); await p.click(`[data-dost="${b.numero}|2"]`); await expect.poll(async () => (await sit(b.id)).situacao).toBe("saiu_entrega"); await p.waitForSelector("[data-dost]", { state: "detached" }); await p.waitForSelector(`.pcard [data-prec="${b.numero}"]`); expect(await p.locator(".nv-g.re").count()).toBe(0);
    // recebi e entreguei: a conta do troco vem pronta; se o dinheiro não gravar, o pedido não é concluído
    await p.click(`.pcard [data-prec="${b.numero}"]`); expect((await p.innerText("#precR")).replace(/\s/g, " ")).toBe("Troco: R$ 50,20"); await p.fill("#precT", "200"); expect(await p.innerText("#precR")).toContain("Faltam"); await p.fill("#precT", "300,00"); await foto(p, "d8-recebi");
    await p.route("**/api/admin/recebimentos", (rt: any) => rt.request().method() !== "POST" ? rt.fallback() : rt.fulfill({ status: 500, contentType: "application/json", body: '{"erro":"fora do ar"}' })); await p.click(`[data-precok="${b.numero}"]`); await p.waitForSelector("text=Não gravou"); expect(await sit(b.id)).toEqual({ situacao: "saiu_entrega", pg: "pendente" });
    await p.unroute("**/api/admin/recebimentos"); await p.click(`[data-precok="${b.numero}"]`); await expect.poll(async () => sit(b.id)).toEqual({ situacao: "entregue", pg: "pago" }); expect(await recs(b.id)).toEqual([{ valor: 24980, forma: "Dinheiro", desf: 0 }]);
    await p.waitForSelector("[data-precok]", { state: "detached" }); await etapa(p, "f"); expect(await cartao(p, b.numero).innerText()).toContain("Pago · Dinheiro"); await foto(p, "d9-concluidos"); await p.close(); expect(erros).toEqual([]);
  }, 90_000);

  it("pagamento devolvido não vira conta a receber: aparece em Resolver agora, dá para cobrar de novo ou cancelar", async () => {
    const c = await enviar({ ref: "7903", name: "Ana Exemplo", phone: "(81) 98888-7777", delivery: "retirada", paymentMethod: "pix", ...base });
    await env.DB.prepare("UPDATE pedidos SET situacao='separando', pagamento_status='estornado' WHERE id=?").bind(c.id).run();
    await env.DB.prepare("INSERT INTO pedido_eventos (pedido_id, de, para, nota, por, em) VALUES (?,'separando','separando','Pagamento estornado na InfinitePay','infinitepay',?)").bind(c.id, new Date().toISOString()).run();
    const p = await abrir(); await p.evaluate(() => { location.hash = "#receber"; }); await p.waitForSelector(".pxhero"); expect(await p.innerText("#main")).not.toContain("Ana Exemplo"); await p.evaluate(() => { location.hash = "#pedidos"; });
    await etapa(p, "1"); expect(await p.innerText(".pcards")).toMatch(/Resolver agora[\s\S]*Ana Exemplo[\s\S]*Devolvido · Pix \(InfinitePay\)/); await p.click(`.pcard button[data-ped="${c.numero}"]`);
    expect(await p.innerText("#layer .st-h")).toMatch(/Devolvido · Pix \(InfinitePay\)[\s\S]*Devolvido hoje[\s\S]*avisado pela empresa[\s\S]*Não entregue antes de resolver/); await foto(p, "d10-estornou");
    // em vários de uma vez também não anda
    await p.click("#layer [data-close]"); await p.click(`[data-psel="${c.numero}"]`); await p.click('[data-pb="st"]'); await p.click('[data-pbst="next"]'); expect(await p.innerText("#layer")).toContain("resolva antes"); await p.click("#layer [data-close]"); await p.click('[data-pb="clear"]');
    await p.click(`.pcard button[data-ped="${c.numero}"]`); await p.click(`[data-pdev="${c.numero}|cob"]`); await p.click(`[data-pdok="${c.numero}|cob"]`); await expect.poll(async () => (await sit(c.id)).pg).toBe("pendente"); await p.waitForSelector(`#layer .jc-r [data-rcb="${c.numero}"]`);
    await p.click(`#layer .jc-r [data-rcb="${c.numero}"]`); await p.click(`[data-rcbok="${c.numero}"]`); await expect.poll(async () => (await sit(c.id)).pg).toBe("pago");
    // pago: cancelar pede a devolução antes; depois de anotada, o cancelamento passa e o dinheiro sai do Financeiro
    await p.click(`[data-pmais="${c.numero}"]`); expect(await p.innerText("#layer")).toMatch(/Compartilhar comprovante[\s\S]*Últimas compras[\s\S]*Data prevista[\s\S]*Imprimir[\s\S]*Cancelar pedido/); await foto(p, "d11-cancelar"); await p.click(`#layer .am-i[data-setst="${c.numero}|5"]`); expect(await p.innerText("#layer")).toContain("devolva antes"); await p.click(`[data-pdev="${c.numero}|dev"]`); expect(await p.innerText("#layer")).toContain("O painel só anota"); await p.click(`[data-pdok="${c.numero}|dev"]`);
    await expect.poll(async () => (await sit(c.id)).pg).toBe("estornado"); expect(await recs(c.id)).toEqual([{ valor: 24980, forma: "Pix", desf: 1 }]);
    await p.click(`#layer .jc-f [data-setst="${c.numero}|5"]`); expect(await p.innerText("#layer")).toContain("não mexeu no estoque do site"); await p.click(`[data-dost="${c.numero}|5"]`); await expect.poll(async () => (await sit(c.id)).situacao).toBe("cancelado"); await p.close(); expect(erros).toEqual([]);
  }, 90_000);

  it("pago depois de cancelado avisa na fila; busca acha em qualquer etapa; exporta sem fórmula", async () => {
    const d = await enviar({ ref: "7904", name: "=Bia Exemplo", phone: "(81) 98888-5555", delivery: "retirada", paymentMethod: "pix", ...base }), e = await enviar({ ref: "7905", name: "Caio Exemplo", phone: "(81) 98888-6666", delivery: "retirada", paymentMethod: "pix", ...base });
    await env.DB.prepare("UPDATE pedidos SET situacao='expirado', pagamento_status='pago' WHERE id=?").bind(d.id).run();
    await env.DB.prepare("INSERT INTO pedido_eventos (pedido_id, de, para, nota, por, em) VALUES (?,'expirado','expirado','ATENÇÃO: pagamento confirmado na InfinitePay com o pedido já expirado. Confira o estoque e fale com o cliente (estornar ou reativar).','infinitepay','2026-12-28T12:00:00Z')").bind(d.id).run();
    const p = await abrir(); expect(await p.innerText(".nv-av")).toContain("1 pedido cancelado precisa de você"); await foto(p, "d12-aviso"); await p.click(".nv-av"); await cartao(p, d.numero).click({ position: { x: 60, y: 20 } }); const t = await p.innerText("#layer"); expect(t).toContain("Cancelado, mas está pago"); expect(t).toContain("Pagamento confirmado na InfinitePay com o pedido já expirado"); expect(await p.locator(`#layer .st-f [data-pdev="${d.numero}|dev"]`).count()).toBe(1); await p.click("#layer [data-close]");
    await p.click(".tslk:visible"); await p.fill("[data-pq]", "joão"); await p.waitForFunction(() => document.querySelectorAll(".pcard").length === 1); expect(await p.innerText(".pcard")).toMatch(/João Exemplo[\s\S]*Entregue/); expect(await p.evaluate(() => document.activeElement?.matches("[data-pq]"))).toBe(true);
    await p.click("[data-pqx]"); await p.click('[data-ppl="falta"]'); expect(await p.locator(".pcard").count()).toBe(1); await p.click('[data-ppl="falta"]');
    await p.click("[data-pdmenu]"); await foto(p, "d13-menu"); await p.click('#layer [data-ofil="todos"]'); await p.click("[data-pdmenu]"); const [arq] = await Promise.all([p.waitForEvent("download"), p.click('[data-act="pedCsv"]')]); const csv = readFileSync(await arq.path(), "utf8"); expect(csv.split("\r\n").length).toBe(6); expect(csv).toContain(`"'=Bia Exemplo"`); expect(csv).toContain('"249,80"');
    expect(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true); await p.close(); expect(erros).toEqual([]); expect(e.id).toBeTruthy();
  }, 90_000);

  it("internet cai na hora de receber: o dinheiro entra uma vez só; aviso de pagamento sai com Já resolvi", async () => {
    const pronto = async (ref: string, nome: string, fone: string) => { const x = await enviar({ ref, name: nome, phone: fone, delivery: "retirada", paymentMethod: "dinheiro", ...base }); for (const para of ["separando", "pronto_retirada"]) expect((await api(`pedidos/${x.id}/situacao`, { para })).st).toBe(200); return x; };
    const g = await pronto("7907", "Eva Exemplo", "(81) 98888-1111"), h = await pronto("7908", "Igor Exemplo", "(81) 98888-1212"); const p = await abrir(); await etapa(p, "2");
    // 1) gravou, a resposta se perdeu e a internet voltou: o painel lê o pedido, vê o pagamento e conclui sozinho
    const perde = async (rt: any) => { if (rt.request().method() !== "POST") return rt.fallback(); await worker.fetch(new Request(rt.request().url(), { method: "POST", headers: { ...J, Cookie: cookie }, body: rt.request().postData() }), env); return rt.abort(); };
    await p.route("**/api/admin/recebimentos", perde); await p.click(`.pcard [data-prec="${g.numero}"]`); await p.click(`[data-precok="${g.numero}"]`);
    await expect.poll(async () => sit(g.id), { timeout: 15000 }).toEqual({ situacao: "retirado", pg: "pago" }); expect(await recs(g.id)).toEqual([{ valor: 24980, forma: "Dinheiro", desf: 0 }]); await p.waitForSelector("[data-precok]", { state: "detached" });
    // 2) a internet não voltou: o botão libera, e tocar de novo não lança outra vez
    await p.route("**/api/admin/pedidos?*", (rt: any) => rt.abort()); await p.click(`.pcard [data-prec="${h.numero}"]`); await p.click(`[data-precok="${h.numero}"]`); await p.waitForSelector("text=o valor não entra duas vezes"); expect(await recs(h.id)).toHaveLength(1);
    await p.unroute("**/api/admin/pedidos?*"); await p.unroute("**/api/admin/recebimentos"); await p.click(`[data-precok="${h.numero}"]`); await expect.poll(async () => sit(h.id), { timeout: 15000 }).toEqual({ situacao: "retirado", pg: "pago" }); expect(await recs(h.id)).toHaveLength(1); await p.waitForSelector("[data-precok]", { state: "detached" });
    // 3) o mesmo no Registrar pagamento
    const k = await enviar({ ref: "7909", name: "Lia Exemplo", phone: "(81) 98888-1313", delivery: "retirada", paymentMethod: "pix", ...base }); await p.reload(); await p.waitForSelector(`.pcard [data-rcb="${k.numero}"]`); await p.route("**/api/admin/recebimentos", perde);
    await p.click(`.pcard [data-rcb="${k.numero}"]`); await p.click(`[data-rcbok="${k.numero}"]`); await expect.poll(async () => (await sit(k.id)).pg).toBe("pago"); await p.unroute("**/api/admin/recebimentos"); for (let i = 0; i < 3; i++) { await p.evaluate(() => document.body.click()); await p.waitForTimeout(600); } expect(await recs(k.id)).toHaveLength(1);
    // 4) aviso no pedido em andamento: "Já resolvi" tira do cartão, fica no histórico e só vale para o aviso lido
    const nota = "ATENÇÃO: o cliente foi cobrado DUAS VEZES no Mercado Pago (pagamento 2, além do 1). Estorne o pagamento 2 no Mercado Pago.", poe = (n: string) => env.DB.prepare("INSERT INTO pedido_eventos (pedido_id, de, para, nota, por, em) VALUES (?,'recebido','recebido',?,'mercadopago',?)").bind(k.id, n, new Date().toISOString()).run();
    await poe(nota); await p.reload(); await p.waitForSelector(".nv-g.re"); expect(await cartao(p, k.numero).innerText()).toContain("Confira o pagamento"); await cartao(p, k.numero).click({ position: { x: 60, y: 20 } }); await foto(p, "d14-aviso-pagamento");
    await poe(nota.replace("2,", "3,")); await p.click(`[data-pavok="${k.numero}"]`); await p.waitForSelector("text=Chegou outro aviso"); await expect.poll(async () => p.innerText("#layer .st-h.fa")).toContain("pagamento 3,");
    await p.click(`[data-pavok="${k.numero}"]`); await p.waitForSelector("[data-pavok]", { state: "detached" }); await p.click("#layer [data-close]"); expect(await p.locator(".nv-g.re").count()).toBe(0); expect((await env.DB.prepare("SELECT COUNT(*) AS n FROM pedido_eventos WHERE pedido_id=? AND nota LIKE 'ATENÇÃO%'").bind(k.id).first()).n).toBe(2);
    await p.close(); expect(erros).toEqual([]);
  }, 90_000);

  it("servidor: recebimento repetido ou acima do que falta não entra", async () => {
    const f = await enviar({ ref: "7910", name: "Nina", phone: "(81) 98888-1414", delivery: "retirada", paymentMethod: "dinheiro", ...base }), rec = (valor: number, chave?: string) => api("recebimentos", { pedidoId: f.id, valor, forma: "Dinheiro", chave });
    const [a, b] = await Promise.all([rec(10000, "x1"), rec(10000, "x1")]); expect(a.j.id).toBe(b.j.id); expect((await recs(f.id)).length).toBe(1);
    const demais = await rec(20000); expect(demais.st).toBe(409); expect(demais.j.erro).toContain("R$ 149,80"); expect((await sit(f.id)).pg).toBe("pendente");
    const junto = await Promise.all([rec(14980, "x2"), rec(14980, "x3")]); expect(junto.map((x) => x.st).sort()).toEqual([200, 409]); // dois aparelhos ao mesmo tempo
    expect((await sit(f.id)).pg).toBe("pago"); expect((await rec(100)).j.erro).toBe("Este pedido já está pago."); expect((await recs(f.id)).length).toBe(2);
  });

  it("servidor: devolver e cobrar de novo só na hora certa, e o motivo da entrega fica no histórico", async () => {
    const f = await enviar({ ref: "7906", name: "Davi", phone: "(81) 98888-3333", delivery: "entrega", address: endereco, paymentMethod: "pix", ...base });
    expect((await api(`pedidos/${f.id}/devolvido`, {})).st).toBe(409); expect((await api(`pedidos/${f.id}/cobrar-de-novo`, {})).j.igual).toBe(true); expect((await api("pedidos/DG999999/devolvido", {})).st).toBe(404);
    await api("recebimentos", { pedidoId: f.id, valor: 24980, forma: "Pix" }); expect((await sit(f.id)).pg).toBe("pago"); expect((await api(`pedidos/${f.id}/cobrar-de-novo`, {})).st).toBe(409);
    const cancela = await api(`pedidos/${f.id}/situacao`, { para: "cancelado" }); expect(cancela.st).toBe(409); expect(cancela.j.erro).toContain("Devolva o dinheiro");
    expect((await api(`pedidos/${f.id}/devolvido`, {})).st).toBe(200); expect((await api(`pedidos/${f.id}/devolvido`, {})).j.igual).toBe(true); // tocar duas vezes não repete
    expect((await env.DB.prepare("SELECT COUNT(*) AS n FROM pedido_eventos WHERE pedido_id=? AND nota LIKE 'Dinheiro devolvido%'").bind(f.id).first()).n).toBe(1);
    await api(`pedidos/${f.id}/cobrar-de-novo`, {}); await api("recebimentos", { pedidoId: f.id, valor: 24980, forma: "Pix" }); expect((await sit(f.id)).pg).toBe("pago");
    for (const x of [{ para: "separando" }, { para: "saiu_entrega" }, { para: "nao_entregue", nota: "  Endereço errado  " + "x".repeat(400) }]) expect((await api(`pedidos/${f.id}/situacao`, x)).st).toBe(200);
    const l = (await api("pedidos?completo=1")).j.itens.find((x: any) => x.id === f.id); expect(l.sit_nota).toMatch(/^Endereço errado/); expect(l.sit_nota.length).toBe(200); expect(l.devolvido_em).toBeTruthy(); expect(l.sit_em).toBeTruthy();
    // de onde era o dinheiro devolvido: recebido na loja não inventa empresa; pago online diz qual, e a devolução antiga não vaza para a nova
    expect([l.devolvido_empresa, l.devolvido_por]).toEqual([null, "Dono"]);
    const ler = async () => (await api("pedidos?completo=1")).j.itens.find((x: any) => x.id === g.id), g = await enviar({ ref: "7912", name: "Caio Exemplo", phone: "(81) 98888-4444", delivery: "retirada", paymentMethod: "cartao", installments: 3, ...base });
    await env.DB.prepare("UPDATE pedidos SET pagamento_status='pago', asaas_pagamento_id='mp:77' WHERE id=?").bind(g.id).run(); expect((await api(`pedidos/${g.id}/devolvido`, {})).st).toBe(200); expect((await ler()).devolvido_empresa).toBe("Mercado Pago");
    await api(`pedidos/${g.id}/cobrar-de-novo`, {}); await new Promise((f) => setTimeout(f, 5)); await api("recebimentos", { pedidoId: g.id, valor: (await ler()).total, forma: "Dinheiro" }); expect((await api(`pedidos/${g.id}/devolvido`, {})).st).toBe(200); expect((await ler()).devolvido_empresa).toBe(null);
  });

  it("no computador: venda do Olist cancela pela ficha, mostrando o que volta; pedido entregue pergunta se o produto voltou; data prevista fica guardada", async () => {
    await env.DB.prepare("INSERT INTO olist_pedidos (olist_id, numero, data, nome, valor, situacao, itens_ok, lido_em) VALUES (9901,'7702',?,'Paulo Exemplo',15299,'Entregue',0,'x')").bind(new Date().toISOString().slice(0, 10)).run();
    const p = await abrir({ width: 1366, height: 768 }), pedidos: any[] = []; let impede: string | null = null;
    // a parte que fala com o Olist é provada em cancelar-olist.test.ts; aqui, só a janela
    await p.route("**/api/admin/cancelar-olist**", (rt: any) => rt.fulfill({ json: rt.request().url().includes("prever") ? { modo: "ligado", itens: [{ id: "OL9901", numero: "7702", nome: "Paulo Exemplo", fora: true, recebido: 0, direta: true, auto: true, olist: { id: 9901, numero: "7702", nome: "Paulo Exemplo", valor: 15299, data: "2026-12-16", cancelada: false }, agora: { itens: [{ nome: "Creatina 300g", q: 1, saldo: 8 }], contas: [{ valor: 15299, recebida: false }], impede } }] } : { existe: true, modo: "ligado", volta: "pedir", contas: true, itens: [] } }));
    await p.route("**/api/admin/pedidos/OL9901/cancelar-olist", (rt: any) => { pedidos.push(rt.request().postDataJSON()); return rt.fulfill({ json: { ok: true } }); });
    await p.reload(); await p.click('.nv-or [data-oor="Olist"]'); await p.waitForSelector('.pcards [data-pol="9901"]'); await p.waitForFunction(() => (window as any).__painel.S.cancModo?.() === "ligado");
    impede = "Esta venda já tem dinheiro recebido no Olist."; await p.click('[data-pol="9901"]'); await foto(p, "d20-venda-olist"); expect(await p.locator('#layer [data-olcanc]').count()).toBe(0); await p.click('[data-olmais="9901"]'); await p.click('#layer [data-olcanc="9901"]'); await p.waitForSelector("#layer .palert.er"); expect(await p.innerText(".sheet [role=dialog]")).toContain("já tem dinheiro recebido"); expect(await p.locator("[data-cogo]").count()).toBe(0); await foto(p, "d21-ja-recebida");
    await p.click(".sheet .shbk"); expect(await p.locator(".sheet.lat").count()).toBe(1); impede = null; await p.click('[data-olmais="9901"]'); await p.click('#layer [data-olcanc="9901"]'); await p.waitForSelector("[data-cov]"); expect(await p.locator("[data-cogo]").isDisabled()).toBe(true);
    await p.click('[data-cov="OL9901|0"]'); expect(await p.innerText(".sheet [role=dialog]")).toContain("Nada muda no Olist agora"); await p.click('[data-cov="OL9901|1"]'); expect((await p.innerText(".sheet [role=dialog]")).replace(/\s/g, " ")).toMatch(/fica como cancelada.*de 8 para 9.*conta a receber sai.*R\$ 152,99/); await foto(p, "d22-cancelar"); await p.click("[data-cogo]"); await expect.poll(() => pedidos).toEqual([{ olistId: 9901, voltou: true }]);
    await p.close();
    const e = await enviar({ ref: "7910", name: "Lia Exemplo", phone: "(81) 98888-2222", delivery: "retirada", paymentMethod: "pix", ...base }), q = await abrir({ width: 1366, height: 768 }); await cartao(q, e.numero).click({ position: { x: 60, y: 20 } });
    await q.click(`#layer [data-pmais="${e.numero}"]`); await foto(q, "d23-acoes"); await q.click(`[data-pprev="${e.numero}"]`); await q.fill("#pprevI", "2099-01-15"); await q.click(`[data-pprevok="${e.numero}"]`); await expect.poll(async () => (await env.DB.prepare("SELECT prevista_em FROM pedidos WHERE id=?").bind(e.id).first()).prevista_em).toBe("2099-01-15"); await q.waitForSelector(".pcard .nv-pv"); expect(await cartao(q, e.numero).innerText()).toContain("Retirar em 15/01");
    await env.DB.prepare("UPDATE pedidos SET situacao='retirado' WHERE id=?").bind(e.id).run(); await q.reload(); await q.waitForSelector(`.kf .pcard[data-ped="${e.numero}"]`); await cartao(q, e.numero).click({ position: { x: 60, y: 20 } }); await q.click("#layer [data-pmais]"); await q.click('#layer .am-i[data-setst$="|5"]'); await q.click(`[data-pvol="${e.numero}|0"]`); await foto(q, "d24-voltou"); await q.click(`[data-dost="${e.numero}|5"]`); await expect.poll(async () => (await sit(e.id)).situacao).toBe("cancelado");
    expect((await env.DB.prepare("SELECT nota FROM pedido_eventos WHERE pedido_id=? AND para='cancelado'").bind(e.id).first()).nota).toContain("não voltou");
    // parte já recebida: a janela diz o valor e não deixa cancelar; o servidor barra mesmo se a tela estiver velha
    const h = await enviar({ ref: "7911", name: "Nina Exemplo", phone: "(81) 98888-3333", delivery: "retirada", paymentMethod: "pix", ...base }); await env.DB.prepare("UPDATE pedidos SET situacao='retirado' WHERE id=?").bind(h.id).run();
    await env.DB.prepare("INSERT INTO recebimentos (pedido_id, valor, forma, recebido_em, por, criado_em) VALUES (?,5000,'dinheiro',?,'teste','x')").bind(h.id, new Date().toISOString()).run();
    await q.reload(); await q.waitForSelector(`.kf .pcard[data-ped="${h.numero}"]`); await q.waitForFunction(() => (window as any).__painel.S.recs?.length > 0); await cartao(q, h.numero).click({ position: { x: 60, y: 20 } }); await q.click("#layer [data-pmais]"); await q.click('#layer .am-i[data-setst$="|5"]');
    const jan = (await q.innerText(".sheet:not(.lat) [role=dialog], .sheet [role=dialog]")).replace(/\s/g, " "); expect(jan).toContain("já tem R$ 50,00 recebido"); expect(await q.locator("#layer [data-dost], #layer [data-pvol]").count()).toBe(0); await foto(q, "d25-parte-recebida");
    const nega = await worker.fetch(new Request(BASE + `/api/admin/pedidos/${h.id}/situacao`, { method: "POST", headers: { ...J, Cookie: cookie, Origin: BASE }, body: JSON.stringify({ para: "cancelado", voltou: true }) }), env); expect(nega.status).toBe(409); expect(await nega.text()).toContain("recebimento registrado"); expect((await sit(h.id)).situacao).toBe("retirado");
    await q.click('#layer [data-go="receber"]'); await q.waitForSelector("#main h1"); expect(await q.innerText("#main h1")).toBe("Financeiro"); await q.close(); expect(erros).toEqual([]);
  }, 90_000);
});
