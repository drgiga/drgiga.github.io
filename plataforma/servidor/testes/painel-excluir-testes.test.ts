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
    await p.goto(BASE + "/painel/#pedidos"); await p.waitForSelector('[data-ofil="ts"]');
    // aba Testes > selecionar todos > Excluir
    await p.click('[data-ofil="ts"]'); expect(await p.innerText('[data-ofil="ts"] .n')).toBe("43");
    await p.click(".pselrow input"); await p.waitForSelector('[data-pb="del"]'); expect(await semRolagemLateral()).toBe(true); await foto("1-aba-testes");
    // junta também o de cliente e o que não tem a marca
    await p.click('[data-ofil="todos"]'); for (const x of [cliente, semMarca]) await p.click(`.pcards [data-psel="${x.numero}"]`);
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
    await p.click(`.pcards [data-psel="${cliente.numero}"]`); await p.click('[data-pb="del"]'); await p.waitForSelector("[data-pbcan]"); expect(await p.locator("[data-pbdelgo]").count()).toBe(0); await foto("5-cliente");
    await p.click("[data-pbcan]"); await p.waitForSelector("[data-pbgo]"); await foto("6-cancelar"); await p.click("[data-pbgo]");
    await expect.poll(async () => (await env.DB.prepare("SELECT situacao FROM pedidos WHERE id=?").bind(cliente.id).first()).situacao).toBe("cancelado");
    expect(await quantos()).toBe(4); expect(erros).toEqual([]);
    if (FOTOS) { await p.setViewportSize({ width: 1280, height: 800 }); await foto("7-pc"); }
  }, 120_000);
});
