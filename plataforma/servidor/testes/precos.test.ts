// Preço e custo com ou sem o Olist (28/12, Fernando: "eu quero as duas opções"). Olist e GitHub simulados, preços inventados. Rode antes: ./montar-painel.sh
import { describe, it, expect, beforeAll, afterAll, vi } from "vitest";
import { createRequire } from "node:module";
import { readFileSync, existsSync } from "node:fs";
import { resolve } from "node:path";
import { ambiente } from "./ambiente";
import worker from "../src/index";
import { importar, exportar } from "../src/catalogo";
import { Est } from "../src/estado-sync";

const { chromium } = createRequire(import.meta.url)("playwright");
const PUB = resolve(__dirname, "../publico"), RAIZ = resolve(__dirname, "../../.."), pronto = existsSync(resolve(PUB, "painel/index.html")), BASE = "https://painel.teste", SENHA = "Senha-da-ana-2026";
let site: any = JSON.parse(readFileSync(resolve(__dirname, "./amostra/dados.json"), "utf8")), sha = 0, githubFora = false, olistFora = false;
let env: any, fim: any, nav: any, dono = "", ana = "", idAna = 0; const erros: string[] = [];
const olist: Record<string, number> = {}; // SKU -> preço no Olist (centavos), o que a leitura traz
const metodos = new Set<string>();
const pede = async (m: string, c: string, b?: any, ck = dono) => { const r = await worker.fetch(new Request(BASE + c, { method: m, headers: { Cookie: ck, Origin: BASE }, ...(b ? { body: JSON.stringify(b) } : {}) }), env); return { s: r.status, j: (await r.json()) as any, ck: (r.headers.get("set-cookie") ?? "").split(";")[0] }; };
const lista = async (ck = dono) => (await pede("GET", "/api/admin/produtos?completo=1", undefined, ck)).j;
const um = async (id: number, ck = dono) => (await lista(ck)).itens.find((p: any) => p.id === id);
const pub = (produtos: any[], ck = dono) => pede("POST", "/api/admin/config/publicar", { config: {}, produtos }, ck);
const naLoja = (id: number) => site.produtos.find((p: any) => p.id === id);
let A: any, B: any, C: any, D: any, SAB: any, PROMO: any; const ids: Record<string, number> = {};

