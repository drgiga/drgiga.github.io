// Teste diferencial: o cálculo do servidor (src/preco.ts) tem que dar EXATAMENTE o mesmo
// resultado do site (o código real da loja: plataforma/loja/src/shim/local-api.ts; antes era uma cópia que ficava velha) para
// centenas de carrinhos aleatórios com os dados reais (dados.json e base de CEP do repositório).
import { describe, it, expect, beforeAll, vi } from "vitest";
import { readFileSync, existsSync } from "node:fs";
import { resolve } from "node:path";
import { calcularPedido, baseDoCupom, type Contexto } from "../src/preco";
import { validarCupons } from "../src/validar";
import { selarCupons } from "../src/selo";

const RAIZ = resolve(__dirname, "../../..");
const dados = JSON.parse(readFileSync(resolve(__dirname, "./amostra/dados.json"), "utf8"));
const lerCep = (nome: string) => { const f = resolve(RAIZ, "cep", nome + ".json"); return existsSync(f) ? JSON.parse(readFileSync(f, "utf8")) : null; };
const arqCep = (cep: string) => `${cep.slice(0, 2)}${Number(cep[2]) < 5 ? "a" : "b"}`;
let site: any;

beforeAll(async () => {
  const store: Record<string, string> = {};
  vi.stubGlobal("localStorage", { getItem: (k: string) => store[k] ?? null, setItem: (k: string, v: string) => (store[k] = v), removeItem: (k: string) => delete store[k] });
  vi.stubGlobal("window", { location: { href: "" }, open: () => null });
  vi.stubGlobal("fetch", async (url: string) => {
    const u = String(url);
    if (u.endsWith("dados.json")) return { ok: true, status: 200, json: async () => dados } as any; // mesmo objeto: os testes mudam a config dos dois lados
    const m = u.match(/cep\/(\w+)\.json/);
    if (m) { const d = lerCep(m[1]); return d ? new Response(JSON.stringify(d)) : new Response("", { status: 404 }); }
    throw new Error("rede bloqueada no teste: " + u);
  });
  site = (await import("../../loja/src/shim/local-api")).api;
});

const ctx: Contexto = {
  jaComprou: async () => false,
  usosCupom: async () => 0,
  hoje: new Intl.DateTimeFormat("en-CA", { timeZone: "America/Recife" }).format(new Date()),
  coordsCep: async (cep) => { const d = lerCep(arqCep(cep)); const r = d?.r?.[cep.slice(2)]; return r && typeof r[3] === "number" ? { lat: r[3] / 1e4, lng: r[4] / 1e4 } : null; },
};

function rng(seed: number) { return () => ((seed = (seed * 1103515245 + 12345) % 2 ** 31) / 2 ** 31); }

// Desconto do Pix configurável e cupom que não soma com o Pix (Fernando 22/12)
const brutoCom = async (cfg: { pct: number; cupons?: any[]; leve?: boolean }, args: any) => {
  const c = dados.config, antes = JSON.stringify(c);
  c.pagamento.condicoes.descontoPixPercentual = cfg.pct;
  if (cfg.cupons) c.cupons = cfg.cupons;
  if (cfg.leve === false) c.descontoQuantidade = { ...c.descontoQuantidade, ativo: false };
  try { return { site: await site.placeOrder({ ...args }), serv: await calcularPedido(dados, args, ctx) }; }
  finally { dados.config = JSON.parse(antes); }
};

