// Pedidos > aba Testes: marcar vários e excluir de uma vez (28/12), no navegador com o servidor de verdade no banco local. Rode antes: ./montar-painel.sh
import { describe, it, expect, beforeAll, afterAll } from "vitest";
import { createRequire } from "node:module";
import { readFileSync, existsSync } from "node:fs";
import { resolve, join } from "node:path";
import { ambiente } from "./ambiente";
import worker from "../src/index";
import { importar } from "../src/catalogo";
import { criarPedidoTeste, marcarTeste } from "../src/pedido-teste";

const { chromium } = createRequire(import.meta.url)("playwright");
const PUB = resolve(__dirname, "../publico"), BASE = "https://painel.teste", FOTOS = process.env.FOTOS, J = { "Content-Type": "application/json" };
let env: any, fim: any, nav: any;
beforeAll(async () => {
  ({ env, fim } = await ambiente({ SETUP_TOKEN: "codigo-de-instalacao-teste" })); await importar(env, JSON.parse(readFileSync(resolve(__dirname, "./amostra/dados.json"), "utf8")), "teste"); nav = await chromium.launch();
  await worker.fetch(new Request(BASE + "/api/admin/instalar", { method: "POST", headers: J, body: JSON.stringify({ setup: "codigo-de-instalacao-teste", nome: "Dono", email: "d@exemplo.com", senha: "Senha-forte-123" }) }), env);
}, 60_000);
afterAll(async () => { await nav?.close(); await fim?.(); });

