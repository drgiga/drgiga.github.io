// Teste diferencial: o cálculo do servidor (src/preco.ts) tem que dar EXATAMENTE o mesmo
// resultado do site (o código real da loja: plataforma/loja/src/shim/local-api.ts; antes era uma cópia que ficava velha) para
// centenas de carrinhos aleatórios com os dados reais (dados.json e base de CEP do repositório).
import { describe, it, expect, beforeAll, vi } from "vitest";
import { readFileSync, existsSync } from "node:fs";
import { resolve } from "node:path";
import { calcularPedido, type Contexto } from "../src/preco";

const RAIZ = resolve(__dirname, "../../..");
const dados = JSON.parse(readFileSync(resolve(RAIZ, "dados.json"), "utf8"));
const lerCep = (nome: string) => { const f = resolve(RAIZ, "cep", nome + ".json"); return existsSync(f) ? JSON.parse(readFileSync(f, "utf8")) : null; };
const arqCep = (cep: string) => `${cep.slice(0, 2)}${Number(cep[2]) < 5 ? "a" : "b"}`;
let site: any;

beforeAll(async () => {
  const store: Record<string, string> = {};
  vi.stubGlobal("localStorage", { getItem: (k: string) => store[k] ?? null, setItem: (k: string, v: string) => (store[k] = v), removeItem: (k: string) => delete store[k] });
  vi.stubGlobal("window", { location: { href: "" }, open: () => null });
  vi.stubGlobal("fetch", async (url: string) => {
    const u = String(url);
    if (u.endsWith("dados.json")) return new Response(JSON.stringify(dados));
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