describe("Pix configurável e cupom que não soma com o Pix", () => {
  const p = () => dados.produtos.find((x: any) => x.at !== false && !x.pc && !x.v?.length && (x.st == null || x.st >= 3) && !(dados.config.descontoQuantidade?.skus ?? []).includes(x.sku));
  const ped = (paymentMethod: string, couponCode = "") => ({ items: [{ productId: p().id, flavor: null, qty: 1 }], couponCode, paymentMethod, installments: 1, delivery: "retirada", phone: "81999999999" });
  const preco = () => p().pp ?? p().pr;
  const cup = (o: any) => [{ codigo: "TESTE", tipo: "percent", valor: 10, ativo: true, ...o }];
  const iguais = (r: any) => { for (const k of ["subtotalCents", "discountCents", "couponCode", "pixDiscountCents", "pixDiscountPercent", "totalCents"]) expect(r.serv[k], k).toEqual(r.site[k]); return r.serv; };

  it("0% desliga o desconto no Pix e no dinheiro, sem mexer no cupom", async () => {
    for (const m of ["pix", "dinheiro", "cartao"]) {
      const r = iguais(await brutoCom({ pct: 0, cupons: cup({}) }, ped(m, "TESTE")));
      expect([r.pixDiscountCents, r.totalCents]).toEqual([0, preco() - Math.round(preco() * 0.1)]);
    }
  });
  it("sem o campo (ou true), o cupom soma como sempre", async () => {
    const dep = preco() - Math.round(preco() * 0.1);
    for (const o of [{}, { somaComPix: true }]) {
      const r = iguais(await brutoCom({ pct: 5, cupons: cup(o) }, ped("pix", "TESTE")));
      expect(r.totalCents).toBe(dep - Math.round(dep * 0.05));
    }
  });
  it("não soma: vale o cupom quando ele é maior ou igual; o Pix quando ele é maior; o cartão não muda", async () => {
    const V = preco();
    for (const m of ["pix", "dinheiro"]) {
      let r = iguais(await brutoCom({ pct: 5, cupons: cup({ somaComPix: false }) }, ped(m, "TESTE")));
      expect([r.couponCode, r.pixDiscountCents, r.totalCents]).toEqual(["TESTE", 0, V - Math.round(V * 0.1)]);
      r = iguais(await brutoCom({ pct: 5, cupons: cup({ somaComPix: false, valor: 5 }) }, ped(m, "TESTE")));
      expect([r.couponCode, r.pixDiscountCents]).toEqual(["TESTE", 0]);
      r = iguais(await brutoCom({ pct: 5, cupons: cup({ somaComPix: false, valor: 2 }) }, ped(m, "TESTE")));
      expect([r.couponCode, r.discountCents, r.totalCents]).toEqual(["", 0, V - Math.round(V * 0.05)]);
    }
    const r = iguais(await brutoCom({ pct: 5, cupons: cup({ somaComPix: false, valor: 2 }) }, ped("cartao", "TESTE")));
    expect([r.couponCode, r.totalCents]).toEqual(["TESTE", V - Math.round(V * 0.02)]);
  });
  it("400 carrinhos aleatórios: loja = servidor, nunca soma quando não pode e nunca fica mais caro que sem cupom", async () => {
    const r = rng(7), pick = <T,>(a: T[]) => a[Math.floor(r() * a.length)];
    const ok = dados.produtos.filter((x: any) => x.at !== false && !x.pc && (x.v?.length ? x.v.some((v: any) => v.st == null || v.st > 2) : x.st == null || x.st > 2));
    const leve = ok.filter((x: any) => (dados.config.descontoQuantidade?.skus ?? []).includes(x.sku));
    let n = 0, semPix = 0, semCupom = 0;
    for (let i = 0; i < 400; i++) {
      const itens = [...new Set([pick(r() < 0.5 && leve.length ? leve : ok), pick(ok)])].map((x: any) => ({ productId: x.id, flavor: x.v?.length ? x.v.find((v: any) => v.st == null || v.st > 2).l : null, qty: 1 + Math.floor(r() * 3) }));
      const cupons = [{ codigo: "TESTE", ativo: true, somaComPix: false, ...(r() < 0.5 ? { tipo: "percent", valor: 1 + Math.floor(r() * 15) } : { tipo: "fixed", valor: 500 + Math.floor(r() * 4000) }) }];
      const pct = pick([0, 3, 5, 10]), args: any = { items: itens, couponCode: "TESTE", paymentMethod: pick(["pix", "dinheiro", "cartao"]), installments: 1, delivery: "retirada", phone: "81999999999" };
      const c = iguais(await brutoCom({ pct, cupons }, args)), s = iguais(await brutoCom({ pct, cupons }, { ...args, couponCode: "" }));
      if (pct > 0) expect(c.discountCents > 0 && c.pixDiscountCents > 0).toBe(false);
      expect(c.totalCents).toBeLessThanOrEqual(s.totalCents);
      expect(c.totalCents).toBe(c.subtotalCents - c.discountCents - c.pixDiscountCents); // o que vai para o caixa fecha
      n++; if (args.paymentMethod !== "cartao" && pct) c.couponCode ? semPix++ : semCupom++;
    }
    expect(n).toBe(400); expect(semPix).toBeGreaterThan(20); expect(semCupom).toBeGreaterThan(20);
  });
});

