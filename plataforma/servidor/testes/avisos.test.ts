// Aviso no celular (26/12): quem avisa, uma vez só, nova tentativa, aparelho que sumiu, e o conteúdo que só o aparelho lê.
import { describe, it, expect, beforeAll, afterAll, beforeEach, vi } from "vitest";
import { ambiente } from "./ambiente";
import servidor from "../src/index";
import { avisarPedidos, situacaoAvisos } from "../src/avisos";
import { cifrarAviso, deB64u, b64u, enderecoValido } from "../src/webpush";
import { criarDono, entrar } from "../src/auth";
import { linhasDaCopia } from "../src/copia";

const S = crypto.subtle, enc = new TextEncoder(), P256 = { name: "ECDH", namedCurve: "P-256" };
const hk = async (sal: any, ikm: any, info: any, n: number) => new Uint8Array(await S.deriveBits({ name: "HKDF", hash: "SHA-256", salt: sal, info }, await S.importKey("raw", ikm, "HKDF", false, ["deriveBits"]), n * 8));
/** O lado do celular, escrito à parte: abre o corpo como a RFC 8291 manda. */
async function abrir(corpo: Uint8Array, priv: CryptoKey, pub: Uint8Array, auth: Uint8Array) {
  const sal = corpo.slice(0, 16), n = corpo[20], dela = corpo.slice(21, 21 + n), ct = corpo.slice(21 + n);
  const ecdh = new Uint8Array(await S.deriveBits({ name: "ECDH", public: await S.importKey("raw", dela, P256, false, []) } as any, priv, 256));
  const ikm = await hk(auth, ecdh, new Uint8Array([...enc.encode("WebPush: info\0"), ...pub, ...dela]), 32);
  const k = await S.importKey("raw", await hk(sal, ikm, enc.encode("Content-Encoding: aes128gcm\0"), 16), "AES-GCM", false, ["decrypt"]);
  const t = new Uint8Array(await S.decrypt({ name: "AES-GCM", iv: await hk(sal, ikm, enc.encode("Content-Encoding: nonce\0"), 12) }, k, ct));
  expect(t[t.length - 1]).toBe(2);
  return new TextDecoder().decode(t.slice(0, -1));
}
async function celular(id: string) {
  const par = (await S.generateKey(P256, true, ["deriveBits"])) as CryptoKeyPair, pub = new Uint8Array((await S.exportKey("raw", par.publicKey)) as ArrayBuffer), auth = crypto.getRandomValues(new Uint8Array(16));
  const endpoint = "https://web.push.apple.com/" + id.padEnd(40, "x");
  return { endpoint, sub: { endpoint, keys: { p256dh: b64u(pub), auth: b64u(auth) } }, ler: async (c: Uint8Array) => JSON.parse(await abrir(c, par.privateKey, pub, auth)) };
}

let env: any, fim: () => any, ck = "", saiu: { url: string; h: any; corpo: Uint8Array }[] = [], responde: (u: string) => Response;
const antes = globalThis.fetch;
const api = async (m: string, c: string, b?: any, cookie = ck) => {
  const r = await servidor.fetch(new Request("https://p.teste" + c, { method: m, headers: { Cookie: cookie, Origin: "https://p.teste" }, ...(b ? { body: JSON.stringify(b) } : {}) }), env);
  return { status: r.status, j: (await r.json()) as any };
};
let num = 2000;
async function pedido(o: any = {}) {
  const n = ++num, t = o.criado ?? new Date().toISOString();
  await env.DB.prepare("INSERT INTO pedidos (id, numero, cliente_id, situacao, pagamento_forma, pagamento_status, parcelas, entrega, endereco, subtotal, desconto, desconto_pix, frete, total, nome_pedido, teste, criado_em, atualizado_em) VALUES (?,?,1,?,?,?,1,?,?,?,0,0,0,?,?,?,?,?)")
    .bind("DG" + n, n, o.sit ?? "novo", o.forma ?? "pix", o.pago ? "pago" : "pendente", "entrega", JSON.stringify({ neighborhood: "Candeias" }), 25990, 25990, "Maria da Silva", o.teste ? 1 : 0, t, t).run();
  return "DG" + n;
}
beforeAll(async () => {
  ({ env, fim } = await ambiente({ SETUP_TOKEN: "s".repeat(20), CHAVE_CRIPTO: "c".repeat(40) }));
  await criarDono(env, env.SETUP_TOKEN, "dono@exemplo.com", "Dono", "umaSenhaBoa123"); ck = "dg_sessao=" + (await entrar(env, "dono@exemplo.com", "umaSenhaBoa123", "1"));
  await env.DB.prepare("INSERT INTO clientes (id, telefone, nome, criado_em) VALUES (1,'81999998888','Maria da Silva','2026-01-01')").run();
});
beforeEach(async () => {
  for (const t of ["avisos_aparelhos", "avisos_pedidos", "pedidos"]) await env.DB.prepare("DELETE FROM " + t).run();
  await env.KV.delete("ajuste:avisos"); env.PAGAMENTO_ONLINE = "desligado"; saiu = []; responde = () => new Response("", { status: 201 });
  vi.stubGlobal("fetch", async (u: any, i: any) => { if (!/push\.apple\.com/.test(String(u))) return antes(u, i); saiu.push({ url: String(u), h: i.headers, corpo: i.body }); return responde(String(u)); });
});
afterAll(async () => { vi.stubGlobal("fetch", antes); await fim(); });

