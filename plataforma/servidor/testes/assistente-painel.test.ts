// Configurar > Claude no Olist, no navegador, com o servidor de verdade no banco local. Rode antes: ./montar-painel.sh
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
});
afterAll(async () => { await nav?.close(); await fim?.(); });

describe.skipIf(!existsSync(resolve(PUB, "painel/index.html")))("tela Claude no Olist", () => {
  it("nasce desligado, cria a chave uma vez, põe em teste, liga com confirmação e mostra os envios", async () => {
    const r = await worker.fetch(new Request(BASE + "/api/admin/entrar", { method: "POST", headers: J, body: JSON.stringify({ email: "d@exemplo.com", senha: "Senha-forte-123" }) }), env), cookie = r.headers.get("Set-Cookie")!.split(";")[0];
    const p = await (await nav.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: FOTOS ? 2 : 1 })).newPage(), erros: string[] = [], perguntas: string[] = [];
    p.setDefaultTimeout(8000); p.on("pageerror", (e: any) => erros.push(String(e))); p.on("dialog", (d: any) => { perguntas.push(d.message()); d.accept(); });
    await p.route("**/*", async (rt: any) => {
      const q = rt.request(), u = new URL(q.url());
      if (u.origin !== BASE) return rt.fulfill({ status: 404, body: "" });
      if (u.pathname.startsWith("/painel/")) { const f = resolve(PUB, "." + (u.pathname.endsWith("/") ? u.pathname + "index.html" : u.pathname)); return existsSync(f) ? rt.fulfill({ body: readFileSync(f), contentType: f.endsWith(".js") ? "application/javascript" : f.endsWith(".html") ? "text/html; charset=utf-8" : "application/octet-stream" }) : rt.fulfill({ status: 404, body: "" }); }
      const s = await worker.fetch(new Request(q.url(), { method: q.method(), headers: { ...q.headers(), Cookie: cookie }, body: q.postData() ?? undefined }), env);
      await rt.fulfill({ status: s.status, headers: Object.fromEntries(s.headers), body: Buffer.from(await s.arrayBuffer()) });
    });
    const foto = async (n: string) => { if (FOTOS) { await p.waitForTimeout(600); await p.screenshot({ path: join(FOTOS, n + ".png") }); } };
    const modos = async () => JSON.parse((await env.DB.prepare("SELECT valor FROM estado_sync WHERE chave='assistente:modos'").first())?.valor ?? "{}");
    await p.goto(BASE + "/painel/#mais"); await p.waitForSelector("div[data-asabrir]"); await p.waitForTimeout(800); await p.evaluate(() => scrollTo(0, 1e5)); await foto("a1-configurar");
    await p.click("div[data-asabrir]"); await p.waitForSelector("text=Ainda não existe"); expect(await p.getAttribute('[data-asmodo="pedidos:desligado"]', "aria-pressed")).toBe("true"); await foto("a2-desligado");
    await p.click("[data-aschave]"); await p.waitForSelector("[data-ascopiar]"); expect(await p.innerText(".sbody")).not.toContain("dgc_"); await foto("a3-chave");
    await p.click('[data-asmodo="contatos:teste"]'); await p.waitForSelector('[data-asmodo="contatos:teste"][aria-pressed="true"]'); expect(perguntas).toEqual([]); expect(await modos()).toEqual({ contatos: "teste", pedidos: "desligado" });
    await p.click('[data-asmodo="pedidos:ligado"]'); await p.waitForSelector('[data-asmodo="pedidos:ligado"][aria-pressed="true"]'); expect(perguntas[0]).toMatch(/pedidos de verdade/); expect((await modos()).pedidos).toBe("ligado");
    await env.DB.prepare("INSERT INTO assistente_propostas (id, tipo, estado, corpo, resumo, olist_numero, erro, criado_em) VALUES ('p1','pedido','feita','{}',?,'8001',NULL,?), ('p2','contato','recusada','{}',?,NULL,'Motivo do Olist',?)")
      .bind(JSON.stringify({ acao: "lançar pedido", cliente: "TESTE <b>Claude</b>", total: "R$ 10,00" }), new Date().toISOString(), JSON.stringify({ acao: "corrigir cadastro", nome: "TESTE Claude" }), new Date(Date.now() - 6e4).toISOString()).run();
    await p.click("[data-close]"); await p.click("div[data-asabrir]"); await p.waitForSelector("text=Pedido 8001"); expect(await p.innerText(".sbody")).toContain("TESTE <b>Claude</b>"); expect(await p.innerText(".sbody")).toContain("Motivo do Olist"); expect(await p.locator("[data-ascopiar]").count()).toBe(0);
    await p.evaluate(() => { const s = document.querySelector(".sbody")!; s.scrollTop = 1e5; }); await foto("a4-envios");
    expect(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    await p.click("[data-asapagar]"); await p.waitForSelector("text=Ainda não existe"); expect(erros).toEqual([]);
  }, 60_000);
});