beforeAll(async () => {
  ({ env, fim } = await ambiente({ SETUP_TOKEN: "codigo-de-instalacao-teste", GITHUB_TOKEN: "x", PUBLICAR_SITE: "ligado", OLIST_TOKEN: "token-de-teste" }));
  const antes = globalThis.fetch;
  vi.stubGlobal("fetch", async (u: any, i?: any) => {
    u = String(u);
    if (u.startsWith("https://api.tiny.com.br/api2/")) {
      metodos.add(u.slice(29)); if (olistFora) return new Response("", { status: 500 });
      return new Response(JSON.stringify({ retorno: { status_processamento: 3, status: "OK", pagina: 1, numero_paginas: 1, produtos: Object.entries(olist).map(([codigo, p]) => ({ produto: { id: ids[codigo], codigo, nome: "x", preco: (p / 100).toFixed(2) } })) } }));
    }
    if (u.startsWith("https://raw.githubusercontent.com/")) return new Response(JSON.stringify(site));
    if (u.includes("/contents/dados.json")) {
      if (i?.method === "PUT") { if (githubFora) return new Response("{}", { status: 401 }); site = JSON.parse(Buffer.from(JSON.parse(i.body).content, "base64").toString()); return new Response(JSON.stringify({ content: { sha: "s" + ++sha } })); }
      return new Response(JSON.stringify({ sha: "s" + sha, content: Buffer.from(JSON.stringify(site)).toString("base64") }));
    }
    return antes(u, i);
  });
  await importar(env, site, "teste"); await env.KV.put("dono:estoque", "plataforma");
  await pede("POST", "/api/admin/instalar", { setup: "codigo-de-instalacao-teste", nome: "Dono", email: "dono@exemplo.com", senha: "Senha-forte-123" });
  dono = (await pede("POST", "/api/admin/entrar", { email: "dono@exemplo.com", senha: "Senha-forte-123" })).ck;
  const L = (await lista()).itens.filter((p: any) => p.ativo && p.preco > 9000), sv = L.filter((p: any) => !p.variacoes.length && !p.preco_promo);
  [A, B, C, D] = sv; PROMO = L.find((p: any) => !p.variacoes.length && p.preco_promo) ?? sv[4]; SAB = L.find((p: any) => p.variacoes.length > 1 && p.variacoes.every((v: any) => v.preco == null));
  let n = 1; const poe = async (codigo: string, preco: number, o: any = {}) => { ids[codigo] = n; olist[codigo] = preco; await env.DB.prepare("INSERT INTO olist_itens (olist_id, codigo, nome, tipo, pai_id, grade, preco, custo, lido_em) VALUES (?,?,'x',?,?,?,?,?,'x')").bind(n++, codigo, o.tipo ?? "N", o.pai ?? null, o.grade ?? null, preco, o.custo ?? null).run(); };
  await poe(A.sku, A.preco, { custo: 5000 }); await poe(B.sku, B.preco); await poe(C.sku, C.preco); await poe(PROMO.sku, PROMO.preco);
  await poe(SAB.sku, SAB.preco, { tipo: "P" }); const pai = n - 1; for (const v of SAB.variacoes) await poe(SAB.sku + "-" + v.rotulo, SAB.preco, { pai, grade: v.rotulo });
  await Est.put(env, "olist2:fase", "pronto"); await Est.put(env, "olist2:extra", "feito"); await Est.put(env, "olist2:extraEm", new Date(Date.now() - 1800e3).toISOString());
  const c = (await pede("POST", "/api/admin/equipe", { nome: "Ana Lima", email: "ana@exemplo.com" })).j.link.split("#")[1];
  await pede("POST", "/api/convite", { convite: c, senha: SENHA }, ""); ana = (await pede("POST", "/api/admin/entrar", { email: "ana@exemplo.com", senha: SENHA }, "")).ck; idAna = (await pede("GET", "/api/admin/equipe")).j.pessoas[1].id;
}, 90_000);
afterAll(async () => { await nav?.close(); await fim?.(); });