describe("aviso no celular", () => {
  it("o conteúdo é o do padrão: o exemplo da RFC 8291 abre com o leitor deste teste, e o nosso também", async () => {
    const pub = deB64u("BCVxsr7N_eNgVRqvHtD0zTZsEc6-VV-JvLexhqUzORcxaOzi6-AYWXvTBHm4bjyPjs7Vd8pZGH6SRpkNtoIAiw4");
    const priv = await S.importKey("jwk", { kty: "EC", crv: "P-256", x: b64u(pub.slice(1, 33)), y: b64u(pub.slice(33)), d: "q1dXpw3UpT5VOmu_cf_v6ih07Aems3njxI-JWgLcM94" }, P256, false, ["deriveBits"]);
    const corpo = deB64u("DGv6ra1nlYgDCS1FRnbzlwAAEABBBP4z9KsN6nGRTbVYI_c7VJSPQTBtkgcy27mlmlMoZIIgDll6e3vCYLocInmYWAmS6TlzAC8wEqKK6PBru3jl7A_yl95bQpu6cVPTpK4Mqgkf1CXztLVBSt2Ks3oZwbuwXPXLWyouBWLVWGNWQexSgSxsj_Qulcy4a-fN");
    expect(await abrir(corpo, priv, pub, deB64u("BTBZMqHH6r4Tts7J_aSIgg"))).toBe("When I grow up, I want to be a watermelon");
    const c = await celular("a"); expect(await c.ler(await cifrarAviso({ endereco: c.endpoint, ...c.sub.keys }, JSON.stringify({ a: "ção" })))).toEqual({ a: "ção" });
  });

  it("pedido pago avisa uma vez, com valor e primeiro nome; esperando pagamento não avisa", async () => {
    const c = await celular("um"); expect((await api("POST", "/api/admin/avisos/aparelho", { sub: c.sub, nome: "iPhone" })).status).toBe(200);
    const id = await pedido({ sit: "aguardando_pagamento" });
    await avisarPedidos(env); expect(saiu).toHaveLength(0);
    await env.DB.prepare("UPDATE pedidos SET situacao='pago', pagamento_status='pago' WHERE id=?").bind(id).run();
    await Promise.all([avisarPedidos(env), avisarPedidos(env)]); await avisarPedidos(env);
    expect(saiu).toHaveLength(1);
    expect(await c.ler(saiu[0].corpo)).toEqual({ titulo: "Pedido pago: R$ 259,90", texto: `Nº ${num} · Maria · Pix · Entrega em Candeias`, tag: id, url: `/painel/?pedido=${num}`, n: 1 });
    // assinatura confere com a chave que o painel recebeu
    const m = /^vapid t=([\w-]+)\.([\w-]+)\.([\w-]+), k=([\w-]+)$/.exec(saiu[0].h.Authorization)!, chave = (await situacaoAvisos(env)).chave; expect(m[4]).toBe(chave);
    expect(await S.verify({ name: "ECDSA", hash: "SHA-256" }, await S.importKey("raw", deB64u(chave), { name: "ECDSA", namedCurve: "P-256" }, false, ["verify"]), deB64u(m[3]), enc.encode(m[1] + "." + m[2]))).toBe(true);
    expect(JSON.parse(new TextDecoder().decode(deB64u(m[2])))).toMatchObject({ aud: "https://web.push.apple.com", sub: "https://drgiga.github.io" });
  });

  it("os tipos ligados decidem; pelo WhatsApp desliga sozinho quando o pagamento no site liga", async () => {
    const c = await celular("tipos"); await api("POST", "/api/admin/avisos/aparelho", { sub: c.sub });
    expect((await api("GET", "/api/admin/avisos")).j.tipos).toEqual({ pago: true, dinheiro: true, whatsapp: true });
    env.PAGAMENTO_ONLINE = "ligado"; env.INFINITEPAY_API_KEY = "x";
    expect((await api("GET", "/api/admin/avisos")).j.tipos.whatsapp).toBe(false);
    await pedido({ forma: "pix" }); await pedido({ forma: "dinheiro" }); await avisarPedidos(env);
    expect(saiu).toHaveLength(1); expect((await c.ler(saiu[0].corpo)).titulo).toBe("Pedido em dinheiro: R$ 259,90");
    expect((await api("PUT", "/api/admin/avisos", { dinheiro: false })).j.tipos).toEqual({ pago: true, dinheiro: false, whatsapp: false });
    expect((await api("PUT", "/api/admin/avisos", { dinheiro: "sim" })).status).toBe(400);
    await pedido({ forma: "dinheiro" }); await avisarPedidos(env); expect(saiu).toHaveLength(1);
    // ligar depois não solta os avisos antigos
    await api("PUT", "/api/admin/avisos", { dinheiro: true, whatsapp: true }); await avisarPedidos(env); expect(saiu).toHaveLength(1);
    delete env.INFINITEPAY_API_KEY;
  });

  it("falhou: tenta de novo só para quem faltou, espaçando até umas 2 horas, e desiste; aparelho que desligou é esquecido", async () => {
    const a = await celular("aa"), b = await celular("bb"), z = await celular("zz");
    for (const x of [a, b, z]) await api("POST", "/api/admin/avisos/aparelho", { sub: x.sub });
    responde = (u) => (u === b.endpoint ? new Response("fora", { status: 503 }) : u === z.endpoint ? new Response("", { status: 410 }) : new Response("", { status: 201 }));
    await pedido({ sit: "pago", pago: true }); let t = Date.now(); await avisarPedidos(env, t); expect(saiu).toHaveLength(3);
    const l = (await api("GET", "/api/admin/avisos")).j.aparelhos; expect(l).toHaveLength(2); expect(l[1].erro).toMatch(/503/); expect(JSON.stringify(l)).not.toContain(b.endpoint);
    await avisarPedidos(env, t + 30_000); expect(saiu).toHaveLength(3);
    const quando: number[] = []; for (let min = 1; min <= 300; min++) { const n = saiu.length; await avisarPedidos(env, t + min * 60_000); if (saiu.length > n) quando.push(min); }
    expect(saiu.slice(3).map((x) => x.url)).toEqual(Array(7).fill(b.endpoint)); expect(quando.at(-1)).toBeGreaterThan(110); expect(quando.at(-1)).toBeLessThan(135); expect(quando[0]).toBeLessThanOrEqual(3);
  });

  it("pago fora do prazo avisa com atenção; teste só avisa quando pago; pedido antigo não avisa", async () => {
    const c = await celular("x"); await api("POST", "/api/admin/avisos/aparelho", { sub: c.sub });
    await pedido({ teste: true }); await pedido({ criado: "2026-01-01T00:00:00.000Z", pago: true, sit: "pago" }); await avisarPedidos(env); expect(saiu).toHaveLength(0);
    await pedido({ sit: "expirado", pago: true }); await pedido({ sit: "pago", pago: true, teste: true }); await avisarPedidos(env);
    const t = await Promise.all(saiu.map((x) => c.ler(x.corpo))); expect(t[0].titulo).toMatch(/^Atenção: pago fora do prazo/); expect(t[1].titulo).toMatch(/^TESTE: Pedido pago/);
  });

  it("a entrada no painel venceu: avisa sem nome nem valor; entrar de novo religa; sair apaga o aparelho", async () => {
    const c = await celular("sessao"), entra = async () => "dg_sessao=" + (await entrar(env, "dono@exemplo.com", "umaSenhaBoa123", "1")), meu = await entra();
    await api("POST", "/api/admin/avisos/aparelho", { sub: c.sub }, meu); expect((await api("GET", "/api/admin/avisos", undefined, meu)).j.aparelhos[0]).toMatchObject({ fora: false, religar: false });
    await env.DB.prepare("UPDATE sessoes SET expira_em='2026-01-01T00:00:00.000Z' WHERE token_hash=(SELECT sessao FROM avisos_aparelhos)").run();
    await pedido({ sit: "pago", pago: true }); await avisarPedidos(env); expect(await c.ler(saiu[0].corpo)).toMatchObject({ titulo: "Pedido novo na loja", texto: "Entre no painel para ver." });
    const novo = await entra(); expect((await api("GET", "/api/admin/avisos", undefined, novo)).j.aparelhos[0]).toMatchObject({ fora: true, religar: true });
    await api("POST", "/api/admin/avisos/aparelho", { sub: c.sub, religar: true }, novo); await pedido({ sit: "pago", pago: true }); await avisarPedidos(env); expect((await c.ler(saiu[1].corpo)).titulo).toBe("Pedido pago: R$ 259,90");
    await api("POST", "/api/admin/sair", {}, novo); expect((await env.DB.prepare("SELECT COUNT(*) n FROM avisos_aparelhos").first()).n).toBe(0);
  });

  it("só aceita endereço dos serviços de aviso, e só com login", async () => {
    for (const u of ["https://web.push.apple.com/x", "https://fcm.googleapis.com/fcm/send/x"]) expect(enderecoValido(u)).toBe(true);
    for (const u of ["http://web.push.apple.com/x", "https://push.apple.com.mau.com/x", "https://127.0.0.1/x", "https://a@fcm.googleapis.com/", "https://fcm.googleapis.com:8443/x", "x"]) expect(enderecoValido(u)).toBe(false);
    const c = await celular("y"); expect((await api("POST", "/api/admin/avisos/aparelho", { sub: { ...c.sub, endpoint: "https://mau.com/x" } })).status).toBe(400);
    for (const r of ["/api/admin/avisos", "/api/admin/avisos/marca"]) expect((await api("GET", r, undefined, "")).status).toBe(401);
  });

  it("teste, desligar, marca da lista; trocar a senha esquece os aparelhos; nada disso vai para a cópia", async () => {
    const c = await celular("w"); await api("POST", "/api/admin/avisos/aparelho", { sub: c.sub });
    expect((await api("POST", "/api/admin/avisos/teste", { endpoint: c.endpoint })).j).toEqual({ ok: true }); expect((await c.ler(saiu[0].corpo)).titulo).toBe("Aviso de teste");
    const copia: string[] = []; for await (const l of linhasDaCopia(env)) if (!l.esquema) copia.push(JSON.stringify(l));
    expect(copia.join("\n")).not.toMatch(/push\.apple\.com|avisos:chave/);
    const m1 = (await api("GET", "/api/admin/avisos/marca")).j.marca; await pedido(); expect((await api("GET", "/api/admin/avisos/marca")).j.marca).not.toBe(m1);
    await api("POST", "/api/admin/avisos/remover", { endpoint: c.endpoint }); expect((await api("POST", "/api/admin/avisos/teste", { endpoint: c.endpoint })).status).toBe(409);
    await api("POST", "/api/admin/avisos/aparelho", { sub: c.sub });
    expect((await api("POST", "/api/admin/redefinir-senha", { setup: env.SETUP_TOKEN, email: "dono@exemplo.com", senha: "outraSenhaBoa456" })).status).toBe(200);
    expect((await env.DB.prepare("SELECT COUNT(*) n FROM avisos_aparelhos").first()).n).toBe(0);
  });
});
