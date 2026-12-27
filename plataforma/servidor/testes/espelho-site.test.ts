// Painel copia o estoque do site (que o outro projeto grava a partir do Olist) a cada 10 min, só quando o arquivo muda.
import { describe, it, expect, beforeAll, afterAll, vi } from "vitest";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { ambiente } from "./ambiente";
import worker from "../src/index";
import { Est } from "../src/estado-sync";
import { copiarDoSite, espelhoAtivo } from "../src/espelho-site";

const original = readFileSync(resolve(__dirname, "./amostra/dados.json"), "utf8");
let env: any, fim: any, servido = original, leituras = 0;
beforeAll(async () => {
  ({ env, fim } = await ambiente());
  vi.stubGlobal("fetch", async (url: any) => {
    if (String(url).startsWith("https://raw.githubusercontent.com/x/y/main/dados.json")) { leituras++; return new Response(servido); }
    throw new Error("rede inesperada: " + url);
  });
});
afterAll(async () => { vi.unstubAllGlobals(); await fim?.(); });
const estoqueNoBanco = async (id: number, rot: string) => (await env.DB.prepare("SELECT estoque FROM variacoes WHERE produto_id=? AND rotulo=?").bind(id, rot).first())?.estoque;

describe("cópia do site para o painel", () => {
  it("copia na 1ª vez, ignora quando nada mudou, copia de novo quando o estoque do site muda", async () => {
    expect(await copiarDoSite(env)).toMatchObject({ copiou: true });
    expect(await copiarDoSite(env)).toMatchObject({ copiou: false, motivo: "sem mudança" });
    const d = JSON.parse(original);
    const p = d.produtos.find((x: any) => x.v?.length);
    p.v[0].st = (p.v[0].st ?? 0) + 7;
    servido = JSON.stringify(d);
    expect(await copiarDoSite(env)).toMatchObject({ copiou: true });
    expect(await estoqueNoBanco(Number(p.id), p.v[0].l)).toBe(p.v[0].st);
  });
  it("roda sozinho pelo agendamento de 10 minutos", async () => {
    const antes = leituras;
    const esperas: Promise<any>[] = [];
    await worker.scheduled!({ cron: "* * * * *", scheduledTime: Date.UTC(2026, 0, 1, 0, 5) } as any, env, { waitUntil: (x: Promise<any>) => esperas.push(x) } as any);
    await Promise.all(esperas);
    expect(leituras).toBe(antes + 1);
  });
  it("não copia arquivo quebrado nem vazio (mantém o que tinha)", async () => {
    servido = JSON.stringify({ produtos: [] });
    await expect(copiarDoSite(env)).rejects.toThrow(/sem produtos/);
    expect((await env.DB.prepare("SELECT COUNT(*) AS n FROM produtos").first()).n).toBeGreaterThan(100);
    servido = original;
  });
  it("para sozinho quando o painel assume o estoque ou o Olist é ligado ao painel", async () => {
    expect(await espelhoAtivo(env)).toBe(true);
    await env.KV.put("olist:tokens", "x");
    expect(await espelhoAtivo(env)).toBe(false);
    await env.KV.delete("olist:tokens");
    await env.KV.put("dono:estoque", "plataforma");
    expect(await copiarDoSite(env)).toMatchObject({ copiou: false, motivo: "desligado" });
    await env.KV.delete("dono:estoque");
    await Est.put(env, "olist2:auto", "1"); expect(await espelhoAtivo(env)).toBe(false); // já segue o Olist
    await Est.put(env, "olist2:auto", "0"); expect(await espelhoAtivo(env)).toBe(true);
  });
});

describe("estoque ao vivo para a loja", () => {
  it("só responde estoque quando o painel é o dono; desconta o reservado", async () => {
    const pedir = async () => (await worker.fetch(new Request("https://srv/api/estoque", { headers: { Origin: "https://drgiga.github.io" } }), env)).json() as any;
    expect(await pedir()).toEqual({ ativo: false, clube: { ativo: false }, avise: { ativo: true, email: false, lista: true }, juntos: {} });
    await env.KV.put("dono:estoque", "plataforma");
    const v = await env.DB.prepare("SELECT produto_id, rotulo, estoque FROM variacoes WHERE estoque>=3 LIMIT 1").first();
    await env.DB.prepare("UPDATE variacoes SET reservado=2 WHERE produto_id=? AND rotulo=?").bind(v.produto_id, v.rotulo).run();
    const r = await pedir();
    expect(r.ativo).toBe(true);
    expect(r.p[v.produto_id].v[v.rotulo]).toBe(v.estoque - 2);
    await env.KV.delete("dono:estoque");
  });
});
