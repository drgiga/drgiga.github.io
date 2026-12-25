// Pedido do site pelo WhatsApp registrado no painel (espelho): não mexe em estoque, não duplica, valida formato.
import { describe, it, expect, beforeAll, afterAll } from "vitest";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { ambiente } from "./ambiente";
import worker from "../src/index";
import { importar } from "../src/catalogo";

const dados = JSON.parse(readFileSync(resolve(__dirname, "./amostra/dados.json"), "utf8"));
let env: any, fim: any;
const prod = dados.produtos.find((p: any) => p.v?.some((v: any) => v.st > 0) && p.at !== false);
const sabor = prod.v.find((v: any) => v.st > 0);
beforeAll(async () => { ({ env, fim } = await ambiente({ SETUP_TOKEN: "x-setup-token-teste" })); await importar(env, dados, "teste"); }, 60_000);
afterAll(async () => fim?.());
const enviar = (corpo: any, ip = "1.1.1.1") => worker.fetch(new Request("https://srv/api/pedido/site", { method: "POST", headers: { "Content-Type": "text/plain", Origin: "https://drgiga.github.io", "CF-Connecting-IP": ip }, body: JSON.stringify(corpo) }), env);
const base = (extra: any = {}) => ({ ref: "482913", name: "Cliente Zap", phone: "(81) 98888-1234", delivery: "retirada", paymentMethod: "pix",
  items: [{ productId: Number(prod.id), flavor: sabor.l, qty: 2, unitCents: 9990, name: "nome do navegador" }], subtotalCents: 19980, discountCents: 0, pixDiscountCents: 999, shippingFeeCents: 0, totalCents: 18981, ...extra });

describe("pedido do site pelo WhatsApp no painel", () => {
  it("registra com os valores do site, nome do catálogo, sem reservar nem baixar estoque; repetição não duplica", async () => {
    const est = async () => env.DB.prepare("SELECT estoque, reservado FROM variacoes WHERE produto_id=? AND rotulo=?").bind(Number(prod.id), sabor.l).first();
    const antes = await est();
    const r = await enviar(base());
    expect(r.status).toBe(200);
    expect(r.headers.get("Access-Control-Allow-Origin")).toBe("https://drgiga.github.io");
    const j: any = await r.json();
    const p = await env.DB.prepare("SELECT * FROM pedidos WHERE id=?").bind(j.id).first();
    expect(p).toMatchObject({ situacao: "novo", total: 18981, controla_estoque: 0, reserva_ativa: 0, ref_site: "482913", reserva_expira_em: null });
    const it0 = await env.DB.prepare("SELECT nome, quantidade, unitario FROM pedido_itens WHERE pedido_id=?").bind(j.id).first();
    expect(it0.nome).toBe(prod.n); expect(it0.quantidade).toBe(2);
    expect(await est()).toEqual(antes);
    const r2: any = await (await enviar(base())).json();
    expect(r2).toMatchObject({ id: j.id, repetido: true });
    // mudar situação não mexe no estoque (separar e cancelar)
    const login = await worker.fetch(new Request("https://srv/api/admin/instalar", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ setup: "x-setup-token-teste", nome: "Dono", email: "d@exemplo.com", senha: "Senha-forte-123" }) }), env);
    expect(login.status).toBe(200);
    const e = await worker.fetch(new Request("https://srv/api/admin/entrar", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ email: "d@exemplo.com", senha: "Senha-forte-123" }) }), env);
    const cookie = e.headers.get("Set-Cookie")!.split(";")[0];
    const mudar = (para: string) => worker.fetch(new Request(`https://srv/api/admin/pedidos/${j.id}/situacao`, { method: "POST", headers: { "Content-Type": "application/json", Cookie: cookie }, body: JSON.stringify({ para }) }), env);
    expect((await mudar("separando")).status).toBe(200);
    expect(await est()).toEqual(antes);
    expect((await mudar("cancelado")).status).toBe(200);
    expect(await est()).toEqual(antes);
  });
  it("aceita exatamente o que a loja manda (cópias gravadas da compra no navegador)", async () => {
    const { readdirSync } = await import("node:fs");
    const pasta = resolve(__dirname, "copias-do-site");
    for (const f of readdirSync(pasta)) {
      const corpo = JSON.parse(readFileSync(resolve(pasta, f), "utf8"));
      const r = await enviar(corpo, "3.3.3." + f.replace(/\D/g, ""));
      expect(r.status, f).toBe(200);
      const j: any = await r.json();
      const p = await env.DB.prepare("SELECT total, ref_site, controla_estoque FROM pedidos WHERE id=?").bind(j.id).first();
      expect(p).toEqual({ total: corpo.totalCents, ref_site: corpo.ref, controla_estoque: 0 });
    }
  });
  it("recusa formato errado e segura abuso por IP", async () => {
    expect((await enviar(base({ ref: "" }))).status).toBe(400);
    expect((await enviar(base({ phone: "123" }))).status).toBe(400);
    expect((await enviar(base({ items: [] }))).status).toBe(400);
    expect((await enviar(base({ totalCents: -5 }))).status).toBe(400);
    expect((await enviar(base({ items: [{ productId: 1, qty: 1, unitCents: 1.5 }] }))).status).toBe(400);
    let ultimo = 0;
    for (let i = 0; i < 31; i++) ultimo = (await enviar(base({ ref: String(700000 + i), phone: "8197777" + String(1000 + i) }), "2.2.2.2")).status;
    expect(ultimo).toBe(429);
  });
});