// Cupom só em alguns produtos (nutricionistas, Fernando 22/12): loja e servidor têm que dar o mesmo valor
describe("cupom com lista de produtos", () => {
  const livre = (x: any) => x.at !== false && !x.pc && (x.v?.length ? x.v.some((v: any) => v.st == null || v.st > 3) : x.st == null || x.st > 3);
  const ok = () => dados.produtos.filter(livre), item = (x: any, qty = 1) => ({ productId: x.id, flavor: x.v?.length ? x.v.find((v: any) => v.st == null || v.st > 3).l : null, qty });
  const val = (x: any) => { const v = x.v?.length ? x.v.find((v: any) => v.st == null || v.st > 3) : null; return v?.pp ?? v?.pr ?? x.pp ?? x.pr; };
  const noLeve = (x: any) => [x.sku, ...(x.v ?? []).map((v: any) => v.sku)].some((s) => (dados.config.descontoQuantidade?.skus ?? []).includes(s));
  const cup = (skus: string[], o: any = {}) => [{ codigo: "NUTRI", tipo: "percent", valor: 10, ativo: true, skus, ...o }];
  const ped = (items: any[], paymentMethod = "cartao", couponCode = "NUTRI") => ({ items, couponCode, paymentMethod, installments: 1, delivery: "retirada", phone: "81999999999" });
  const CAMPOS = ["subtotalCents", "discountCents", "couponCode", "pixDiscountCents", "totalCents"];
  const iguais = (r: any, d?: any) => { for (const k of CAMPOS) expect(r.serv[k], k + JSON.stringify(d ?? "")).toEqual(r.site[k]); return r.serv; };

  it("desconta só os produtos da lista e soma com o Pix; sem nenhum deles, o cupom não entra", async () => {
    const [a, b] = ok().filter((x: any) => !noLeve(x)), A = val(a), B = val(b), d = Math.round(A * 0.1);
    let r = iguais(await brutoCom({ pct: 5, cupons: cup([a.sku]) }, ped([item(a), item(b)])));
    expect([r.couponCode, r.discountCents, r.totalCents]).toEqual(["NUTRI", d, A + B - d]);
    r = iguais(await brutoCom({ pct: 5, cupons: cup([a.sku]) }, ped([item(a), item(b)], "pix")));
    expect(r.totalCents).toBe(A + B - d - Math.round((A + B - d) * 0.05));
    r = iguais(await brutoCom({ pct: 5, cupons: cup([a.sku], { min: 100 }) }, ped([item(b)])));
    expect([r.couponCode, r.discountCents, r.totalCents]).toEqual(["", 0, B]);
  });
  it("desconto próprio por produto: cada um com o seu, em branco usa o geral, e o painel limpa o que não vale", async () => {
    const [a, b, f] = ok().filter((x: any) => !noLeve(x)), A = val(a), B = val(b) * 2, F = val(f), cupons = cup([a.sku, b.sku], { valor: 20, pcts: { [b.sku]: 7.5 } }), d = Math.round(A * 0.2) + Math.round(B * 0.075);
    const its = [item(a), item(b, 2), item(f)], r = iguais(await brutoCom({ pct: 5, cupons }, ped(its, "pix")));
    expect([r.discountCents, r.totalCents]).toEqual([d, A + B + F - d - Math.round((A + B + F - d) * 0.05)]);
    const antes = JSON.stringify(dados.config); dados.config.cupons = cupons;
    try {
      const v = await site.validateCoupon({ code: "NUTRI", subtotalCents: 0, items: [{ productId: a.id, cents: A }, { productId: b.id, cents: B }, { productId: f.id, cents: F }] });
      expect([v.discountCents, v.pcts]).toEqual([d, { [b.sku]: 7.5 }]);
    } finally { dados.config = JSON.parse(antes); }
    const c = { codigo: "NUTRI", tipo: "percent", valor: 20, skus: ["A", "B"] };
    expect(validarCupons([{ ...c, pcts: { A: 10, B: 20, FORA: 5 } }])[0].pcts).toEqual({ A: 10 });
    expect(validarCupons([{ ...c, pcts: { B: 20 } }])[0]).not.toHaveProperty("pcts");
    for (const v of [0, -1, 91, "10"]) expect(() => validarCupons([{ ...c, pcts: { A: v } }])).toThrow(/desconto de cada produto/);
    expect(() => validarCupons([{ ...c, skus: undefined, pcts: { A: 10 } }])).toThrow(/lista de produtos/);
  });
  it("produto fora da lista continua com o leve mais dele", async () => {
    const a = ok().find((x: any) => !noLeve(x)), l = ok().find(noLeve);
    const sem = iguais(await brutoCom({ pct: 5, cupons: [] }, ped([item(l, 3)], "cartao", "")));
    expect(sem.totalCents).toBeLessThan(val(l) * 3);
    const r = iguais(await brutoCom({ pct: 5, cupons: cup([a.sku]) }, ped([item(a), item(l, 3)])));
    expect(r.totalCents).toBe(sem.totalCents + val(a) - Math.round(val(a) * 0.1));
    expect(r.linhas.reduce((n: number, x: any) => n + x.unit * x.qty, 0)).toBe(r.subtotalCents);
  });
  it("600 carrinhos aleatórios: loja = servidor, as linhas fecham com o subtotal e nunca fica mais caro que sem cupom", async () => {
    const r = rng(91), pick = <T,>(a: T[]) => a[Math.floor(r() * a.length)], todos = ok(), leve = todos.filter(noLeve);
    let com = 0, sem = 0;
    for (let i = 0; i < 600; i++) {
      const ps = [...new Set([pick(r() < 0.6 ? leve : todos), pick(todos), pick(r() < 0.3 ? leve : todos)])].slice(0, 1 + Math.floor(r() * 3)) as any[];
      const skus = [...ps.filter(() => r() < 0.5).map((x) => (x.v?.length && r() < 0.5 ? pick(x.v as any[]).sku : x.sku)).filter(Boolean), "OUTRO"];
      const cupons = cup(skus, { ...(r() < 0.7 ? { valor: 1 + Math.floor(r() * 25) } : { tipo: "fixed", valor: 500 + Math.floor(r() * 9000) }), ...(r() < 0.3 ? { somaComPix: false } : {}) });
      // desconto próprio em parte dos produtos (pelo SKU do produto ou de um sabor)
      if (cupons[0].tipo === "percent" && r() < 0.6) (cupons[0] as any).pcts = Object.fromEntries(skus.filter(() => r() < 0.6).map((k) => [k, 1 + Math.floor(r() * 60) / 2]));
      const args = ped(ps.map((x) => item(x, 1 + Math.floor(r() * 3))), pick(["pix", "dinheiro", "cartao"])), pct = pick([0, 5, 10]);
      const c = iguais(await brutoCom({ pct, cupons }, args), { args, cupons }), s = iguais(await brutoCom({ pct, cupons }, { ...args, couponCode: "" }));
      expect(c.totalCents).toBeLessThanOrEqual(s.totalCents + 1); // 1 centavo: arredondamento do Pix
      expect(c.linhas.reduce((n: number, x: any) => n + x.unit * x.qty, 0)).toBe(c.subtotalCents);
      c.couponCode ? com++ : sem++;
    }
    expect(com).toBeGreaterThan(150); expect(sem).toBeGreaterThan(50);
  });
  it("cupom cifrado no dados.json: a loja só aceita com o código certo e dá o mesmo valor do servidor", async () => {
    const a = ok().find((x: any) => !noLeve(x)), c = cup([a.sku], { pagina: { nome: "Fulano", titulo: "", marca: "M" } }), antes = JSON.stringify(dados.config);
    const serv = (await brutoCom({ pct: 5, cupons: c }, ped([item(a)], "pix"))).serv;
    dados.config.cupons = await selarCupons(c);
    expect(JSON.stringify(dados.config.cupons)).not.toMatch(/NUTRI|Fulano/);
    try {
      await expect(site.placeOrder(ped([item(a)], "pix", "NUTRO"))).rejects.toThrow(/não existe/);
      expect((await site.validateCoupon({ code: "nutri", subtotalCents: 0, items: [{ productId: a.id, cents: val(a) }] })).discountCents).toBe(serv.discountCents);
      dados.config.cupons = await selarCupons(c);
      expect((await site.placeOrder(ped([item(a)], "pix"))).totalCents).toBe(serv.totalCents);
    } finally { dados.config = JSON.parse(antes); }
  });
  it("base do crédito do parceiro: só os produtos do cupom, já sem cupom e sem a parte deles no Pix", () => {
    const c = { codigo: "N", skus: ["A"] }, l = [{ skus: ["A"], total: 10000 }, { skus: ["B", null], total: 5000 }];
    expect(baseDoCupom(c, l, { desconto: 1000, pix: 700, aplicado: true })).toBe(9000 - 450);
    expect(baseDoCupom(c, l, { desconto: 0, pix: 0, aplicado: false })).toBe(10000);
    expect(baseDoCupom(c, [l[1]], { desconto: 0, pix: 250, aplicado: false })).toBe(0);
    expect(baseDoCupom({ codigo: "N" }, l, { desconto: 1000, pix: 700, aplicado: true })).toBeNull(); // sem lista = pedido inteiro, contado pelos valores do pedido
  });
  it("o painel recusa lista vazia e página sem lista, e guarda a lista e a página", () => {
    const b = { codigo: "NUTRI", tipo: "percent", valor: 10 }, pagina = { nome: "Fulano", titulo: "Indicação de", marca: "Marca" };
    expect(() => validarCupons([{ ...b, skus: [] }])).toThrow(/pelo menos um produto/);
    expect(() => validarCupons([{ ...b, pagina }])).toThrow(/lista de produtos/);
    expect(() => validarCupons([{ ...b, skus: ["A"], pagina: { nome: "" } }])).toThrow(/nome e marca/);
    for (const x of [{ somaComPix: false }, { min: 1000 }]) expect(() => validarCupons([{ ...b, skus: ["A"], pagina, ...x }])).toThrow(/somar com o Pix/);
    expect(validarCupons([{ ...b, skus: ["A"], pagina }])[0]).toMatchObject({ skus: ["A"], pagina });
  });
});

