// Aviso "a última publicação não foi ao ar" (23/12): a trava da loja ou o GitHub seguraram o que o painel publicou.
import { it, expect, beforeAll, afterAll, vi } from "vitest";
import { createRequire } from "node:module";
import { readFileSync, existsSync } from "node:fs";
import { resolve } from "node:path";
import { ambiente } from "./ambiente";
import worker from "../src/index";
import { chegouAoSite, conferirSiteNoAr, siteAtrasado } from "../src/site-no-ar";
import { linhaDoCep } from "../src/pedidos";

const { chromium } = createRequire(import.meta.url)("playwright");
const PUB = resolve(__dirname, "../publico"), BASE = "https://drgiga-plataforma.teste", pronto = existsSync(resolve(PUB, "painel/index.html"));
let env: any, fim: any, noAr = '{"a":1}', status = 200; let branch = '{"a":1}';
beforeAll(async () => {
  ({ env, fim } = await ambiente({ SETUP_TOKEN: "codigo-setup", GITHUB_TOKEN: "t", PUBLICAR_SITE: "ligado" }));
  vi.stubGlobal("fetch", async (u: any) => String(u).includes("/contents/dados.json") ? new Response(JSON.stringify({ sha: "s", content: btoa(branch) }))
    : String(u).startsWith("https://drgiga.github.io/dados.json") ? new Response(noAr, { status }) : new Response("", { status: 404 }));
});
afterAll(async () => { vi.unstubAllGlobals(); await fim?.(); });

it("avisa só depois de 15 minutos, não se engana com queda e some quando chega", async () => {
  const t = Date.parse("2026-12-24T00:00:00Z"), min = 60_000;
  await conferirSiteNoAr(env, t); expect(await siteAtrasado(env, t + 60 * min)).toBe(null);
  noAr = '{"a":0}'; await conferirSiteNoAr(env, t); await conferirSiteNoAr(env, t + 5 * min);
  expect(await siteAtrasado(env, t + 10 * min)).toBe(null); expect(await siteAtrasado(env, t + 16 * min)).toBe("2026-12-24T00:00:00.000Z");
  status = 500; await conferirSiteNoAr(env, t + 17 * min); expect(await siteAtrasado(env, t + 17 * min)).not.toBe(null);
  status = 200; noAr = branch; await conferirSiteNoAr(env, t + 20 * min); expect(await siteAtrasado(env, t + 60 * min)).toBe(null);
});

it("chegou ao site: olha só as partes publicadas, sem se prender ao estoque", async () => {
  const d = (msg: string, st: number, pp: number | null) => JSON.stringify({ produtos: [{ id: 1, pp, st, v: [{ l: "a", st }] }, { id: 2, pp: null, st }], config: { letreiroTopo: { mensagens: [msg] } } }), antes = [branch, noAr];
  branch = d("novo", 5, 900); noAr = d("velho", 5, null); status = 200;
  expect([await chegouAoSite(env, ["letreiroTopo"], []), await chegouAoSite(env, [], [1]), await chegouAoSite(env, ["cupons"], [2])]).toEqual([false, false, true]);
  noAr = d("novo", 3, 900); expect(await chegouAoSite(env, ["letreiroTopo"], [1])).toBe(true); // só o estoque ainda está diferente
  // zero lactose mora na configuração: só o produto igual não basta para dizer "já está no ar"
  const z = (k: string[]) => JSON.stringify({ config: { subcategoriasExtrasPorSku: { A: k } }, produtos: [{ id: 1, sku: "A", pr: 1 }] }), kx = ["subcategoriasExtrasPorSku"];
  branch = z(["proteinas-zero-lactose"]); noAr = z([]); expect([await chegouAoSite(env, kx, [1]), await chegouAoSite(env, [], [1])]).toEqual([false, true]);
  noAr = branch; expect(await chegouAoSite(env, kx, [1])).toBe(true);
  status = 500; expect(await chegouAoSite(env, ["letreiroTopo"], [])).toBe(null); status = 200; [branch, noAr] = antes;
});

it.skipIf(!pronto)("o painel mostra o aviso no celular e no PC, sem estourar a largura", async () => {
  noAr = '{"a":0}'; await conferirSiteNoAr(env, Date.now() - 20 * 60_000);
  await worker.fetch(new Request(BASE + "/api/admin/instalar", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ setup: "codigo-setup", nome: "Teste", email: "dono@exemplo.com", senha: "Senha-forte-123" }) }), env);
  const nav = await chromium.launch();
  for (const [n, viewport] of [["cel", { width: 390, height: 844 }], ["pc", { width: 1366, height: 768 }]] as const) {
    const p = await (await nav.newContext({ viewport })).newPage();
    await p.route("**/*", async (rt: any) => {
      const q = rt.request(), u = new URL(q.url());
      if (u.origin !== BASE) return rt.fulfill({ status: 404, body: "" });
      if (u.pathname.startsWith("/painel/")) {
        const f = resolve(PUB, "." + (u.pathname.endsWith("/") ? u.pathname + "index.html" : u.pathname));
        return existsSync(f) ? rt.fulfill({ status: 200, body: readFileSync(f), contentType: f.endsWith(".js") ? "application/javascript" : "text/html" }) : rt.fulfill({ status: 404, body: "" });
      }
      const r = await worker.fetch(new Request(q.url(), { method: q.method(), headers: q.headers(), body: q.postData() ?? undefined }), env);
      await rt.fulfill({ status: r.status, headers: Object.fromEntries(r.headers), body: Buffer.from(await r.arrayBuffer()) });
    });
    await p.goto(BASE + "/painel/"); await p.waitForSelector("#rl-login");
    await p.fill("#rl-e", "dono@exemplo.com"); await p.fill("#rl-s", "Senha-forte-123"); await p.click("#rl-login form > button");
    await p.waitForSelector("#rl-site-alerta"); expect(await p.textContent("#rl-site-alerta")).toContain("não foi ao ar");
    expect(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    if (process.env.FOTOS) await p.screenshot({ path: `${process.env.FOTOS}/${n}.png` });
  }
  await nav.close();
}, 60_000);

it("domínio próprio: o servidor lê os arquivos onde a loja está publicada, não no endereço do cliente", async () => {
  const lidos: string[] = [], antes = globalThis.fetch;
  vi.stubGlobal("fetch", async (u: any) => { lidos.push(String(u)); return antes(u); });
  const novo = { ...env, SITE_URL: "https://loja-propria.com.br", SITE_ARQUIVOS: "https://drgiga.github.io/" };
  noAr = branch; await conferirSiteNoAr(novo); await linhaDoCep(novo, "99990000");
  vi.stubGlobal("fetch", antes);
  expect(lidos.some((u) => u.startsWith("https://drgiga.github.io/dados.json"))).toBe(true); expect(lidos).toContain("https://drgiga.github.io/cep/99b.json");
  expect(lidos.filter((u) => u.includes("loja-propria"))).toEqual([]);
});
