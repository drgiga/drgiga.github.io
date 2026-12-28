// Preço de custo no cadastro do produto e a permissão por pessoa (28/12, Fernando). Números e pessoas inventados. Rode antes: ./montar-painel.sh
import { describe, it, expect, beforeAll, afterAll } from "vitest";
import { createRequire } from "node:module";
import { readFileSync, existsSync } from "node:fs";
import { resolve } from "node:path";
import { ambiente } from "./ambiente";
import worker from "../src/index";
import { importar, exportar } from "../src/catalogo";

const { chromium } = createRequire(import.meta.url)("playwright");
const PUB = resolve(__dirname, "../publico"), RAIZ = resolve(__dirname, "../../.."), pronto = existsSync(resolve(PUB, "painel/index.html")), BASE = "https://painel.teste", SENHA = "Senha-da-ana-2026";
const site: any = JSON.parse(readFileSync(resolve(__dirname, "./amostra/dados.json"), "utf8"));
let env: any, fim: any, nav: any, dono = "", ana = "", idAna = 0; const erros: string[] = [];
const pede = async (m: string, c: string, b?: any, ck = dono) => { const r = await worker.fetch(new Request(BASE + c, { method: m, headers: { Cookie: ck, Origin: BASE }, ...(b ? { body: JSON.stringify(b) } : {}) }), env); return { s: r.status, j: (await r.json()) as any, ck: (r.headers.get("set-cookie") ?? "").split(";")[0] }; };
const produtos = async (ck = dono) => (await pede("GET", "/api/admin/produtos?completo=1", undefined, ck)).j.itens as any[];
let S1: any, V1: any, V2: any, SEM: any; // sem sabor; com sabores e um custo só; com sabores de custo diferente; sem custo
const poe = (id: number, codigo: string | null, o: any = {}) => env.DB.prepare("INSERT INTO olist_itens (olist_id, codigo, nome, tipo, pai_id, grade, custo, custo_medio, lido_em) VALUES (?,?,'x',?,?,?,?,?,'x')").bind(id, codigo, o.tipo ?? "N", o.pai ?? null, o.grade ?? null, o.custo ?? null, o.medio ?? null).run();
const custo = async (ver: boolean) => pede("POST", "/api/admin/equipe/custo", { id: idAna, ver });

beforeAll(async () => {
  ({ env, fim } = await ambiente({ SETUP_TOKEN: "codigo-de-instalacao-teste" }));
  await importar(env, site, "teste"); await env.KV.put("dono:estoque", "plataforma");
  await pede("POST", "/api/admin/instalar", { setup: "codigo-de-instalacao-teste", nome: "Dono", email: "dono@exemplo.com", senha: "Senha-forte-123" });
  dono = (await pede("POST", "/api/admin/entrar", { email: "dono@exemplo.com", senha: "Senha-forte-123" })).ck;
  const L = await produtos(), sv = L.filter((p) => p.ativo && !p.variacoes.length), cv = L.filter((p) => p.ativo && p.variacoes.length > 1);
  const caro = (l: any[]) => l.filter((p) => (p.preco_promo ?? p.preco) > 12000); // preço maior que os custos inventados
  S1 = caro(sv)[0]; SEM = sv.find((p) => p !== S1); [V1, V2] = caro(cv);
  await poe(1, S1.sku, { custo: 100 }); await poe(2, S1.sku.toLowerCase() + " ", { custo: 5000, medio: 4800 }); // recriado no Olist com o mesmo código: vale o último
  await poe(10, V1.sku, { tipo: "P", custo: 6000 }); await poe(11, null, { pai: 10, grade: V1.variacoes[0].rotulo.toUpperCase() }); // filho sem custo: vale o do pai
  await poe(20, V2.sku, { tipo: "P" }); for (const [i, v] of V2.variacoes.entries()) await poe(21 + i, null, { pai: 20, grade: v.rotulo, custo: i ? 7000 : null, medio: i ? null : 6500 });
  const c = (await pede("POST", "/api/admin/equipe", { nome: "Ana Lima", email: "ana@exemplo.com" })).j.link.split("#")[1];
  await pede("POST", "/api/convite", { convite: c, senha: SENHA }, ""); ana = (await pede("POST", "/api/admin/entrar", { email: "ana@exemplo.com", senha: SENHA }, "")).ck;
  idAna = (await pede("GET", "/api/admin/equipe")).j.pessoas[1].id;
}, 90_000);
afterAll(async () => { await nav?.close(); await fim?.(); });