describe("preço do servidor = preço do site", () => {
  it("600 carrinhos aleatórios", async () => {
    const r = rng(42);
    const pick = <T,>(a: T[]) => a[Math.floor(r() * a.length)];
    const vendaveis = dados.produtos.filter((p: any) => p.at !== false && !p.pc && (p.v?.length ? p.v.some((v: any) => v.st == null || v.st > 0) : p.st == null || p.st > 0));
    const ceps: string[] = [];
    for (const f of ["50a", "51a", "54a", "54b", "53a"]) { const d = lerCep(f); if (d) ceps.push(...Object.keys(d.r).slice(0, 400).filter((_, i) => i % 40 === 0).map((k) => f.slice(0, 2) + k)); }
    const cupons = ["", "", "", "PRIMEIRA10", "PSYCHO7K4Q"];
    let comparados = 0, erros = 0;
    for (let n = 0; n < 600; n++) {
      const items: any[] = [];
      const k = 1 + Math.floor(r() * 4);
      for (let i = 0; i < k; i++) {
        const p = pick(vendaveis) as any;
        const vs = (p.v ?? []).filter((v: any) => v.st == null || v.st > 0);
        const v = vs.length ? pick(vs) as any : null;
        const st = v ? v.st : p.st;
        items.push({ productId: p.id, flavor: v ? v.l : null, qty: 1 + Math.floor(r() * Math.min(3, st ?? 3)) });
      }
      const args: any = { items, couponCode: pick(cupons), paymentMethod: pick(["pix", "cartao", "dinheiro"]), installments: 1 + Math.floor(r() * 3), delivery: r() < 0.7 ? "entrega" : "retirada", cep: pick(ceps), neighborhood: "", phone: "81999999999" };
      let a: any, b: any;
      try { a = await site.placeOrder({ ...args }); } catch (e: any) { a = { erro: e.message }; }
      try { b = await calcularPedido(dados, args, ctx); } catch (e: any) { b = { erro: e.message }; }
      const campos = ["subtotalCents", "discountCents", "couponCode", "pixDiscountCents", "installments", "shippingFeeCents", "shippingStatus", "totalCents"];
      if (a.erro || b.erro) { expect(!!b.erro, JSON.stringify({ args, a, b })).toBe(!!a.erro); erros++; continue; }
      for (const c of campos) expect(b[c], `${c} ${JSON.stringify(args)}`).toEqual(a[c]);
      comparados++;
    }
    expect(comparados).toBeGreaterThan(400);
    console.log(`comparados ${comparados}, erros iguais ${erros}`);
  });
});