describe("servidor", () => {
  it("preço definido aqui vai para a loja e fica travado para o Olist; nada é enviado ao Olist", async () => {
    const r = await pub([{ id: A.id, preco: 12345, precoDe: "aqui", precoVisto: A.preco }]); expect(r.s, JSON.stringify(r.j)).toBe(200);
    expect(naLoja(A.id).pr).toBe(12345); expect(await um(A.id)).toMatchObject({ preco: 12345, precoAqui: true, precoOlist: A.preco });
    expect([...metodos]).toEqual([]); // publicar não fala com o Olist
  });
  it("voltar a seguir o Olist só aceita o preço que está lá", async () => {
    expect((await pub([{ id: A.id, preco: 11111, precoDe: "olist", precoVisto: 12345 }])).s).toBe(409); expect((await um(A.id)).preco).toBe(12345);
    expect((await pub([{ id: A.id, preco: A.preco, precoDe: "olist", precoVisto: 12345 }])).s).toBe(200); expect(await um(A.id)).toMatchObject({ preco: A.preco, precoAqui: false }); expect(naLoja(A.id).pr).toBe(A.preco);
  });
  it("recusa preço inválido, preço que outra tela já mudou e promoção que ficaria mais cara", async () => {
    for (const preco of [0, -5, 10.5, "9000", null, 10_000_000]) expect((await pub([{ id: A.id, preco, precoDe: "aqui", precoVisto: A.preco }])).s).toBe(400);
    expect((await pub([{ id: A.id, preco: 9000, precoDe: "aqui", precoVisto: A.preco - 1 }])).s).toBe(409); expect((await pub([{ id: A.id, preco: 9000 }])).s).toBe(409);
    await env.DB.prepare("UPDATE produtos SET preco_promo=8000 WHERE id=?").bind(D.id).run(); expect((await pub([{ id: D.id, preco: 7000, precoDe: "aqui", precoVisto: D.preco }])).s).toBe(400);
    expect((await pub([{ id: D.id, preco: 7000, precoDe: "aqui", precoVisto: D.preco, preco_promo: 7000 }])).s).toBe(400);
    expect((await pub([{ id: D.id, preco: 7000, precoDe: "aqui", precoVisto: D.preco, preco_promo: 6000 }])).j).toMatchObject({ publicado: true }); expect(naLoja(D.id)).toMatchObject({ pr: 7000, pp: 6000 });
    expect((await um(A.id)).preco).toBe(A.preco);
  });
  it("se a publicação falha, preço, trava e promoção voltam como estavam", async () => {
    const antes = await env.DB.prepare("SELECT preco, preco_promo, preco_local, promo_local, promo_olist_status FROM produtos WHERE id=?").bind(D.id).first(); githubFora = true;
    expect((await pub([{ id: D.id, preco: 5000, precoDe: "aqui", precoVisto: 7000, preco_promo: null }])).s).toBeGreaterThanOrEqual(400); githubFora = false;
    expect(await env.DB.prepare("SELECT preco, preco_promo, preco_local, promo_local, promo_olist_status FROM produtos WHERE id=?").bind(D.id).first()).toEqual(antes);
  });
  it("a loja inteira de uma vez cabe no limite de consultas do banco, e a falha no fim desfaz tudo", async () => {
    let n = 0; const LIM = 1000, bd = env.DB, conta = (q: number) => { n += q; if (n > LIM) throw new Error("Too many API requests by single worker invocation."); };
    const cru = Symbol(), stmt = (s: any): any => ({ [cru]: s, bind: (...a: any[]) => stmt(s.bind(...a)), run: async () => (conta(1), s.run()), all: async () => (conta(1), s.all()), first: async (...a: any[]) => (conta(1), s.first(...a)), raw: async (...a: any[]) => (conta(1), s.raw(...a)) });
    const env2 = { ...env, DB: { prepare: (q: string) => stmt(bd.prepare(q)), batch: async (l: any[]) => (conta(l.length), bd.batch(l.map((x) => x[cru]))) } };
    const manda = async (produtos: any[]) => { n = 0; const r = await worker.fetch(new Request(BASE + "/api/admin/config/publicar", { method: "POST", headers: { Cookie: dono, Origin: BASE }, body: JSON.stringify({ config: {}, produtos }) }), env2 as any); return { s: r.status, j: (await r.json()) as any, n }; };
    const foto = async () => JSON.stringify([(await bd.prepare("SELECT id, preco, preco_promo, preco_local, promo_local, promo_olist_status, ativo, categoria, extra FROM produtos ORDER BY id").all()).results, (await bd.prepare("SELECT produto_id, rotulo, ordem, ativo, extra, foto FROM variacoes ORDER BY produto_id, rotulo").all()).results]);
    // amostra pequena: completa até 390 produtos, mais que a loja tem
    const base = (await bd.prepare("SELECT * FROM produtos WHERE id=?").bind(C.id).first()) as any, cols = Object.keys(base), extras: number[] = [];
    const total = (await lista()).itens.length; for (let i = total; i < 390; i++) extras.push(90_000 + i);
    for (const id of extras) { const o = { ...base, id, sku: "LOTE-" + id, nome: "Lote " + id, olist_id: null, slug: "lote-" + id }; await bd.prepare(`INSERT INTO produtos (${cols.join(",")}) VALUES (${cols.map(() => "?").join(",")})`).bind(...cols.map((c) => (o as any)[c] ?? null)).run(); }
    const antes = await foto(), siteAntes = JSON.stringify(site), todos = (await lista()).itens; expect(todos.length).toBe(390);
    const muda = todos.map((p: any) => ({ id: p.id, preco: p.preco + 1000, precoDe: "aqui", precoVisto: p.preco, preco_promo: p.preco - 100, ativo: !p.ativo, categoria: p.sub }));
    githubFora = true; const f = await manda(muda); githubFora = false;
    expect(f.s).toBeGreaterThanOrEqual(400); expect(await foto()).toBe(antes); expect(JSON.stringify(site)).toBe(siteAntes); expect(f.n).toBeLessThan(200);
    const so = muda.map(({ id, preco, precoDe, precoVisto }: any) => ({ id, preco, precoDe, precoVisto })), ok = await manda(so);
    expect(ok.s, JSON.stringify(ok.j)).toBe(200); expect(ok.n).toBeLessThan(200); expect(naLoja(C.id).pr).toBe(C.preco + 1000);
    expect((await bd.prepare("SELECT COUNT(*) AS n FROM produtos WHERE preco_local=1").first()).n).toBe(390);
    const h = await bd.prepare("SELECT antes, depois FROM auditoria WHERE chave=? AND acao='preço definido no painel' ORDER BY id DESC LIMIT 1").bind(String(C.id)).first(); expect([JSON.parse(h.antes).preco, JSON.parse(h.depois)]).toEqual([C.preco, { preco: C.preco + 1000, preco_local: 1 }]);
    // arruma a casa para os próximos
    for (const p of JSON.parse(antes)[0]) if (!extras.includes(p.id)) await bd.prepare("UPDATE produtos SET preco=?, preco_promo=?, preco_local=? WHERE id=?").bind(p.preco, p.preco_promo, p.preco_local, p.id).run();
    await bd.prepare("DELETE FROM produtos WHERE sku LIKE 'LOTE-%'").run(); await pub([{ id: C.id, preco: C.preco, precoDe: "aqui", precoVisto: C.preco }]); await bd.prepare("UPDATE produtos SET preco_local=0 WHERE id=?").bind(C.id).run(); expect(naLoja(C.id).pr).toBe(C.preco);
  }, 60_000);
  it("produto com sabores usa o preço dos sabores; se lá são diferentes, fica de fora", async () => {
    expect((await um(SAB.id)).precoOlist).toBe(SAB.preco); const f = SAB.sku + "-" + SAB.variacoes[0].rotulo;
    await env.DB.prepare("UPDATE olist_itens SET preco=1 WHERE codigo=?").bind(f).run(); expect((await um(SAB.id)).precoOlist).toBe("varios"); await env.DB.prepare("UPDATE olist_itens SET preco=? WHERE codigo=?").bind(SAB.preco, f).run();
  });
  it("trazer lê o Olist na hora, e a leitura sozinha não muda preço nenhum da loja", async () => {
    olist[B.sku] = B.preco + 1000; const antes = JSON.stringify(await exportar(env)), r = await pede("POST", "/api/admin/precos/ler", { inicio: "" });
    expect(r.j).toMatchObject({ pronto: true, espera: false }); expect([...metodos]).toEqual(["produtos.pesquisa.php"]); expect(JSON.stringify(await exportar(env))).toBe(antes); expect((await um(B.id)).precoOlist).toBe(B.preco + 1000);
  });
  it("custo definido aqui vale no lugar do Olist, em todos os sabores, e volta atrás; não vai para a loja nem para o histórico", async () => {
    const poe = (id: number, custo: any, ck = dono) => pede("PUT", `/api/admin/produtos/${id}/custo`, { custo }, ck);
    expect((await poe(A.id, 4321)).s).toBe(200); expect((await um(A.id)).custo).toEqual({ custo: 4321, medio: null, aqui: true, olist: 5000 }); expect((await poe(SAB.id, 3000)).s).toBe(200); expect((await um(SAB.id)).variacoes.every((v: any) => v.custo.custo === 3000)).toBe(true);
    expect(JSON.stringify(await exportar(env))).not.toMatch(/custo/i); expect(JSON.stringify((await pede("GET", "/api/admin/auditoria")).j)).not.toContain("4321");
    for (const x of [0, -1, 1.5, "10"]) expect((await poe(A.id, x)).s).toBe(400); expect((await poe(999999, 100)).s).toBe(404);
    expect((await poe(A.id, null)).s).toBe(200); expect((await um(A.id)).custo).toEqual({ custo: 5000, medio: null }); await poe(SAB.id, null);
    expect((await poe(A.id, 1, ana)).s).toBe(403); expect((await poe(A.id, 1, "")).s).toBe(401);
  });
  it("vários custos voltam ao Olist de uma vez: sem custo lá fica como está, e só com permissão", async () => {
    const poe = (x: any, custo: number) => pede("PUT", `/api/admin/produtos/${x.id}/custo`, { custo }), manda = (l: any[], ck = dono) => pede("POST", "/api/admin/custos/olist", { produtos: l }, ck);
    await poe(A, 4100); await poe(B, 4200); await poe(SAB, 4300); await env.DB.prepare("UPDATE olist_itens SET custo=3900 WHERE codigo=?").bind(SAB.sku + "-" + SAB.variacoes[0].rotulo).run();
    const l = [{ id: A.id, custoVisto: 4100 }, { id: B.id, custoVisto: 4200 }, { id: SAB.id, custoVisto: 4300 }];
    expect((await manda(l, ana)).s).toBe(403); for (const x of [[], [null], [{ id: "abc" }]] as any) expect((await manda(x)).s).toBe(400); expect((await manda([{ id: 987654, custoVisto: 1 }])).s).toBe(404);
    expect((await manda([{ id: A.id, custoVisto: 1 }])).j).toMatchObject({ feitos: 0, mudou: 1 }); expect((await um(A.id)).custo.custo).toBe(4100);
    expect((await manda([...l, l[0]])).j).toMatchObject({ feitos: 2, semOlist: 1, mudou: 0 });
    expect((await um(A.id)).custo).toMatchObject({ custo: 5000 }); expect((await um(B.id)).custo).toMatchObject({ custo: 4200, aqui: true }); expect((await um(SAB.id)).variacoes[0].custo.custo).toBe(3900);
    expect(JSON.stringify((await env.DB.prepare("SELECT antes, depois FROM auditoria WHERE acao LIKE 'custo volta%'").all()).results)).not.toMatch(/4100|4200|4300/);
    await env.DB.prepare("UPDATE produtos SET custo_local=NULL").run(); await env.DB.prepare("UPDATE olist_itens SET custo=NULL WHERE codigo LIKE ?").bind(SAB.sku + "-%").run();
  });
  it("chave geral: tudo aqui recusa o Olist sem apagar a escolha de cada produto; só o dono muda", async () => {
    expect((await pede("PUT", "/api/admin/precos/central", { central: "aqui" }, ana)).s).toBe(403); expect((await pede("PUT", "/api/admin/precos/central", { central: "x" })).s).toBe(400);
    const t = (await lista()).itens.map((p: any) => p.precoAqui); expect((await pede("PUT", "/api/admin/precos/central", { central: "aqui" })).j.central).toBe("aqui"); expect((await lista()).precos.central).toBe("aqui");
    expect((await pub([{ id: B.id, preco: B.preco + 1000, precoDe: "olist", precoVisto: B.preco }])).s).toBe(409);
    expect((await pede("PUT", "/api/admin/precos/central", { central: "olist" })).j.central).toBe("olist"); expect((await lista()).itens.map((p: any) => p.precoAqui)).toEqual(t);
  });
  it("loja sem Olist: preço e custo são daqui, sem precisar escolher nada", async () => {
    const tk = env.OLIST_TOKEN; env.OLIST_TOKEN = ""; try { expect((await lista()).precos.central).toBe("aqui"); expect((await pede("PUT", "/api/admin/precos/central", { central: "olist" })).s).toBe(409); expect((await pede("POST", "/api/admin/precos/ler", {})).s).toBe(409); } finally { env.OLIST_TOKEN = tk; }
  });
  it("sem a migração 0081 o painel abre e o custo do Olist continua aparecendo", async () => {
    await env.DB.prepare("ALTER TABLE produtos DROP COLUMN custo_local").run(); try { expect((await um(A.id)).custo.custo).toBe(5000); } finally { await env.DB.prepare("ALTER TABLE produtos ADD COLUMN custo_local INTEGER").run(); }
  });
});