describe("servidor", () => {
  it("dono recebe o custo de cada produto e sabor, pelo código do Olist", async () => {
    const L = await produtos(), de = (x: any) => L.find((p) => p.id === x.id);
    expect(de(S1).custo).toEqual({ custo: 5000, medio: 4800 }); expect(de(SEM).custo).toBeNull();
    expect(de(V1).variacoes.every((v: any) => v.custo.custo === 6000)).toBe(true); expect(de(V2).variacoes.map((v: any) => v.custo.custo).slice(0, 2)).toEqual([6500, 7000]);
  });
  it("custo zero não é custo: sem cadastro, ou vale o médio", async () => {
    const de = async (id: number) => (await produtos()).find((p) => p.id === id).custo, grava = (c: number, m: number | null) => env.DB.prepare("UPDATE olist_itens SET custo=?, custo_medio=? WHERE olist_id=2").bind(c, m).run();
    await env.DB.prepare("UPDATE produtos SET olist_custo=0 WHERE id IN (?,?)").bind(S1.id, SEM.id).run(); expect(await de(SEM.id)).toBeNull();
    await grava(0, 4800); expect(await de(S1.id)).toEqual({ custo: 4800, medio: 4800 }); await grava(0, 0); expect(await de(S1.id)).toBeNull(); await grava(5000, 0); expect(await de(S1.id)).toEqual({ custo: 5000, medio: null });
    await env.DB.prepare("UPDATE produtos SET olist_custo=3000 WHERE id=?").bind(SEM.id).run(); expect(await de(SEM.id)).toEqual({ custo: 3000, medio: null });
    await grava(5000, 4800); await env.DB.prepare("UPDATE produtos SET olist_custo=NULL WHERE id IN (?,?)").bind(S1.id, SEM.id).run();
  });
  it("convidado nasce sem ver: o número nem sai do servidor; o dono libera e tira", async () => {
    expect(JSON.stringify(await produtos(ana))).not.toMatch(/custo/i); expect((await pede("GET", "/api/admin/eu", undefined, ana)).j.verCusto).toBe(false);
    expect((await custo(true)).j.pessoas[1].verCusto).toBe(true); expect((await produtos(ana)).find((p) => p.id === S1.id).custo.custo).toBe(5000); expect((await pede("GET", "/api/admin/eu", undefined, ana)).j.verCusto).toBe(true);
    await custo(false); expect(JSON.stringify(await produtos(ana))).not.toMatch(/custo/i);
  });
  it("só o dono muda a permissão, e a do dono não muda", async () => {
    expect((await pede("POST", "/api/admin/equipe/custo", { id: idAna, ver: true }, ana)).s).toBe(403); expect((await pede("POST", "/api/admin/equipe/custo", { id: idAna, ver: true }, "")).s).toBe(401);
    expect((await pede("POST", "/api/admin/equipe/custo", { id: 1, ver: false })).s).toBe(409); expect((await pede("GET", "/api/admin/eu")).j.verCusto).toBe(true);
  });
  it("quem saiu e voltou não herda a permissão; marcar no convite já libera", async () => {
    const convida = (verCusto?: boolean) => pede("POST", "/api/admin/equipe", { nome: "Bia", email: "bia@exemplo.com", verCusto }), bia = async () => (await pede("GET", "/api/admin/equipe")).j.pessoas.find((x: any) => x.nome === "Bia");
    await convida(true); const id = (await bia()).id; expect((await bia()).verCusto).toBe(true); await pede("POST", "/api/admin/equipe/tirar", { id }); await convida(); expect(await bia()).toMatchObject({ id, verCusto: false }); await pede("POST", "/api/admin/equipe/tirar", { id });
  });
  it("notas de entrada: sem o custo para quem não vê, e o que essa pessoa grava não apaga o custo guardado", async () => {
    const nota = { num: "1", tot: 9900, un: 2, itens: [{ sku: "A", vi: 0, nome: "A", un: 2, cu: 4950, c0: 4000, c1: 4950 }] };
    await pede("PATCH", "/api/admin/estado/nfNotas", { itens: { n1: nota } }); expect((await pede("GET", "/api/admin/estado")).j.nfNotas.n1).toEqual(nota);
    const vista = (await pede("GET", "/api/admin/estado", undefined, ana)).j.nfNotas.n1; expect(vista).toEqual({ num: "1", un: 2, semCusto: true, itens: [{ sku: "A", vi: 0, nome: "A", un: 2 }] });
    for (const [m, k] of [["PATCH", "itens"], ["PUT", "valor"]]) { expect((await pede(m, "/api/admin/estado/nfNotas", { [k]: { n1: { ...vista, desf: true } } }, ana)).s).toBe(200); expect((await pede("GET", "/api/admin/estado")).j.nfNotas.n1).toEqual({ ...nota, desf: true }); }
  });
  it("o custo não vai para a loja", async () => { expect(JSON.stringify(await exportar(env))).not.toMatch(/custo/i); });
  it("sem a migração 0080, o painel abre e o convidado só não vê o custo", async () => {
    await env.DB.prepare("ALTER TABLE admins DROP COLUMN ver_custo").run();
    try { expect((await pede("GET", "/api/admin/eu", undefined, ana)).j.verCusto).toBe(false); expect((await pede("GET", "/api/admin/eu")).j.verCusto).toBe(true); expect((await pede("GET", "/api/admin/equipe")).j.pessoas).toHaveLength(2); expect((await pede("POST", "/api/admin/equipe", { nome: "Caio", email: "caio@exemplo.com" })).s).toBe(200); }
    finally { await env.DB.prepare("ALTER TABLE admins ADD COLUMN ver_custo INTEGER NOT NULL DEFAULT 0").run(); await env.DB.prepare("DELETE FROM admins WHERE nome='Caio'").run(); }
  });
});

