// Impressão do pedido detalhada (28/12): o que a loja manda chega na folha de 80 mm. Servidor de verdade no banco local. Rode antes: ./montar-painel.sh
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

describe.skipIf(!existsSync(resolve(PUB, "painel/index.html")))("impressão do pedido", () => {
  it("sai com sabor, código, endereço, descontos, frete, troco e o que falta receber", async () => {
    const a = await enviar({ ref: "7801", delivery: "entrega", address: endereco, paymentMethod: "dinheiro", changeForCents: 30000, couponCode: "PRIMEIRA10", notes: "Tocar o interfone <b>302</b>", items: itens, subtotalCents: 24980, discountCents: 2498, pixDiscountCents: 1124, shippingFeeCents: 500, totalCents: 21858 });
    const b = await enviar({ ref: "7802", delivery: "retirada", paymentMethod: "pix", items: [itens[1]], subtotalCents: 5000, pixDiscountCents: 250, totalCents: 4750 });
    const c = await enviar({ ref: "7803", delivery: "entrega", address: endereco, paymentMethod: "dinheiro", changeForCents: 0, freightToConfirm: true, items: [itens[1]], subtotalCents: 5000, totalCents: 5000 });
    const d = await enviar({ ref: "7804", delivery: "retirada", paymentMethod: "dinheiro", changeForCents: "abc", items: [itens[1]], subtotalCents: 5000, totalCents: 5000 }); // valor estranho não recusa o pedido
    expect((await env.DB.prepare("SELECT troco_para, frete_a_confirmar FROM pedidos ORDER BY numero").all()).results).toEqual([{ troco_para: 30000, frete_a_confirmar: 0 }, { troco_para: null, frete_a_confirmar: 0 }, { troco_para: 0, frete_a_confirmar: 1 }, { troco_para: null, frete_a_confirmar: 0 }]);
    await env.DB.prepare("UPDATE pedidos SET pagamento_status='pago' WHERE id=?").bind(b.id).run();
    const r = await worker.fetch(new Request(BASE + "/api/admin/entrar", { method: "POST", headers: J, body: JSON.stringify({ email: "d@exemplo.com", senha: "Senha-forte-123" }) }), env), cookie = r.headers.get("Set-Cookie")!.split(";")[0];
    const p = await (await nav.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: FOTOS ? 2 : 1 })).newPage(), erros: string[] = [];
    p.setDefaultTimeout(15000); p.on("pageerror", (e: any) => erros.push(String(e)));
    await p.route("**/*", async (rt: any) => {
      const q = rt.request(), u = new URL(q.url());
      if (u.origin !== BASE) return rt.fulfill({ status: 404, body: "" });
      if (u.pathname.startsWith("/painel/")) { const f = resolve(PUB, "." + (u.pathname.endsWith("/") ? u.pathname + "index.html" : u.pathname)); return existsSync(f) ? rt.fulfill({ body: readFileSync(f), contentType: f.endsWith(".js") ? "application/javascript" : f.endsWith(".html") ? "text/html; charset=utf-8" : "application/octet-stream" }) : rt.fulfill({ status: 404, body: "" }); }
      const s = await worker.fetch(new Request(q.url(), { method: q.method(), headers: { ...q.headers(), Cookie: cookie }, body: q.postData() ?? undefined }), env);
      await rt.fulfill({ status: s.status, headers: Object.fromEntries(s.headers), body: Buffer.from(await s.arrayBuffer()) });
    });
    await p.addInitScript(() => { window.print = () => { (window as any).__imprimiu = true; }; });
    const folha = async (n: number) => { await p.click(`[data-ped="${n}"]:visible`); await p.click(`[data-pimp="${n}"]`); return (await p.innerText("#printArea")).replace(/\u00a0/g, " "); };
    const fechar = async () => { await p.click("#layer [data-close]:visible"); await p.waitForSelector("#printArea", { state: "detached" }); };
    await p.goto(BASE + "/painel/#pedidos"); await p.waitForSelector(`[data-ped="${a.numero}"]:visible`);
    const fa = await folha(a.numero);
    for (const t of ["Pedido #" + a.numero, "WhatsApp nº 7801", "ENTREGA", "Maria Exemplo", "(81) 98888-1234", "Rua Exemplo, 120", "Apto 302", "Candeias", "CEP 54430-050", "Ref.: perto da padaria", "Tocar o interfone <b>302</b>", "3 itens", "2x " + comSabor.n, "Sabor: " + sabor.l, "Cód. SKU-SABOR", "2 x R$ 99,90", "R$ 199,80",
      "Subtotal", "cupom PRIMEIRA10", "− R$ 24,98", "Desconto Pix/dinheiro", "− R$ 11,24", "R$ 5,00", "R$ 218,58", "Dinheiro", "A receber R$ 218,58", "Troco para R$ 300,00 (levar R$ 81,42)"]) expect(fa).toContain(t);
    if (FOTOS) { await p.waitForTimeout(500); await p.screenshot({ path: join(FOTOS, "janela.png") }); };
    // o papel: 80 mm de largura, sem nada cortado para o lado
    await p.click("[data-pbprint]"); expect(await p.evaluate(() => (window as any).__imprimiu)).toBe(true);
    await p.emulateMedia({ media: "print" }); await p.setViewportSize({ width: 302, height: 900 });
    expect(await p.evaluate(() => { const o = document.querySelector("#printOut")!; return [...o.querySelectorAll("*")].every((e) => e.getBoundingClientRect().right <= o.getBoundingClientRect().right + 1 && (getComputedStyle(e).display === "inline" || e.scrollWidth <= e.clientWidth + 1)); })).toBe(true);
    if (FOTOS) await p.locator("#printOut").screenshot({ path: join(FOTOS, "papel-entrega.png") });
    await p.evaluate(() => dispatchEvent(new Event("afterprint"))); await p.emulateMedia({ media: "screen" }); await p.setViewportSize({ width: 390, height: 844 }); expect(await p.locator("#printOut").count()).toBe(0);
    await fechar();
    await p.goto(BASE + "/painel/?2#pedidos"); await p.waitForSelector(`[data-ped="${b.numero}"]:visible`);
    const fb = await folha(b.numero); for (const t of ["RETIRADA NA LOJA", "JÁ PAGO", "Pix"]) expect(fb).toContain(t); expect(fb).not.toContain("A receber"); expect(fb).not.toContain("Troco");
    await p.goto(BASE + "/painel/?3#pedidos"); await p.waitForSelector(`[data-ped="${c.numero}"]:visible`);
    const fc = await folha(c.numero); for (const t of ["A confirmar", "R$ 50,00 + frete", "Sem troco"]) expect(fc).toContain(t); expect(fc).not.toContain("Grátis");
    await p.goto(BASE + "/painel/?4#pedidos"); await p.waitForSelector(`[data-ped="${d.numero}"]:visible`);
    expect(await folha(d.numero)).not.toMatch(/troco/i);
    // vários de uma vez
    await p.goto(BASE + "/painel/?5#pedidos"); await p.waitForSelector(".pcards [data-ped]"); await p.waitForSelector(`.pcards [data-psel="${a.numero}"]`);
    for (const x of [a, b]) await p.click(`.pcards [data-psel="${x.numero}"]`); await p.click('[data-pb="print"]'); expect(await p.locator("#printArea .pg").count()).toBe(2);
    await p.click('[data-pbp="lista"]'); const l = (await p.innerText("#printArea")).replace(/\u00a0/g, " "); for (const t of ["Pedidos · 2 pedidos", "Sabor: " + sabor.l, "Rua Exemplo, 120", "Troco para R$ 300,00", "JÁ PAGO", "R$ 266,08"]) expect(l).toContain(t);
    await p.click("[data-pbprint]"); await p.emulateMedia({ media: "print" }); await p.setViewportSize({ width: 302, height: 900 }); if (FOTOS) await p.locator("#printOut").screenshot({ path: join(FOTOS, "papel-lista.png") });
    // cancelado aparece na lista, mas não entra na soma
    await env.DB.prepare("UPDATE pedidos SET situacao='cancelado' WHERE id=?").bind(d.id).run();
    await p.emulateMedia({ media: "screen" }); await p.setViewportSize({ width: 390, height: 844 }); await p.goto(BASE + "/painel/?6#pedidos"); await p.waitForSelector(".pcards [data-ped]"); await p.click("[data-pdmenu]"); await p.click('#layer [data-ofil="todos"]'); await p.waitForSelector(`.pcards [data-psel="${d.numero}"]`);
    for (const x of [a, d]) await p.click(`.pcards [data-psel="${x.numero}"]`); await p.click('[data-pb="print"]'); await p.click('[data-pbp="lista"]');
    const canc = (await p.innerText("#printArea")).replace(/\u00a0/g, " "); expect(canc).toContain("Pedido cancelado"); expect(canc).toMatch(/Total sem os cancelados\s+R\$ 218,58/);
    expect(erros).toEqual([]);
  }, 120_000);
  it("sem as migrações 0085 e 0065 no banco, o pedido entra e a lista do painel abre, sem perder as colunas que existem", async () => {
    const e = await worker.fetch(new Request(BASE + "/api/admin/entrar", { method: "POST", headers: J, body: JSON.stringify({ email: "d@exemplo.com", senha: "Senha-forte-123" }) }), env);
    const lista = () => worker.fetch(new Request(BASE + "/api/admin/pedidos?completo=1", { headers: { Cookie: e.headers.get("Set-Cookie")!.split(";")[0] } }), env);
    await env.DB.prepare("UPDATE pedidos SET troco_para=12300 WHERE id=(SELECT id FROM pedidos LIMIT 1)").run(); await env.DB.prepare("ALTER TABLE pedidos DROP COLUMN prevista_em").run();
    const s = await lista(); expect(s.status).toBe(200); expect(((await s.json()) as any).itens.some((p: any) => p.troco_para === 12300)).toBe(true); // só a data prevista fica de fora
    for (const c of ["troco_para", "frete_a_confirmar"]) await env.DB.prepare(`ALTER TABLE pedidos DROP COLUMN ${c}`).run();
    const x = await enviar({ ref: "7810", delivery: "entrega", address: endereco, paymentMethod: "dinheiro", changeForCents: 10000, freightToConfirm: true, items: [itens[1]], subtotalCents: 5000, totalCents: 5000 });
    expect(await env.DB.prepare("SELECT total, (SELECT COUNT(*) FROM pedido_itens WHERE pedido_id=p.id) AS itens FROM pedidos p WHERE id=?").bind(x.id).first()).toEqual({ total: 5000, itens: 1 });
    const r = await lista(); expect(r.status).toBe(200); expect(((await r.json()) as any).itens.map((p: any) => p.id)).toContain(x.id);
  });
});
