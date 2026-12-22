// Página /instalar no navegador de verdade (Chromium), falando com o Worker e o banco local.
import { describe, it, expect, beforeAll, afterAll } from "vitest";
import { createRequire } from "node:module";
import { ambiente } from "./ambiente";
import worker from "../src/index";

const { chromium } = createRequire(import.meta.url)("playwright");
let env: any, fim: any, nav: any;
beforeAll(async () => { ({ env, fim } = await ambiente({ SETUP_TOKEN: "codigo-de-instalacao-teste" })); nav = await chromium.launch(); });
afterAll(async () => { await nav?.close(); await fim?.(); });

async function abrir() {
  const p = await nav.newPage();
  await p.route("https://srv/**", async (rt: any) => {
    const q = rt.request();
    const r = await worker.fetch(new Request(q.url(), { method: q.method(), headers: q.headers(), body: q.postData() ?? undefined }), env);
    await rt.fulfill({ status: r.status, headers: Object.fromEntries(r.headers), body: Buffer.from(await r.arrayBuffer()) });
  });
  await p.goto("https://srv/instalar");
  return p;
}
const preencher = async (p: any, setup: string, s1 = "Senha-forte-123", s2 = s1) => {
  await p.fill("#setup", setup); await p.fill("#nome", "Dono Teste"); await p.fill("#email", "dono@exemplo.com");
  await p.fill("#senha", s1); await p.fill("#senha2", s2); await p.click("button");
};

describe("página de instalação do painel", () => {
  it("código errado, senhas diferentes, depois cria o login; segunda vez é recusada; login funciona", async () => {
    const p = await abrir();
    expect(await p.title()).toBe("Login do painel");
    await preencher(p, "codigo-errado");
    await expect.poll(() => p.textContent("#msg")).toContain("Código de instalação inválido");
    await preencher(p, "codigo-de-instalacao-teste", "Senha-forte-123", "Outra-senha-456");
    await expect.poll(() => p.textContent("#msg")).toContain("não são iguais");
    await preencher(p, "codigo-de-instalacao-teste");
    await expect.poll(() => p.textContent("#msg")).toContain("Login criado");
    expect(await p.isDisabled("button")).toBe(true);
    const p2 = await abrir();
    await preencher(p2, "codigo-de-instalacao-teste");
    await expect.poll(() => p2.textContent("#msg")).toContain("já tem dono");
    const r = await worker.fetch(new Request("https://srv/api/admin/entrar", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ email: "dono@exemplo.com", senha: "Senha-forte-123" }) }), env);
    expect(r.status).toBe(200);
    expect(r.headers.get("Set-Cookie")).toContain("HttpOnly");
  }, 60_000);
});

describe("esqueci minha senha (dono)", () => {
  it("código errado e e-mail errado são recusados; certo troca a senha, derruba a sessão e a senha antiga para de funcionar", async () => {
    const entrar = (senha: string) => worker.fetch(new Request("https://srv/api/admin/entrar", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ email: "dono@exemplo.com", senha }) }), env);
    const r0 = await entrar("Senha-forte-123"); expect(r0.status).toBe(200);
    const cookie = r0.headers.get("Set-Cookie")!.split(";")[0];
    const p = await abrir();
    await p.click("#troca");
    expect(await p.textContent("#tit")).toBe("Esqueci minha senha");
    const troca = async (setup: string, email: string) => { await p.fill("#setup", setup); await p.fill("#email", email); await p.fill("#senha", "Nova-senha-789"); await p.fill("#senha2", "Nova-senha-789"); await p.click("#bt"); };
    await troca("codigo-errado", "dono@exemplo.com");
    await expect.poll(() => p.textContent("#msg")).toContain("Código de instalação inválido");
    await troca("codigo-de-instalacao-teste", "outro@exemplo.com");
    await expect.poll(() => p.textContent("#msg")).toContain("não é o do dono");
    await troca("codigo-de-instalacao-teste", "dono@exemplo.com");
    await expect.poll(() => p.textContent("#msg")).toContain("Senha trocada");
    const eu = await worker.fetch(new Request("https://srv/api/admin/eu", { headers: { Cookie: cookie } }), env);
    expect(eu.status).toBe(401); // sessão antiga caiu
    expect((await entrar("Senha-forte-123")).status).toBe(401);
    expect((await entrar("Nova-senha-789")).status).toBe(200);
  }, 60_000);
  it("código errado 5 vezes bloqueia por 15 minutos", async () => {
    const tenta = () => worker.fetch(new Request("https://srv/api/admin/redefinir-senha", { method: "POST", headers: { "Content-Type": "application/json", "CF-Connecting-IP": "9.9.9.9" }, body: JSON.stringify({ setup: "x", email: "dono@exemplo.com", senha: "Nova-senha-000" }) }), env);
    for (let i = 0; i < 5; i++) expect((await tenta()).status).toBe(403);
    expect((await tenta()).status).toBe(429);
  });
});