describe.skipIf(!pronto)("no painel", () => {
  async function pagina(ck: string, w = 390) {
    nav ||= await chromium.launch(); const ctx = await nav.newContext({ viewport: { width: w, height: 844 }, deviceScaleFactor: process.env.FOTO_DIR ? 2 : 1 }), p = await ctx.newPage(); p.setDefaultTimeout(15_000); p.on("pageerror", (x: any) => erros.push(String(x)));
    await ctx.route("**/*", async (rt: any) => {
      const q = rt.request(), u = new URL(q.url());
      if (u.origin !== BASE) { const f = resolve(RAIZ, "." + u.pathname); return existsSync(f) && u.pathname.length > 1 ? rt.fulfill({ status: 200, body: readFileSync(f), contentType: "image/webp", headers: { "Access-Control-Allow-Origin": "*" } }) : rt.fulfill({ status: 404, body: "" }); }
      if (u.pathname.startsWith("/painel/")) { const f = resolve(PUB, "." + (u.pathname.endsWith("/") ? u.pathname + "index.html" : u.pathname)); return existsSync(f) ? rt.fulfill({ status: 200, body: readFileSync(f), contentType: f.endsWith(".js") ? "application/javascript" : f.endsWith(".webp") ? "image/webp" : "text/html" }) : rt.fulfill({ status: 404, body: "" }); }
      const r = await worker.fetch(new Request(q.url(), { method: q.method(), headers: { ...q.headers(), Cookie: ck }, body: q.postData() ?? undefined }), env); await rt.fulfill({ status: r.status, headers: Object.fromEntries(r.headers), body: Buffer.from(await r.arrayBuffer()) });
    });
    return p;
  }
  const abre = async (p: any, x: any) => { await p.goto(BASE + "/painel/?" + Math.random() + "#produtos"); await p.waitForSelector(`[data-prod="${x.sku}"]`); await p.evaluate((s: string) => (document.querySelector(`[data-prod="${s}"] .t b`) as any).click(), x.sku); await p.waitForSelector('.sheet:has-text("Editar produto")'); };
  const foto = async (p: any, n: string) => { if (process.env.FOTO_DIR) { await p.waitForTimeout(500); await p.screenshot({ path: `${process.env.FOTO_DIR}/${n}.png` }); } };
  it("cadastro do produto mostra custo e sobra; sabores com custo diferente aparecem um a um", async () => {
    const p = await pagina(dono); await abre(p, S1); const t = (await p.textContent("#pCusto")).replace(/\u00a0/g, " "); const pix = await p.evaluate((s: string) => { const P = (window as any).__painel.S, x = P.produtos.find((y: any) => y.sku === s); return Math.round((x.pp || x.pr) * (1 - P.pix / 100)); }, S1.sku);
    const r$ = (c: number) => "R$ " + (c / 100).toFixed(2).replace(".", ",").replace(/\B(?=(\d{3})+(?!\d))/g, ".");
    expect(t).toContain("Preço de custo" + r$(5000)); expect(t).toContain("Custo médio" + r$(4800)); expect(t).toContain(`Sobra no Pix${r$(pix - 5000)} (${Math.round((pix - 5000) / pix * 100)}%)`);
    await p.evaluate(() => document.querySelector("#pCusto")!.scrollIntoView({ block: "center" })); await foto(p, "custo-produto");
    await abre(p, V2); const v = await p.textContent("#pCusto"); expect(v).toContain(V2.variacoes[0].rotulo + "R$ 65,00"); expect(v).toContain("Maior custoR$ 70,00"); await p.evaluate(() => document.querySelector("#pCusto")!.scrollIntoView({ block: "center" })); await foto(p, "custo-sabores");
    await abre(p, V1); expect(await p.textContent("#pCusto")).toContain("Preço de custoR$ 60,00"); await abre(p, SEM); expect(await p.textContent(".sheet")).toContain("Sem custo cadastrado no Olist");
    expect(await p.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390); expect(erros).toEqual([]);
  });
  it("o dono libera pela Equipe e a pessoa passa a ver; antes disso não há sinal do custo", async () => {
    await custo(false); const a = await pagina(ana); await abre(a, S1); expect(await a.$("#pCusto")).toBeNull(); expect(await a.textContent(".sheet")).not.toMatch(/custo/i);
    const d = await pagina(dono); await d.goto(BASE + "/painel/#acesso"); await d.click(`[data-eqver="${idAna}"]`); expect(await d.isChecked("[data-eqcusto]")).toBe(false); await foto(d, "permissao"); await d.click(".sw:has([data-eqcusto])"); await d.waitForSelector("text=Custo liberado");
    await abre(a, S1); expect(await a.textContent("#pCusto")).toContain("R$ 50,00"); await d.reload(); await d.click(`[data-eqver="${idAna}"]`); expect(await d.isChecked("[data-eqcusto]")).toBe(true);
    await d.keyboard.press("Escape"); await d.reload(); await d.click("[data-eqnova]"); expect(await d.isChecked("#eqC")).toBe(false); await foto(d, "convite"); expect(erros).toEqual([]);
  });
});
