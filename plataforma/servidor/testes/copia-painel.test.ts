// Configurar > Cópia de segurança, no navegador, com o servidor de verdade no banco local. Rode antes: ./montar-painel.sh
import { describe, it, expect, beforeAll, afterAll } from "vitest";
import { createRequire } from "node:module";
import { readFileSync, existsSync } from "node:fs";
import { resolve, join } from "node:path";
import { ambiente } from "./ambiente";
import worker from "../src/index";
import { importar } from "../src/catalogo";
import { Est } from "../src/estado-sync";

const { chromium } = createRequire(import.meta.url)("playwright");
const PUB = resolve(__dirname, "../publico"), BASE = "https://painel.teste", FOTOS = process.env.FOTOS, J = { "Content-Type": "application/json" };
let env: any, fim: any, nav: any;
beforeAll(async () => {
  ({ env, fim } = await ambiente({ SETUP_TOKEN: "codigo-de-instalacao-teste" })); await importar(env, JSON.parse(readFileSync(resolve(__dirname, "./amostra/dados.json"), "utf8")), "teste"); nav = await chromium.launch();
  await worker.fetch(new Request(BASE + "/api/admin/instalar", { method: "POST", headers: J, body: JSON.stringify({ setup: "codigo-de-instalacao-teste", nome: "Dono", email: "d@exemplo.com", senha: "Senha-forte-123" }) }), env);
});
afterAll(async () => { await nav?.close(); await fim?.(); });

describe.skipIf(!existsSync(resolve(PUB, "painel/index.html")))("tela Cópia de segurança", () => {
  it("liga, mostra o código, confirma quando a cópia chega e avisa atraso", async () => {
    const r = await worker.fetch(new Request(BASE + "/api/admin/entrar", { method: "POST", headers: J, body: JSON.stringify({ email: "d@exemplo.com", senha: "Senha-forte-123" }) }), env), cookie = r.headers.get("Set-Cookie")!.split(";")[0];
    const p = await (await nav.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: FOTOS ? 2 : 1 })).newPage(), erros: string[] = [];
    p.setDefaultTimeout(8000); p.on("pageerror", (e: any) => erros.push(String(e)));
    await p.route("**/*", async (rt: any) => {
      const q = rt.request(), u = new URL(q.url());
      if (u.origin !== BASE) return rt.fulfill({ status: 404, body: "" });
      if (u.pathname.startsWith("/painel/")) { const f = resolve(PUB, "." + (u.pathname.endsWith("/") ? u.pathname + "index.html" : u.pathname)); return existsSync(f) ? rt.fulfill({ body: readFileSync(f), contentType: f.endsWith(".js") ? "application/javascript" : f.endsWith(".html") ? "text/html; charset=utf-8" : "application/octet-stream" }) : rt.fulfill({ status: 404, body: "" }); }
      const s = await worker.fetch(new Request(q.url(), { method: q.method(), headers: { ...q.headers(), Cookie: cookie }, body: q.postData() ?? undefined }), env);
      await rt.fulfill({ status: s.status, headers: Object.fromEntries(s.headers), body: Buffer.from(await s.arrayBuffer()) });
    });
    const foto = async (n: string) => { if (FOTOS) { await p.waitForTimeout(500); await p.screenshot({ path: join(FOTOS, n + ".png") }); } };
    await p.goto(BASE + "/painel/#mais"); await p.waitForSelector("div[data-cpabrir]"); await p.waitForSelector("text=Desligada");
    await p.waitForTimeout(800); await p.evaluate(() => scrollTo(0, 1e5)); await foto("c1-configurar");
    await p.click("div[data-cpabrir]"); await foto("c2-desligada"); await p.click("[data-cpligar]"); await p.waitForSelector("[data-cpcopiar]"); await foto("c3-ligar");
    await p.click("[data-cpconferir]"); await p.waitForSelector("text=Ainda não chegou");
    await Est.put(env, "copia:ultima", JSON.stringify({ em: new Date().toISOString(), bytes: 4_200_000 }));
    await p.evaluate(() => (window as any).__copiaVer()); // a atualização automática passa antes do toque: Conferir tem que reconhecer a cópia mesmo assim
    await p.click("[data-cpconferir]"); await p.waitForSelector("text=Em dia"); expect(await p.locator("[data-cpcopiar]").count()).toBe(0); expect(await p.innerText(".sbody")).toContain("4,2 MB"); await foto("c4-em-dia");
    const velho = new Date(Date.now() - 3 * 864e5).toISOString();
    await Est.put(env, "copia:ultima", JSON.stringify({ em: velho, bytes: 4_200_000 })); await Est.put(env, "copia:ligadaEm", velho);
    await p.reload(); await p.waitForSelector("#rl-copia-alerta"); await foto("c5-atrasada");
    p.on("dialog", (d: any) => d.accept()); await p.click("#rl-copia-alerta"); await p.click("[data-cpdesligar]"); await p.waitForSelector(".sbody >> text=Desligada"); await p.waitForSelector("#rl-copia-alerta", { state: "detached" });
    expect(erros).toEqual([]);
  }, 60_000);
});
