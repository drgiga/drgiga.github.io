// Cópia de segurança: sai inteira, sem senha nem segredo, só com a chave; e volta igual num banco novo.
import { describe, it, expect, beforeAll, afterAll } from "vitest";
import { readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { gunzipSync, gzipSync } from "node:zlib";
import { DatabaseSync } from "node:sqlite";
import vm from "node:vm";
import { ambiente } from "./ambiente";
import { importar } from "../src/catalogo";
import { Est } from "../src/estado-sync";
import { criarDono } from "../src/auth";
import { ligarCopia, desligarCopia, situacaoCopia, montarCopia } from "../src/copia";
import { codigoDoDrive } from "../src/copia-drive";
// @ts-ignore script solto, sem tipos
import { copiaParaSql } from "../restaurar-copia.mjs";

const dados = JSON.parse(readFileSync(resolve(__dirname, "./amostra/dados.json"), "utf8"));
const LONGO = "ação 'aspas' 😀\n;--".repeat(12_000); // passa de 100 KB por comando
let env: any, fim: any, worker: any;
const pedir = (chave: string | null, rota = "/api/copia", corpo = "{}") =>
  worker.fetch(new Request("https://srv" + rota, { method: "POST", headers: chave ? { Authorization: "Bearer " + chave } : {}, body: corpo }), env);

beforeAll(async () => {
  ({ env, fim } = await ambiente({ SETUP_TOKEN: "codigo-de-instalacao-1234" }));
  ({ default: worker } = await import("../src/index"));
  await importar(env, dados, "teste");
  await criarDono(env, "codigo-de-instalacao-1234", { email: "dono@teste.com", nome: "Dono", senha: "uma-senha-bem-longa" } as any, "1.1.1.1").catch(() => {});
  const t = new Date().toISOString(), r = (s: string, ...b: unknown[]) => env.DB.prepare(s).bind(...b).run();
  await r("INSERT OR IGNORE INTO admins (email,nome,senha_hash,criado_em) VALUES ('b@teste.com','B','pbkdf2-sha256$1$segredo$segredo',?)", t);
  await r("INSERT INTO sessoes (token_hash,admin_id,expira_em,criado_em) SELECT 'sessao-secreta',id,?,? FROM admins LIMIT 1", t, t);
  await r("INSERT INTO config (chave,valor,atualizado_em,atualizado_por) VALUES ('teste-longo',?,?,'t')", LONGO, t);
  await r("INSERT INTO eventos_externos (origem,id,recebido_em,resultado) VALUES ('olist','o1',?,'dado do cliente'),('asaas','a1',?,'ok')", t, t);
  for (let i = 0; i < 3; i++) await env.DB.batch(Array.from({ length: 900 }, (_, j) => env.DB.prepare("INSERT INTO auditoria (em,por,entidade,chave,acao) VALUES (?,'t','x',?,'y')").bind(t, `${i}-${j}`)));
  await Est.put(env, "infinitepay:aviso", "segredo-do-aviso"); await Est.delete(env, "teste:apagado");
  await env.KV.put("ajuste:reservaWhatsappHoras", "24"); await env.KV.put("olist:tokens", "token-cifrado");
}, 60_000);
afterAll(async () => fim?.());

describe("cópia de segurança", () => {
  it("só entrega com a chave; chave nova derruba a antiga; desligar fecha", async () => {
    expect((await pedir(null)).status).toBe(401);
    expect((await pedir("qualquer")).status).toBe(401);
    const a = await ligarCopia(env, "dono"), b = await ligarCopia(env, "dono");
    expect((await pedir(a)).status).toBe(401);
    const ok = await pedir(b); expect(ok.status).toBe(200); await ok.arrayBuffer();
    expect((await worker.fetch(new Request("https://srv/api/admin/copia"), env)).status).toBe(401);
    await desligarCopia(env, "dono");
    expect((await pedir(b)).status).toBe(401);
  });

  it("não leva senha, login aberto nem segredo, e volta igual num banco novo", async () => {
    const gz = Buffer.from(await new Response(montarCopia(env)).arrayBuffer()), txt = gunzipSync(gz).toString("utf8");
    if (process.env.COPIA_SAIDA) writeFileSync(process.env.COPIA_SAIDA, gz); // só dado de teste: usado pelo workflow que prova a volta na Cloudflare
    for (const s of ["pbkdf2-sha256", "sessao-secreta", "segredo-do-aviso", "dado do cliente", "token-cifrado"]) expect(txt).not.toContain(s);
    const { sql, kv, conta } = copiaParaSql(gz);
    expect(kv).toEqual({ "ajuste:reservaWhatsappHoras": "24" });
    expect(Math.max(...sql.split(";\n").map((x: string) => Buffer.byteLength(x)))).toBeLessThan(100_000);
    const novo = new DatabaseSync(":memory:"); novo.exec("PRAGMA foreign_keys=ON"); novo.exec(sql);
    expect(novo.prepare("PRAGMA foreign_key_check").all()).toEqual([]);
    const nomes = (l: any[]) => l.map((x) => x.name).filter((n) => !/^(sqlite_|_cf_)/.test(n)).sort();
    const q = "SELECT name FROM sqlite_master WHERE sql IS NOT NULL";
    expect(nomes(novo.prepare(q).all())).toEqual(nomes((await env.DB.prepare(q).all()).results));
    expect(conta.auditoria).toBeGreaterThan(2700); expect(conta.produtos).toBe(dados.produtos.length);
    const fora = ["admins", "parceiro_acesso", "estado_sync", "eventos_externos"];
    for (const t of Object.keys(conta).filter((x) => !fora.includes(x))) {
      const de = (await env.DB.prepare(`SELECT * FROM "${t}" ORDER BY rowid`).all()).results;
      expect(JSON.stringify(novo.prepare(`SELECT * FROM "${t}" ORDER BY rowid`).all()), t).toBe(JSON.stringify(de));
    }
    expect((novo.prepare("SELECT valor FROM config WHERE chave='teste-longo'").get() as any).valor).toBe(LONGO);
    expect((novo.prepare("SELECT hex(valor) h FROM estado_sync WHERE chave='teste:apagado'").get() as any).h).toBe("00"); // o leitor do Node corta no caractere zero; o banco guarda certo
    expect(novo.prepare("SELECT id FROM eventos_externos").all().map((x: any) => x.id)).toEqual(["a1"]);
  }, 60_000);

  it("cópia cortada ou com registro faltando é recusada", async () => {
    const l = gunzipSync(Buffer.from(await new Response(montarCopia(env)).arrayBuffer())).toString("utf8").trimEnd().split("\n");
    expect(() => copiaParaSql(gzipSync(l.slice(0, -1).join("\n")))).toThrow(/incompleta/);
    const i = l.findIndex((x) => x.startsWith('{"t":"produtos"')); l.splice(i, 1);
    expect(() => copiaParaSql(gzipSync(l.join("\n")))).toThrow(/produtos/);
  });

  it("avisa atraso depois de 48 h sem cópia guardada", async () => {
    const chave = await ligarCopia(env, "dono"), h = 3_600_000;
    expect((await situacaoCopia(env)).atrasada).toBe(false);
    expect((await situacaoCopia(env, Date.now() + 49 * h)).atrasada).toBe(true);
    expect((await pedir(chave, "/api/copia/guardada", '{"bytes":0}')).status).toBe(400);
    expect((await pedir(chave, "/api/copia/guardada", '{"bytes":1234}')).status).toBe(200);
    expect(await situacaoCopia(env)).toMatchObject({ ligada: true, atrasada: false, ultima: { bytes: 1234 } });
  });

  it("o código do Google guarda, troca a do mesmo dia, confirma e só apaga cópia velha", async () => {
    const chave = await ligarCopia(env, "dono"), arqs: any[] = [], gatilhos: any[] = [], pedidos: string[] = [];
    const arq = (nome: string) => ({ nome, lixo: false, getName() { return this.nome; }, setTrashed(v: boolean) { this.lixo = v; } });
    const lista = (l: any[]) => { let i = 0; return { hasNext: () => i < l.length, next: () => l[i++] }; };
    const dia = (n: number) => new Date(Date.now() - n * 864e5).toISOString().slice(0, 10);
    const mes1 = (n: number) => { const d = new Date(); return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() - n, 1)).toISOString().slice(0, 10); };
    const comum = [40, 41].map(dia).find((x) => !x.endsWith("-01"))!;
    arqs.push(arq(`copia-${comum}.gz`), arq(`copia-${mes1(5)}.gz`), arq(`copia-${mes1(14)}.gz`), arq(`copia-${dia(5)}.gz`), arq("foto minha.jpg"));
    const pasta = { getFiles: () => lista([...arqs]), getFilesByName: (n: string) => lista(arqs.filter((a) => a.nome === n && !a.lixo)), createFile: (b: any) => arqs.push(arq(b.nome)) };
    const blob = (b: Buffer, nome = "") => ({ nome, setContentType() { return this; }, setName(n: string) { return blob(b, n); }, getBytes: () => [...b], getDataAsString: () => b.toString("utf8") });
    let corpo = Buffer.from(await (await pedir(chave)).arrayBuffer());
    const ctx: any = {
      ScriptApp: { getProjectTriggers: () => [...gatilhos], deleteTrigger: (g: any) => gatilhos.splice(gatilhos.indexOf(g), 1), newTrigger: (f: string) => ({ timeBased() { return this; }, everyDays() { return this; }, atHour() { return this; }, create: () => gatilhos.push(f) }) },
      UrlFetchApp: { fetch: (u: string, o: any) => { expect(o.headers.Authorization).toBe("Bearer " + chave); pedidos.push(u); return { getResponseCode: () => 200, getBlob: () => blob(corpo) }; } },
      Utilities: { ungzip: (b: any) => blob(gunzipSync(Buffer.from(b.getBytes()))), formatDate: (d: Date) => d.toISOString().slice(0, 10) },
      DriveApp: { getFoldersByName: () => lista([pasta]), createFolder: () => pasta }, Logger: { log() {} },
    };
    vm.createContext(ctx); vm.runInContext(codigoDoDrive("https://srv", chave, "Loja \"X\""), ctx);
    ctx.ligar(); ctx.ligar();
    expect(gatilhos).toEqual(["copiar"]);
    expect(pedidos.slice(0, 2)).toEqual(["https://srv/api/copia", "https://srv/api/copia/guardada"]);
    expect(arqs.filter((a) => a.nome === `copia-${dia(0)}.gz` && !a.lixo).length).toBe(1);
    expect(arqs.slice(0, 5).map((a) => a.lixo)).toEqual([true, false, true, false, false]);
    corpo = gzipSync(gunzipSync(corpo).toString("utf8").split("\n").slice(0, -2).join("\n")); const n = arqs.length;
    expect(() => ctx.copiar()).toThrow(/incompleta/); expect(arqs.length).toBe(n);
  }, 60_000);
});