describe.skipIf(!pronto)("no painel", () => {
  async function pagina(ck: string, w = 390) {
    nav ||= await chromium.launch(); const ctx = await nav.newContext({ viewport: { width: w, height: 844 }, deviceScaleFactor: process.env.FOTO_DIR ? 2 : 1 }), p = await ctx.newPage(); p.setDefaultTimeout(15_000); p.on("pageerror", (x: any) => erros.push(String(x))); p.on("dialog", (d: any) => d.accept());
    await ctx.route("**/*", async (rt: any) => {
      const q = rt.request(), u = new URL(q.url());
      if (u.origin !== BASE) { const f = resolve(RAIZ, "." + u.pathname); return existsSync(f) && u.pathname.length > 1 ? rt.fulfill({ status: 200, body: readFileSync(f), contentType: "image/webp", headers: { "Access-Control-Allow-Origin": "*" } }) : rt.fulfill({ status: 404, body: "" }); }
      if (u.pathname.startsWith("/painel/")) { const f = resolve(PUB, "." + (u.pathname.endsWith("/") ? u.pathname + "index.html" : u.pathname)); return existsSync(f) ? rt.fulfill({ status: 200, body: readFileSync(f), contentType: f.endsWith(".js") ? "application/javascript" : f.endsWith(".webp") ? "image/webp" : "text/html" }) : rt.fulfill({ status: 404, body: "" }); }
      const r = await worker.fetch(new Request(q.url(), { method: q.method(), headers: { ...q.headers(), Cookie: ck }, body: q.postData() ?? undefined }), env); await rt.fulfill({ status: r.status, headers: Object.fromEntries(r.headers), body: Buffer.from(await r.arrayBuffer()) });
    });
    return p;
  }
  const lar = async (p: any, t = "produtos") => { await p.goto(BASE + "/painel/?" + Math.random() + "#" + t); await p.waitForFunction(() => (window as any).__painel?.S.temOl !== undefined && (window as any).__painel.S.produtos.some((x: any) => x.real) && document.querySelector("#rl-faixa")); await p.waitForTimeout(300); };
  const ficha = async (p: any, x: any) => { await p.evaluate((s: string) => (document.querySelector(`[data-prod="${s}"] .t b`) as any).click(), x.sku); await p.waitForSelector('.sheet:has-text("Editar produto")'); };
  const foto = async (p: any, n: string) => { if (process.env.FOTO_DIR) { await p.waitForTimeout(2600); await p.screenshot({ path: `${process.env.FOTO_DIR}/${n}.png` }); } };
  const txt = async (p: any, s = ".sheet") => (await p.innerText(s)).replace(/\u00a0/g, " "), r$ = (c: number) => "R$ " + (c / 100).toFixed(2).replace(".", ",").replace(/\B(?=(\d{3})+(?!\d))/g, ".");
  const publicar = async (p: any) => { await p.click("#pubGo"); const t = await txt(p); await foto(p, "resumo-" + Date.now()); await p.click("[data-pubok]"); await p.waitForFunction(() => !(window as any).__painel.S.pend.length); await p.waitForTimeout(700); return t; };

  it("muda o preço na ficha, publica, e o Olist não mexe mais nele", async () => {
    const p = await pagina(dono); await lar(p); await ficha(p, C); expect(await txt(p, "#pPreco")).toContain("Igual ao Olist"); await foto(p, "1-ficha");
    await p.click("#pPreco [data-pgest]"); await p.waitForSelector("[data-gpde]"); await foto(p, "2-precos"); await p.click("[data-gpa^=preco]"); await p.fill("#pzV", "135,90"); await foto(p, "3-novo-preco"); await p.click('[data-pz="ok|"]');
    expect(await p.getAttribute('[data-gpde="aqui"]', "aria-pressed")).toBe("true"); await p.click(".sh [data-close]"); await p.waitForSelector("#pPreco"); expect(await txt(p, "#pPreco")).toMatch(/R\$ 135,90[\s\S]*Definido aqui · no Olist está/); await p.click(".sh [data-close]"); expect(naLoja(C.id).pr).toBe(C.preco); // ainda não publicou
    const t = await publicar(p); expect(t).toContain("R$ 135,90"); expect(t).toContain("preço definido aqui"); expect(naLoja(C.id).pr).toBe(13590); expect(await um(C.id)).toMatchObject({ preco: 13590, precoAqui: true }); expect(erros).toEqual([]);
  });
  it("preço digitado errado (muito diferente) ganha aviso antes de publicar", async () => {
    const p = await pagina(dono); await lar(p); await p.evaluate((s: string) => (document.querySelector(`[data-pgest="${s}"]`) as any).click(), C.sku); await p.click("[data-gpa^=preco]"); await p.fill("#pzV", "12,99"); await p.click('[data-pz="ok|"]'); await p.click(".sh [data-close]");
    await p.click("#pubGo"); const t = await txt(p); await foto(p, "10-aviso"); expect(t).toContain("Confira: preço mudou muito"); expect(t).toMatch(/de R\$ 135,90 para R\$ 12,99 \(−90%\)/); expect(t).toContain("Publicar mesmo assim");
    await p.click("[data-pubdesc]"); await p.click("[data-pubdescok]"); await p.waitForTimeout(500); expect(naLoja(C.id).pr).toBe(13590); expect(erros).toEqual([]);
  });
  it("rascunho do preço volta ao recarregar", async () => {
    const p = await pagina(dono); await lar(p); await p.evaluate((s: string) => (document.querySelector(`[data-pgest="${s}"]`) as any).click(), C.sku); await p.click("[data-gpa^=preco]"); await p.fill("#pzV", "140"); await p.click('[data-pz="ok|"]'); await p.waitForTimeout(500);
    await lar(p); expect(await p.evaluate((s: string) => { const x = (window as any).__painel.S.produtos.find((y: any) => y.sku === s); return [x.pr, x.pl, (window as any).__painel.S.pend.length]; }, C.sku)).toEqual([14000, true, 1]); expect((await um(C.id)).preco).toBe(13590);
  });
  it("trazer do Olist: mostra antes e depois, respeita o definido aqui, desmarca mudança grande e só muda ao publicar", async () => {
    olist[A.sku] = Math.round(A.preco * 1.05); olist[B.sku] = Math.round(B.preco * 0.5); olist[C.sku] = 99900; olist[PROMO.sku] = PROMO.preco + 500;
    const p = await pagina(dono); await lar(p); await foto(p, "4-lista"); await p.click("[data-traz]"); await p.waitForSelector("[data-tzok]"); const t = await txt(p); await foto(p, "5-trazer");
    expect(t).toContain(r$(olist[A.sku])); expect(t).toContain("Um mudou muito"); expect(await p.isChecked(`[data-tzc="${B.sku}"]`)).toBe(false); expect(await p.isChecked(`[data-tzc="${A.sku}"]`)).toBe(true); expect(await p.$(`[data-tzc="${C.sku}"]`)).toBeNull(); expect(t).toMatch(/definidos? aqui/);
    await p.click("[data-tzok]"); expect(naLoja(A.id).pr).toBe(A.preco); await publicar(p);
    expect(naLoja(A.id).pr).toBe(olist[A.sku]); expect(naLoja(B.id).pr).toBe(B.preco); expect(naLoja(C.id).pr).toBe(13590); expect(naLoja(PROMO.id)).toMatchObject({ pr: PROMO.preco + 500, pp: PROMO.preco_promo ?? null }); expect((await um(A.id)).precoAqui).toBe(false); expect(erros).toEqual([]);
  });
  it("Olist fora do ar: avisa e mostra a última leitura", async () => {
    olistFora = true; const p = await pagina(dono); await lar(p); await p.click("[data-traz]"); await p.waitForSelector(".sheet .ljwarn"); expect(await txt(p)).toContain("última leitura"); olistFora = false;
  });
  it("custo: cadastra aqui pela ficha e volta a seguir o Olist", async () => {
    const p = await pagina(dono); await lar(p); await ficha(p, A); await p.click("[data-custo]"); expect(await txt(p)).toMatch(/Custo no Olist\s*R\$ 50,00/); await p.click('[data-cude="aqui"]'); await p.fill("#cuV", "47,50"); await foto(p, "6-custo"); await p.click("[data-cuok]"); await p.waitForSelector("#pCusto");
    expect(await txt(p, "#pCusto")).toMatch(/R\$ 47,50[\s\S]*Custo definido aqui; no Olist está R\$ 50,00/); await p.evaluate(() => document.querySelector("#pCusto")!.scrollIntoView({ block: "center" })); await foto(p, "7-ficha-custo");
    await p.click("[data-custo]"); await p.click('[data-cude="olist"]'); await p.click("[data-cuok]"); await p.waitForSelector("#pCusto"); expect(await txt(p, "#pCusto")).toContain("R$ 50,00"); expect(await p.evaluate(() => (window as any).__painel.S.pend.length)).toBe(0); expect(erros).toEqual([]);
  });
  it("custos em lote: antes e depois, muito diferente vem desmarcado, sem custo no Olist fica de fora; pela aba e pela seleção", async () => {
    await env.DB.prepare("UPDATE olist_itens SET custo=5200 WHERE codigo=?").bind(C.sku).run(); await env.DB.prepare("UPDATE olist_itens SET custo=9000 WHERE codigo=?").bind(PROMO.sku).run();
    await env.DB.prepare("UPDATE olist_itens SET custo=3900 WHERE codigo=?").bind(SAB.sku + "-" + SAB.variacoes[0].rotulo).run();
    for (const [x, v] of [[SAB, 4000], [A, 4750], [C, 4990], [PROMO, 4000], [B, 6100]] as any) await pede("PUT", `/api/admin/produtos/${x.id}/custo`, { custo: v });
    const p = await pagina(dono); await lar(p); await p.click("[data-traz]"); await p.click('[data-tzaba="c"]'); await p.waitForSelector("[data-tcok]"); const t = await txt(p); await foto(p, "11-custos");
    expect(t).toMatch(/R\$ 47,50\s*R\$ 50,00/); expect(t).toContain("2 vieram desmarcados"); expect(t).toContain(`Só 1 de ${SAB.variacoes.length} sabores tem custo no Olist`); expect(await p.isChecked(`[data-tcc="${SAB.sku}"]`)).toBe(false); expect(t).toContain("não tem custo no Olist"); expect(await p.isChecked(`[data-tcc="${PROMO.sku}"]`)).toBe(false); expect(await p.$(`[data-tcc="${B.sku}"]`)).toBeNull(); expect(t).toContain("Trazer 2 custos");
    await p.uncheck(`[data-tcc="${C.sku}"]`); expect(await p.innerText("[data-tcok]")).toBe("Trazer 1 custo"); await p.click("[data-tcok]"); await p.waitForFunction(() => !document.querySelector("#tzcL"));
    expect((await um(A.id)).custo.custo).toBe(5000); expect((await um(C.id)).custo.custo).toBe(4990); expect((await um(B.id)).custo.custo).toBe(6100); expect(await p.evaluate(() => (window as any).__painel.S.pend.length)).toBe(0);
    // pela lista: marca dois e usa Ações
    await p.evaluate((l: string[]) => { const S = (window as any).__painel.S; S.sel = Object.fromEntries(l.map((k) => [k, 1])); }, [C.sku, B.sku]); await p.evaluate(() => { location.hash = "#estoque"; }); await p.waitForTimeout(300); await p.evaluate(() => { location.hash = "#produtos"; }); await p.waitForSelector("[data-selacts]"); await p.click("[data-selacts]"); await foto(p, "12-acoes"); await p.click('[data-ba="cuol"]'); await p.waitForSelector("[data-tcok]"); await foto(p, "13-selecao"); expect(await p.$$eval("[data-tcc]", (l: any[]) => l.length)).toBe(1); await p.click("[data-tcok]"); await p.waitForFunction(() => !document.querySelector("#tzcL"));
    expect((await um(C.id)).custo.custo).toBe(5200); expect((await um(PROMO.id)).custo.custo).toBe(4000); expect((await um(SAB.id)).custo.custo).toBe(4000); expect(await p.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390); expect(erros).toEqual([]); await env.DB.prepare("UPDATE produtos SET custo_local=NULL").run();
  });
  it("chave geral em Configurar: tudo aqui some com a trava e o botão; convidado não muda", async () => {
    const p = await pagina(dono); await lar(p, "estoque"); await p.waitForSelector("[data-prcen]"); await p.evaluate(() => document.querySelector("[data-prcen]")!.scrollIntoView({ block: "center" })); await foto(p, "8-configurar"); await p.click('[data-prcen="aqui"]'); await foto(p, "9-confirmar"); await p.click("[data-prcenok]"); await p.waitForSelector('[data-prcen="aqui"][aria-pressed="true"]');
    await lar(p); expect(await p.$("[data-traz]")).toBeNull(); await ficha(p, A); expect(await txt(p, "#pPreco")).not.toMatch(/Olist/); await p.click("#pPreco [data-pgest]"); await p.waitForSelector("[data-gpa^=preco]"); expect(await p.$("[data-gpde]")).toBeNull();
    const a = await pagina(ana); await lar(a, "estoque"); await a.click('[data-prcen="olist"]'); expect(await a.$("[data-prcenok]")).toBeNull();
    expect(await p.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390); await pede("PUT", "/api/admin/precos/central", { central: "olist" }); expect(erros).toEqual([]);
  });
});
