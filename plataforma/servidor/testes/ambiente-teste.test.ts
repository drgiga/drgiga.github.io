// O ambiente de teste (plataforma/teste) não pode alcançar nada de verdade: nem por configuração, nem por chamada para fora.
import { describe, it, expect, afterAll, beforeAll } from "vitest";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { ambiente } from "./ambiente";

const ler = (f: string) => readFileSync(resolve(__dirname, "../..", f), "utf8");
const campo = (t: string, k: string) => t.match(new RegExp(`^${k} = "([^"]+)"`, "m"))?.[1];
let env: any, fim: any, sair: any, trancarSaida: any;
const original = globalThis.fetch;
beforeAll(async () => {
  ({ env, fim } = await ambiente({ AMBIENTE: "teste", SITE_URL: "https://teste.local", GITHUB_REPO: "teste/loja-de-teste", GITHUB_TOKEN: "simulado", PUBLICAR_SITE: "ligado" }));
  const inicial = JSON.stringify({ produtos: [], config: { a: "ção" } });
  env.ASSETS = { fetch: async (r: Request) => (new URL(r.url).pathname === "/_teste/dados-inicial.json" ? new Response(inicial) : new Response("", { status: 404 })) };
  ({ sair, trancarSaida } = await import("../../teste/saida"));
});
afterAll(async () => { globalThis.fetch = original; await fim?.(); });

describe("ambiente de teste separado", () => {
  it("nome, banco e endereço são outros, e nenhum segredo real está previsto", () => {
    const real = ler("servidor/wrangler.toml"), teste = ler("teste/wrangler.toml");
    for (const k of ["name", "database_name", "SITE_URL", "GITHUB_REPO", "GITHUB_BRANCH"]) { expect(campo(teste, k), k).toBeTruthy(); expect(campo(teste, k), k).not.toBe(campo(real, k)); }
    expect(teste).not.toMatch(/drgiga-plataforma|drgiga\.github\.io/);
    expect(teste).toMatch(/^PAGAMENTO_ONLINE = "desligado"/m); expect(teste).toMatch(/^OLIST_ESCRITA = "desligado"/m);
    const wf = readFileSync(resolve(__dirname, "../../../.github/workflows/ambiente-teste.yml"), "utf8");
    expect([...wf.matchAll(/secrets\.(\w+)/g)].map((m) => m[1]).filter((s) => !s.startsWith("CLOUDFLARE_"))).toEqual([]);
  });
  it("as páginas do servidor abrem no teste (o convite caía na loja, 28/12)", () => { for (const p of ["/instalar", "/convite"]) expect(ler("teste/entrada.ts")).toContain(`p === "${p}"`); });
  it("recusa toda chamada para fora: Olist, pagamento, GitHub e loja de verdade", async () => {
    trancarSaida(env);
    for (const u of ["https://api.tiny.com.br/api2/info.php", "https://accounts.tiny.com.br/token", "https://api.asaas.com/v3/checkouts", "https://api-sandbox.asaas.com/v3/checkouts", "https://api.infinitepay.io/x",
      "https://api.github.com/repos/drgiga/drgiga.github.io/contents/dados.json", "https://raw.githubusercontent.com/drgiga/drgiga.github.io/x/dados.json", "https://drgiga.github.io/dados.json", "https://drgiga-plataforma.drgiga.workers.dev/api/saude"])
      await expect(fetch(u), u).rejects.toThrow(/bloqueada/);
    await expect(fetch("https://teste.local/api/pedido", { method: "POST" })).rejects.toThrow(/bloqueada/);
  });
  it("publicar grava só no banco de teste e recusa versão velha", async () => {
    const url = "https://api.github.com/repos/teste/loja-de-teste/contents/dados.json", pega = async () => (await sair(env, new Request(url))).json();
    const a: any = await pega(), novo = JSON.stringify({ produtos: [1], config: { a: "ção" } });
    const put = (sha: string) => sair(env, new Request(url, { method: "PUT", body: JSON.stringify({ sha, content: Buffer.from(novo).toString("base64") }) }));
    expect((await put("velho")).status).toBe(409);
    expect((await put(a.sha)).status).toBe(200);
    expect(Buffer.from(((await pega()) as any).content, "base64").toString()).toBe(novo);
    expect(await (await fetch("https://teste.local/dados.json")).text()).toBe(novo);
  });
});
