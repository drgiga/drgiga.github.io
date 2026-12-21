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
    expect(await p.title()).toBe("Criar login do painel");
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