describe("conferência do pedido do site", () => {
  const RECIBOS = resolve(__dirname, "copias-do-site"), novo = (n: number, extra: any = {}) => ({ ...JSON.parse(readFileSync(resolve(RECIBOS, `copia-painel-${n}.json`), "utf8")), ...extra });
  const aviso = async (corpo: any, ip = "5.5.5.5") => { const r = await enviar(corpo, ip); expect(r.status).toBe(200); return (await env.DB.prepare("SELECT aviso FROM pedidos WHERE id=?").bind(((await r.json()) as any).id).first()).aviso; };
  // preço certo pela própria conta do servidor (a loja e o servidor são comparados em preco.test.ts)
  const certo = async (extra: any = {}) => {
    const { calcularPedido } = await import("../src/preco"), { contexto } = await import("../src/pedidos");
    const args: any = { items: [{ productId: Number(prod.id), flavor: sabor.l, qty: 1 }], delivery: "retirada", paymentMethod: "pix", phone: "81911110000", ...extra };
    const c = await calcularPedido(dados, args, contexto(env));
    return { name: "Nair Teste", delivery: args.delivery, paymentMethod: args.paymentMethod, couponCode: c.couponCode, typedCoupon: args.couponCode ?? "", items: c.linhas.map((l) => ({ productId: l.productId, flavor: l.flavor, qty: l.qty, unitCents: l.unit, name: l.nome })),
      subtotalCents: c.subtotalCents, discountCents: c.discountCents, pixDiscountCents: c.pixDiscountCents, shippingFeeCents: c.shippingFeeCents, totalCents: c.totalCents };
  };
  it("conta certa não gera aviso, nem com o produto já esgotado; valor trocado gera, e o pedido entra igual", async () => {
    expect(await aviso({ ...(await certo()), ref: "100001", phone: "81911110001" })).toBeNull();
    expect(await aviso({ ...(await certo({ couponCode: "PRIMEIRA10", paymentMethod: "cartao" })), ref: "100002", phone: "81911110002" })).toBeNull();
    await env.DB.prepare("UPDATE variacoes SET estoque=0 WHERE produto_id=? AND rotulo=?").bind(Number(prod.id), sabor.l).run();
    expect(await aviso({ ...(await certo()), ref: "100003", phone: "81911110003" })).toBeNull();
    await env.DB.prepare("UPDATE variacoes SET estoque=? WHERE produto_id=? AND rotulo=?").bind(sabor.st, Number(prod.id), sabor.l).run();
    const c = await certo();
    expect(await aviso({ ...c, items: [{ ...c.items[0], unitCents: 2 }], subtotalCents: 2, pixDiscountCents: 0, totalCents: 2, ref: "100004", phone: "81911110004" })).toMatch(/^Confira o valor: o pedido chegou com R\$\s0,02 e a conta do painel dá/);
    expect(await aviso({ ...c, items: [{ ...c.items[0], unitCents: 2 }], ref: "100005", phone: "81911110005" })).toMatch(/o total bate, mas/);
    expect(await aviso({ ...c, items: [{ ...c.items[0], productId: 999999 }], ref: "100006", phone: "81911110006" })).toMatch(/não consegui refazer/);
  });
  it("as cópias gravadas da loja (retirada, entrega, cupom, cartão) não geram aviso falso", async () => {
    const com: string[] = [];
    for (let n = 0; n < 8; n++) { const a = await aviso(novo(n, { ref: String(200000 + n), phone: "8192222000" + n }), "6.6.6.6"); if (a) com.push(`${n}: ${a}`); }
    expect(com).toEqual([]);
  });
  it("preço mudado no painel e ainda não publicado: vale o que a loja mostra", async () => {
    const { gravarBase } = await import("../src/publicar"), { exportar } = await import("../src/catalogo");
    await gravarBase(env, JSON.stringify(await exportar(env))); const c = await certo();
    await env.DB.prepare("UPDATE variacoes SET preco=COALESCE(preco,10000)+500, preco_promo=NULL WHERE produto_id=?").bind(Number(prod.id)).run();
    expect(await aviso({ ...c, ref: "100007", phone: "81911110007" })).toBeNull();
    expect(await aviso({ ...c, totalCents: c.totalCents - 100, ref: "100008", phone: "81911110008" })).toMatch(/Confira o valor/);
    await importar(env, dados, "teste");
  });
  it("cupom de primeira compra: avisa quando o telefone já comprou, no site ou no Olist, sem mexer no desconto", async () => {
    const c = await certo({ couponCode: "PRIMEIRA10", paymentMethod: "cartao" }); expect(c.discountCents).toBeGreaterThan(0);
    expect(await aviso({ ...c, ref: "300001", phone: "81944440001" }, "9.1.1.1")).toBeNull();
    expect(await aviso({ ...c, ref: "300002", phone: "5581944440001" }, "9.1.1.1")).toMatch(/^Confira o cupom: PRIMEIRA10 .* já comprou em \d\d\/\d\d\/\d{4} \(pedido nº \d+\)/);
    expect((await env.DB.prepare("SELECT desconto FROM pedidos WHERE ref_site='300002'").first()).desconto).toBe(c.discountCents);
    expect(await aviso({ ...(await certo()), ref: "300003", phone: "81944440001" }, "9.1.1.1")).toBeNull(); // sem o cupom não avisa
    await env.DB.prepare("INSERT INTO olist_pedidos (olist_id, numero, data, nome, valor, situacao, cliente_fone, lido_em) VALUES (1,'7001','2026-11-05','X',100,'Entregue','(81) 94444-0002','x'),(2,'7002','2026-11-06','Y',100,'Cancelado','81944440003','x')").run().catch((e: any) => { throw e; });
    await env.DB.prepare("UPDATE olist_pedidos SET cliente_fone='81944440002' WHERE olist_id=1").run();
    expect(await aviso({ ...c, ref: "300004", phone: "81944440002" }, "9.1.1.1")).toMatch(/já comprou em 05\/11\/2026 \(venda do Olist nº 7001\)/);
    expect(await aviso({ ...c, ref: "300005", phone: "81944440003" }, "9.1.1.1")).toBeNull(); // a venda foi cancelada
    await env.DB.prepare("UPDATE pedidos SET situacao='cancelado' WHERE ref_site='300001' OR ref_site='300002' OR ref_site='300003'").run();
    expect(await aviso({ ...c, ref: "300006", phone: "81944440001" }, "9.1.1.1")).toBeNull();
  });
  it("cinco envios iguais ao mesmo tempo viram um pedido só", async () => {
    const c = { ...(await certo()), ref: "100009", phone: "81911110009" };
    const js = await Promise.all(Array.from({ length: 5 }, () => enviar(c, "7.7.7.7").then((r) => r.json() as any)));
    expect(new Set(js.map((j) => j.id)).size).toBe(1); expect(js.filter((j) => !j.repetido).length).toBe(1);
    expect((await env.DB.prepare("SELECT COUNT(*) n FROM pedidos WHERE ref_site='100009'").first()).n).toBe(1);
    expect((await env.DB.prepare("SELECT COUNT(*) n FROM pedido_itens i JOIN pedidos p ON p.id=i.pedido_id WHERE p.ref_site='100009'").first()).n).toBe(1);
  });
  it("pedido com o telefone de outro não troca o cadastro: avisa", async () => {
    const c = await certo(), cli = () => env.DB.prepare("SELECT nome, email FROM clientes WHERE telefone='81911110010'").first();
    expect(await aviso({ ...c, name: "Rosa Lima", email: "rosa@exemplo.com", ref: "100010", phone: "81911110010" }, "8.8.8.8")).toBeNull();
    const a = await aviso({ ...c, name: "Pedro Silva", email: "pedro@exemplo.com", ref: "100011", phone: "81911110010" }, "8.8.8.8");
    expect(a).toMatch(/^Confira o cliente: .*Rosa Lima.*Pedro Silva.*pedro@exemplo\.com/); expect(await cli()).toEqual({ nome: "Rosa Lima", email: "rosa@exemplo.com" });
    expect(await aviso({ ...c, name: "Rosa", ref: "100012", phone: "81911110010" }, "8.8.8.8")).toBeNull(); // mesmo nome, mais curto
    const nomes = (await env.DB.prepare("SELECT nome_pedido FROM pedidos WHERE ref_site IN ('100010','100011','100012') ORDER BY ref_site").all()).results.map((x: any) => x.nome_pedido);
    expect(nomes).toEqual(["Rosa Lima", "Pedro Silva", "Rosa"]); // cada pedido guarda o nome digitado nele
  });
});