describe.skipIf(!existsSync(resolve(PUB, "painel/index.html")))("excluir vários pedidos de teste", () => {
  it("separa em Testes, exclui em partes, protege pago e cliente, e leva o cliente para o cancelamento", async () => {
    const novos: any[] = []; for (let i = 0; i < 45; i++) { if (i % 25 === 0) await env.DB.prepare("DELETE FROM tentativas_login").run(); novos.push(await criarPedidoTeste(env, "dono")); }
    const pago = novos[44], cliente = novos[43], semMarca = novos[42], espera = novos[41], recebido = novos[40];
    await env.DB.prepare("UPDATE pedidos SET situacao='aguardando_pagamento' WHERE id=?").bind(espera.id).run();
    await env.DB.prepare("INSERT INTO recebimentos (pedido_id, valor, forma, recebido_em, por, criado_em) VALUES (?,100,'Pix','2026-12-28','dono','2026-12-28')").bind(recebido.id).run();
    await env.DB.prepare("UPDATE pedidos SET pagamento_status='pago', situacao='pago' WHERE id=?").bind(pago.id).run();
    for (const [x, nome] of [[cliente, "Maria Exemplo"], [semMarca, "Fernando Exemplo"]] as const) { await marcarTeste(env, x.id, false, "dono"); await env.DB.prepare("UPDATE pedidos SET nome_pedido=? WHERE id=?").bind(nome, x.id).run(); }
    const r = await worker.fetch(new Request(BASE + "/api/admin/entrar", { method: "POST", headers: J, body: JSON.stringify({ email: "d@exemplo.com", senha: "Senha-forte-123" }) }), env), cookie = r.headers.get("Set-Cookie")!.split(";")[0];
    const p = await (await nav.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: FOTOS ? 2 : 1 })).newPage(), erros: string[] = [], perguntas: string[] = [], lotes: number[] = [];
    p.setDefaultTimeout(15000); p.on("pageerror", (e: any) => erros.push(String(e))); p.on("dialog", (d: any) => { perguntas.push(d.message()); d.accept(); });
    await p.route("**/*", async (rt: any) => {
      const q = rt.request(), u = new URL(q.url());
      if (u.origin !== BASE) return rt.fulfill({ status: 404, body: "" });
      if (u.pathname.startsWith("/painel/")) { const f = resolve(PUB, "." + (u.pathname.endsWith("/") ? u.pathname + "index.html" : u.pathname)); return existsSync(f) ? rt.fulfill({ body: readFileSync(f), contentType: f.endsWith(".js") ? "application/javascript" : f.endsWith(".html") ? "text/html; charset=utf-8" : "application/octet-stream" }) : rt.fulfill({ status: 404, body: "" }); }
      if (u.pathname.endsWith("/apagar-testes")) lotes.push(JSON.parse(q.postData()).ids.length);
      const s = await worker.fetch(new Request(q.url(), { method: q.method(), headers: { ...q.headers(), Cookie: cookie }, body: q.postData() ?? undefined }), env);
      await rt.fulfill({ status: s.status, headers: Object.fromEntries(s.headers), body: Buffer.from(await s.arrayBuffer()) });
    });
    const foto = async (n: string) => { if (FOTOS) { await p.waitForTimeout(700); await p.screenshot({ path: join(FOTOS, n + ".png") }); } };
    const quantos = async () => (await env.DB.prepare("SELECT COUNT(*) AS n FROM pedidos").first()).n;
    const semRolagemLateral = () => p.evaluate(() => document.documentElement.scrollWidth <= innerWidth);
    await p.goto(BASE + "/painel/#pedidos"); await p.waitForSelector("[data-pdmenu]");
    // aba Testes > selecionar todos > Excluir
    await p.click("[data-pdmenu]"); expect(await p.innerText('#layer [data-ofil="ts"]')).toContain("Pedidos de teste (43)"); await p.click('#layer [data-ofil="ts"]');
    await p.click(".nv-g .pckh"); /* um toque marca o grupo todo, também o que passa dos 40 da tela */ expect(await p.innerText(".pbk-h b")).toContain("43 selecionados"); expect(await semRolagemLateral()).toBe(true); await foto("1-aba-testes");
    // junta também o de cliente e o que não tem a marca
    await p.evaluate((L: number[]) => { const P = (window as any).__painel; for (const n of L) P.S.psel[n] = 1; P.render(); }, [cliente.numero, semMarca.numero]);
    await p.click('[data-pb="del"]'); await p.waitForSelector("[data-pbdelgo]");
    expect(await p.innerText("[data-pbdelgo]")).toBe("Excluir 40"); for (const t of ["Teste pago", "Esperando pagamento", "Com recebimento registrado", "Sem a marca de teste"]) expect(await p.innerText("#layer .sbody")).toContain(t); expect(await p.locator("[data-pbmark]").count()).toBe(2);
    expect(await quantos()).toBe(45); // abrir a janela não apaga nada
    await foto("2-conferir"); await p.click(".pbdt summary"); expect(await p.locator(".pbdt .pvr").count()).toBe(40); await foto("3-lista"); await p.click(".pbdt summary");
    await p.click(`[data-pbmark="${semMarca.numero}"]`); await expect.poll(() => p.innerText("[data-pbdelgo]")).toBe("Excluir 41"); expect(perguntas[0]).toContain("Fernando Exemplo");
    await p.click("[data-pbdelgo]"); await expect.poll(quantos, { timeout: 30000 }).toBe(4); await p.waitForSelector("[data-pbdelgo]", { state: "detached" });
    expect(lotes).toEqual([40, 1]); expect(perguntas.length).toBe(1);
    expect((await env.DB.prepare("SELECT id FROM pedidos ORDER BY numero").all()).results.map((x: any) => x.id)).toEqual([recebido.id, espera.id, cliente.id, pago.id]);
    await foto("4-depois");
    // só cliente marcado: nada para excluir, e o botão leva ao cancelamento
    await p.click(".tslk:visible, #hbk:visible"); await p.click(`.pcards [data-psel="${cliente.numero}"]`); await p.click('[data-pb="del"]'); await p.waitForSelector("[data-pbcan]"); expect(await p.locator("[data-pbdelgo]").count()).toBe(0); await foto("5-cliente");
    await p.click("[data-pbcan]"); await p.waitForSelector("[data-pbgo]"); await foto("6-cancelar"); await p.click("[data-pbgo]");
    await expect.poll(async () => (await env.DB.prepare("SELECT situacao FROM pedidos WHERE id=?").bind(cliente.id).first()).situacao).toBe("cancelado");
    expect(await quantos()).toBe(4); expect(erros).toEqual([]);
    if (FOTOS) { await p.setViewportSize({ width: 1280, height: 800 }); await foto("7-pc"); }
  }, 120_000);
  it("testes ficam à parte em Pedidos e no Financeiro; marcar vários de uma vez e voltar atrás", async () => {
    await env.DB.prepare("DELETE FROM recebimentos").run(); await env.DB.prepare("DELETE FROM tentativas_login").run();
    for (const t of ["pedido_itens", "pedido_eventos", "pedidos"]) await env.DB.prepare(`DELETE FROM ${t}`).run();
    const L: any[] = []; for (let i = 0; i < 7; i++) L.push(await criarPedidoTeste(env, "dono"));
    const nomes = ["Maria Exemplo", "João Exemplo", "teste 1", "Fernando Teste"], [maria, joao, t1, t2, m1, m2, m3] = L; // m1..m3 já têm a marca
    for (const [i, x] of [maria, joao, t1, t2].entries()) { await marcarTeste(env, x.id, false, "dono"); await env.DB.prepare("UPDATE pedidos SET nome_pedido=? WHERE id=?").bind(nomes[i], x.id).run(); }
    await env.DB.prepare("UPDATE pedidos SET situacao='cancelado' WHERE id=?").bind(m2.id).run();
    await env.DB.prepare("UPDATE pedidos SET pagamento_status='pago' WHERE id=?").bind(t2.id).run();
    const hoje = new Date().toISOString().slice(0, 10); for (const [x, v] of [[joao, 500], [m3, 700]] as const) await env.DB.prepare("INSERT INTO recebimentos (pedido_id, valor, forma, recebido_em, por, criado_em) VALUES (?,?,'Pix',?,'dono','x')").bind(x.id, v, hoje).run();
    const total = (await env.DB.prepare("SELECT total FROM pedidos WHERE id=?").bind(maria.id).first()).total, brl = (c: number) => (c / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL" }).replace(/\s/g, " ");
    const r = await worker.fetch(new Request(BASE + "/api/admin/entrar", { method: "POST", headers: J, body: JSON.stringify({ email: "d@exemplo.com", senha: "Senha-forte-123" }) }), env), cookie = r.headers.get("Set-Cookie")!.split(";")[0];
    const p = await (await nav.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: FOTOS ? 2 : 1 })).newPage(), erros: string[] = [];
    p.setDefaultTimeout(15000); p.on("pageerror", (e: any) => erros.push(String(e))); p.on("dialog", (d: any) => { erros.push(d.message()); d.accept(); });
    await p.route("**/*", async (rt: any) => {
      const q = rt.request(), u = new URL(q.url()); if (u.origin !== BASE) return rt.fulfill({ status: 404, body: "" });
      if (u.pathname.startsWith("/painel/")) { const f = resolve(PUB, "." + (u.pathname.endsWith("/") ? u.pathname + "index.html" : u.pathname)); return existsSync(f) ? rt.fulfill({ body: readFileSync(f), contentType: f.endsWith(".js") ? "application/javascript" : f.endsWith(".html") ? "text/html; charset=utf-8" : "application/octet-stream" }) : rt.fulfill({ status: 404, body: "" }); }
      const s = await worker.fetch(new Request(q.url(), { method: q.method(), headers: { ...q.headers(), Cookie: cookie }, body: q.postData() ?? undefined }), env);
      await rt.fulfill({ status: s.status, headers: Object.fromEntries(s.headers), body: Buffer.from(await s.arrayBuffer()) });
    });
    const foto = async (n: string) => { if (FOTOS) { await p.waitForTimeout(700); await p.screenshot({ path: join(FOTOS, n + ".png") }); } };
    const conta = (k: string) => p.innerText(`[data-ofil="${k}"] .n`), cartoes = () => p.locator(".pcards [data-ped]").count(), nTestes = async () => { await p.click("[data-pdmenu]"); const t = await p.innerText('#layer [data-ofil="ts"]'); await p.click("#layer [data-close]"); return t; }, ir = (h: string) => p.evaluate((x: string) => { location.hash = x; }, h);
    const txt = async (sel: string) => (await p.innerText(sel)).replace(/\s/g, " ");
    await p.goto(BASE + "/painel/#pedidos"); await p.waitForSelector(".pcards [data-ped]");
    // a fila só tem os sem marca; os marcados estão na aba deles, inclusive o cancelado
    expect(await conta("0")).toBe("4"); expect(await cartoes()).toBe(4); expect(await nTestes()).toContain("(3)");
    await expect.poll(() => p.textContent("#bellN")).toBe("4"); await foto("s1-fila");
    // marcar vários: mostra os nomes, e nada muda antes de confirmar
    for (const x of [t1, t2]) await p.click(`.pcards [data-psel="${x.numero}"]`); await p.click('[data-pb="st"]'); await foto("s2-situacao"); await p.click('[data-pbst="ts"]'); await p.waitForSelector("[data-pbtsgo]");
    const s = await p.innerText("#layer .sbody"); expect(s).toContain("teste 1"); expect(s).toContain("Fernando Teste"); expect(s).not.toContain("Maria"); expect(s).toContain("a reserva continua até vencer"); expect(s).toContain("Tem pedido pago na lista"); await foto("s3-conferir");
    const marcados = async () => (await env.DB.prepare("SELECT id FROM pedidos WHERE teste=1 ORDER BY numero").all()).results.map((x: any) => x.id);
    expect(await marcados()).toEqual([m1.id, m2.id, m3.id]); await p.click("[data-pbtsgo]"); await expect.poll(marcados).toEqual([t1.id, t2.id, m1.id, m2.id, m3.id]);
    await expect.poll(() => conta("0")).toBe("2"); expect(await p.locator(".pbulk").count()).toBe(0); await p.waitForSelector("[data-pbtsgo]", { state: "detached" });
    await p.click("[data-pdmenu]"); await p.click('#layer [data-ofil="ts"]'); expect(await cartoes()).toBe(5); await foto("s4-testes");
    // Financeiro: só Maria e João em aberto e só o recebimento do João; testes numa lista que não soma
    await ir("#receber"); await p.waitForSelector(".pxhero"); const h = await txt(".pxhero"); expect(h).toContain(brl(total * 2 - 500)); expect(h).toMatch(/2 contas em aberto/); expect(h).toContain("R$ 5,00 recebido"); await foto("s5-financeiro");
    await p.click("[data-fnpick]"); expect(await p.locator("#layer [data-rcb]").count()).toBe(2); await foto("s6-receber"); await p.click("#layer [data-close]");
    await p.click('[data-fngo="ts|Testes"]'); await p.waitForSelector(".rclist"); expect(await p.innerText(".rclist .fnft")).toContain("5 contas"); // 3 em aberto (um com entrada; o já pago não deve), 1 cancelado, 1 recebimento
    const lista = await p.innerText(".rclist"); expect(lista).not.toContain("Maria"); await foto("s7-fin-testes");
    await p.click("[data-fnhome]:visible, #hbk:visible"); await p.click('[data-fngo="tudo|"]'); await p.waitForSelector('[data-fnsit="ts"]'); expect(await p.innerText(".rclist")).not.toMatch(/teste/i);
    // engano: "Não é teste" volta para a fila
    await ir("#pedidos"); await p.waitForSelector(".tslk", { state: "attached" }); await p.click(`.pcards [data-ped="${t1.numero}"] .pc-c`); await p.waitForSelector("[data-tsnao]"); await foto("s8-ficha"); await p.click("[data-tsnao]");
    await expect.poll(marcados).toEqual([t2.id, m1.id, m2.id, m3.id]); await p.waitForSelector("[data-tsnao]", { state: "detached" }); await p.click(".tslk:visible, #hbk:visible"); await expect.poll(() => conta("0")).toBe("3");
    expect(erros).toEqual([]);
    if (FOTOS) { await p.setViewportSize({ width: 1280, height: 800 }); await foto("s9-pc"); }
  }, 120_000);
});
