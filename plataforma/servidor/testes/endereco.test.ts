import { describe, expect, it } from "vitest";
import { atender, type Env } from "../../endereco/entrada";

const env: Env = { ORIGEM: "https://loja.github.io", DOMINIO: "loja.com.br", ABERTO: "sim" };
const com = (r: Response) => { const visto: { url: string; init: any }[] = []; return { visto, buscar: (async (url: any, init: any) => { visto.push({ url: String(url), init }); return r; }) as typeof fetch }; };
const html = (t: string, status = 200, h: Record<string, string> = {}) => new Response(t, { status, headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "max-age=600", ...h } });

describe("endereço próprio da loja", () => {
  it("página: mesmo caminho e parâmetros na origem, endereço da loja no texto", async () => {
    const o = com(html('<link rel="canonical" href="https://loja.github.io/produto/x/">', 200, { "Set-Cookie": "a=1" }));
    const r = await atender(new Request("https://loja.com.br/produto/x/?nutri=ANA", { headers: { Cookie: "s=1", "If-None-Match": '"z"' } }), env, o.buscar);
    expect(o.visto[0].url).toBe("https://loja.github.io/produto/x/?nutri=ANA");
    expect(o.visto[0].init.headers.get("cookie")).toBeNull(); expect(o.visto[0].init.headers.get("if-none-match")).toBe('"z"');
    expect(await r.text()).toContain('href="https://loja.com.br/produto/x/"');
    expect(r.headers.get("cache-control")).toBe("max-age=600"); expect(r.headers.get("set-cookie")).toBeNull(); expect(r.headers.get("x-robots-tag")).toBeNull();
  });
  it("www e http vão para o endereço oficial com caminho e parâmetros", async () => {
    for (const de of ["https://www.loja.com.br/ofertas/?clube=abc&x=1", "http://loja.com.br/ofertas/?clube=abc&x=1"]) {
      const o = com(html("")), r = await atender(new Request(de), env, o.buscar);
      expect(r.status).toBe(301); expect(r.headers.get("location")).toBe("https://loja.com.br/ofertas/?clube=abc&x=1"); expect(o.visto).toHaveLength(0);
    }
  });
  it("arquivo passa igual; o que não é texto de página não é reescrito", async () => {
    const js = 'const a="https://loja.github.io/"', r = await atender(new Request("https://loja.com.br/app.js"), env, com(new Response(js, { headers: { "Content-Type": "application/javascript" } })).buscar);
    expect(await r.text()).toBe(js);
  });
  it("pedaço de arquivo (Range) só para foto e vídeo, nunca para página", async () => {
    for (const [f, v] of [["/c/1.webp", "bytes=0-9"], ["/", null], ["/index.html", null], ["/produto/x/", null]] as const) {
      const o = com(html("x")); await atender(new Request("https://loja.com.br" + f, { headers: { Range: "bytes=0-9" } }), env, o.buscar);
      expect(o.visto[0].init.headers.get("range")).toBe(v);
    }
  });
  it("produto sem página abre a loja (404 com o corpo) e 304 volta sem corpo", async () => {
    const r = await atender(new Request("https://loja.com.br/produto/novo/"), env, com(html("loja", 404)).buscar);
    expect([r.status, await r.text()]).toEqual([404, "loja"]);
    const n = await atender(new Request("https://loja.com.br/"), env, com(new Response(null, { status: 304, headers: { "Content-Type": "text/html" } })).buscar);
    expect(n.status).toBe(304);
  });
  it("redirecionamento da origem fica no domínio da loja", async () => {
    const r = await atender(new Request("https://loja.com.br/ofertas?a=1"), env, com(new Response(null, { status: 301, headers: { Location: "https://loja.github.io/ofertas/?a=1" } })).buscar);
    expect(r.headers.get("location")).toBe("/ofertas/?a=1");
  });
  it("só leitura; origem fora do ar dá aviso; antes da mudança o Google não registra", async () => {
    expect((await atender(new Request("https://loja.com.br/", { method: "POST", body: "x" }), env, com(html("")).buscar)).status).toBe(405);
    expect((await atender(new Request("https://loja.com.br/"), env, (async () => { throw new Error("fora"); }) as any)).status).toBe(502);
    expect((await atender(new Request("https://loja.com.br/"), { ...env, ABERTO: "nao" }, com(html("x")).buscar)).headers.get("x-robots-tag")).toBe("noindex");
    expect((await atender(new Request("https://drgiga-loja.x.workers.dev/"), env, com(html("x")).buscar)).headers.get("x-robots-tag")).toBe("noindex");
  });
});
