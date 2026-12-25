// Estoque do Olist pelo token da API v2 (22/12): lê aos poucos, confere sem mudar nada, aplica só com confirmação,
// depois segue sozinho (só o que mudou). Olist simulado; o token aqui é de mentira.
import { describe, it, expect, beforeAll, afterAll, vi } from "vitest";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { ambiente } from "./ambiente";
import worker from "../src/index";
import { importar } from "../src/catalogo";
import { passoOlistV2, conferirOlistV2, cronOlistV2, dataOlist } from "../src/olist-v2";

const dados = JSON.parse(readFileSync(resolve(__dirname, "./amostra/dados.json"), "utf8"));
const simples = dados.produtos.find((p: any) => !p.v?.length && p.st != null && p.at !== false);
const comSabor = dados.produtos.find((p: any) => p.v?.length >= 3);
const [s1, s2, s3] = comSabor.v.map((v: any) => v.l);
// Olist simulado: 1 produto simples, 1 pai com 3 variações (uma escrita com acento/caixa diferente)
const saldo: Record<number, { s: number; r: number }> = { 900: { s: 11, r: 0 }, 911: { s: 4, r: 1 }, 912: { s: 0, r: 0 }, 913: { s: 9, r: 0 } };
let mudouDesde: number[] = [], limite = false, chamadas: string[] = [], lancados: any[] = [], falhaEnvio: "" | "rede" | "erro" = "";
let cookie = "", env: any;
const chamar = (metodo: string, caminho: string, corpo?: unknown) => worker.fetch(new Request("https://srv" + caminho, { method: metodo, headers: { "Content-Type": "application/json", Origin: "https://drgiga.github.io", Cookie: cookie }, body: corpo === undefined ? undefined : JSON.stringify(corpo) }), env);
const resp = (retorno: any) => new Response(JSON.stringify({ retorno: { status_processamento: 3, status: "OK", ...retorno } }));

let gtin900 = "7890000000900"; // código que o Olist devolve na pesquisa
beforeAll(async () => {
  ({ env } = await ambiente({ OLIST_TOKEN: "token-de-teste", SETUP_TOKEN: "codigo-setup" }));
  await importar(env, dados, "teste");
  await chamar("POST", "/api/admin/instalar", { setup: "codigo-setup", email: "dono@teste.com", nome: "Dono", senha: "SenhaMuitoBoa#2026" });
  const r = await chamar("POST", "/api/admin/entrar", { email: "dono@teste.com", senha: "SenhaMuitoBoa#2026" });
  cookie = r.headers.get("Set-Cookie")!.split(";")[0];
  vi.stubGlobal("fetch", async (url: any, init?: any) => {
    const u = String(url);
    if (!u.startsWith("https://api.tiny.com.br/api2/")) throw new Error("rede inesperada: " + u);
    const metodo = u.slice(29).replace(".php", ""), b = new URLSearchParams(init.body);
    chamadas.push(metodo);
    expect(b.get("token")).toBe("token-de-teste");
    if (limite) return resp({ status: "Erro", codigo_erro: 6, erros: [{ erro: "API Bloqueada - Excedido o número de acessos a API" }] });
    if (metodo === "produtos.pesquisa") return resp({ pagina: 1, numero_paginas: 1, produtos: [
      { produto: { id: 900, codigo: simples.sku, nome: simples.n, tipoVariacao: "N", gtin: gtin900, preco_custo: "50.00" } },
      { produto: { id: 911, codigo: comSabor.sku + "-1", nome: comSabor.n + " - " + s1, tipoVariacao: "V", gtin: "7890000000911" } },
      { produto: { id: 910, codigo: comSabor.sku, nome: comSabor.n, tipoVariacao: "P" } },
      { produto: { id: 999, codigo: "SO-NO-OLIST", nome: "Outro", tipoVariacao: "N" } },
    ] });
    if (metodo === "produto.obter" && b.get("id") === "900") return resp({ produto: { id: 900, categoria: "Suplementos >> Creatina", gtin: "7890000000900" } });
    if (metodo === "produto.obter") return resp({ produto: { id: 910, categoria: "Suplementos >> Whey", variacoes: [
      { variacao: { id: 911, codigo: comSabor.sku + "-1", grade: { Sabor: s1 } } },
      { variacao: { id: 912, codigo: comSabor.sku + "-2", grade: { Sabor: s2.toUpperCase().replace(/[^A-Z0-9]+/g, "") } } }, // "Cookies n' Cream" → "COOKIESNCREAM"
      { variacao: { id: 913, codigo: comSabor.sku + "-3", grade: { Sabor: s3 }, gtin: "7890000000913" } },
    ] } });
    if (metodo === "produto.obter.estoque") { const id = Number(b.get("id")); const x = saldo[id] ?? { s: 0, r: 0 }; return resp({ produto: { id, saldo: x.s, saldoReservado: x.r } }); }
    if (metodo === "lista.atualizacoes.estoque") {
      expect(b.get("dataAlteracao")).toMatch(/^\d\d\/\d\d\/\d{4} \d\d:\d\d:\d\d$/);
      if (!mudouDesde.length) return resp({ status: "Erro", codigo_erro: 20, erros: [{ erro: "A consulta não retornou registros" }] });
      return resp({ pagina: 1, numero_paginas: 1, produtos: mudouDesde.map((id) => ({ produto: { id, saldo: saldo[id].s, saldoReservado: saldo[id].r } })) });
    }
    if (metodo === "produto.atualizar.estoque") {
      if (falhaEnvio === "rede") throw new TypeError("fetch failed");
      if (falhaEnvio === "erro") return resp({ status: "Erro", codigo_erro: 31, erros: [{ erro: "Erro temporário" }] });
      const e = JSON.parse(b.get("estoque")!).estoque; lancados.push(e);
      const x = saldo[e.idProduto]; x.s += e.tipo === "E" ? e.quantidade : -e.quantidade;
      return resp({ registros: [{ registro: { sequencia: 1, status: "OK", id: 5000 + lancados.length } }] });
    }
    throw new Error("método não simulado: " + metodo);
  });
});
afterAll(() => vi.unstubAllGlobals());
const est = async (rot: string | null) => rot == null
  ? (await env.DB.prepare("SELECT estoque FROM produtos WHERE id=?").bind(simples.id).first()).estoque
  : (await env.DB.prepare("SELECT estoque FROM variacoes WHERE produto_id=? AND rotulo=?").bind(comSabor.id, rot).first()).estoque;

describe("estoque do Olist pelo token (API v2)", () => {
  it("data no horário de Brasília", () => {
    expect(dataOlist("2026-12-22T03:05:09.000Z")).toBe("22/12/2026 00:05:09");
  });

  it("para no limite do Olist sem erro e continua depois", async () => {
    limite = true;
    expect(await passoOlistV2(env)).toMatchObject({ espera: true, pronto: false });
    limite = false;
  });

  it("lê tudo em etapas e confere SEM mudar a loja", async () => {
    const antes = [await est(null), await est(s1), await est(s2), await est(s3)];
    let r: any; let voltas = 0;
    do { r = await passoOlistV2(env, 2); voltas++; } while (!r.pronto && voltas < 20);
    expect((await env.DB.prepare("SELECT DISTINCT grade_tipo g FROM olist_itens WHERE tipo='P'").all()).results.map((x: any) => x.g)).toContain("Sabor"); // nome da grade (24/12)
    expect(r.pronto).toBe(true);
    expect(voltas).toBeGreaterThan(1); // de fato em etapas
    const c = await conferirOlistV2(env);
    const m = (rot: string | null) => c.mudancas.find((x: any) => x.id === (rot == null ? simples.id : comSabor.id) && x.rotulo === rot);
    // disponível = saldo - reservado no Olist; sabor casado mesmo com maiúsculas diferentes
    if (antes[0] !== 11) expect(m(null)).toMatchObject({ antes: antes[0], depois: 11 });
    if (antes[1] !== 3) expect(m(s1)).toMatchObject({ depois: 3, codigo: comSabor.sku + "-1" });
    if (antes[2] !== 0) expect(m(s2)).toMatchObject({ depois: 0 });
    expect(c.semPar.some((x: any) => x.id === simples.id || (x.id === comSabor.id && [s1, s2, s3].includes(x.rotulo)))).toBe(false);
    expect(c.semPar.length).toBeGreaterThan(100); // os outros produtos do site não estão no Olist simulado: listados, não zerados
    expect([await est(null), await est(s1), await est(s2), await est(s3)]).toEqual(antes);
    expect(await env.KV.get("dono:estoque")).toBeNull();
  });

  it("pela rota: aplicar exige confirmação; aplicado, a loja mostra na hora e o painel vira o dono", async () => {
    expect((await chamar("POST", "/api/admin/olist2/aplicar", {})).status).toBe(400);
    const sit = await (await chamar("GET", "/api/admin/olist2")).json() as any;
    expect(sit).toMatchObject({ token: true, fase: "pronto", donoEstoque: "outro_projeto" });
    const r = await (await chamar("POST", "/api/admin/olist2/aplicar", { confirmo: true })).json() as any;
    expect(r.primeira).toBe(true);
    expect([await est(null), await est(s1), await est(s2), await est(s3)]).toEqual([11, 3, 0, 9]);
    expect(await env.KV.get("dono:estoque")).toBe("plataforma");
    const ao = await (await worker.fetch(new Request("https://srv/api/estoque"), env)).json() as any;
    expect(ao.ativo).toBe(true);
    expect(ao.p[comSabor.id].v[s1]).toBe(3);
    // SKU do sabor aprendido: da próxima vez casa direto
    expect((await env.DB.prepare("SELECT sku FROM variacoes WHERE produto_id=? AND rotulo=?").bind(comSabor.id, s3).first()).sku).toBe(comSabor.sku + "-3");
    // outros produtos (sem par no Olist) ficaram como estavam
    const outro = dados.produtos.find((p: any) => !p.v?.length && p.st != null && p.id !== simples.id);
    expect((await env.DB.prepare("SELECT estoque FROM produtos WHERE id=?").bind(outro.id).first()).estoque).toBe(outro.st);
  });

  it("depois segue sozinho: só o que mudou no Olist, a cada 5 minutos", async () => {
    chamadas = [];
    saldo[913] = { s: 2, r: 0 }; mudouDesde = [913];
    await cronOlistV2(env);
    expect(chamadas).toContain("lista.atualizacoes.estoque");
    expect(chamadas.filter((m) => m === "produto.obter.estoque").length).toBeGreaterThan(0); // + releitura em rodízio (22/12)
    expect(await est(s3)).toBe(2);
    mudouDesde = [];
    const esperas: Promise<any>[] = [];
    await worker.scheduled!({ cron: "* * * * *", scheduledTime: Date.UTC(2026, 0, 1, 0, 5) } as any, env, { waitUntil: (x: Promise<any>) => esperas.push(x) } as any);
    await Promise.all(esperas);
    expect(await est(s3)).toBe(2);
  });

  // 22/12: nesta conta a lista de "o que mudou" volta sempre vazia; a loja ficou parada desde a 1ª leitura (Black Viper 5 x 4)
  it("releitura em rodízio: pega a mudança mesmo com a lista do Olist vazia; vazio/erro nunca vira zero; trava se tudo zerar", async () => {
    const { releituraOlist, pedirReleitura, situacaoOlistV2 } = await import("../src/olist-v2");
    mudouDesde = []; // a lista do Olist não traz nada
    saldo[912] = { s: 6, r: 0 };
    // a fila (itens de venda recente) vem antes do rodízio, pelo código do pai também
    await pedirReleitura(env, [comSabor.sku]);
    chamadas = [];
    await releituraOlist(env, 3, new Date().toISOString());
    expect(chamadas.length).toBe(3);
    expect(await env.DB.prepare("SELECT saldo FROM olist_itens WHERE olist_id=912").first()).toMatchObject({ saldo: 6 });
    expect(JSON.parse((await env.DB.prepare("SELECT valor FROM estado_sync WHERE chave='olist2:reler'").first() as any).valor)).toEqual([]);
    // 23/12: a lista do que mudou (API v3) entra na fila pelo id do Olist ("#900") e vem antes do rodízio
    saldo[900] = { s: 9, r: 0 };
    await env.DB.prepare("UPDATE olist_itens SET saldo_em=? WHERE olist_id=900").bind(new Date().toISOString()).run();
    await pedirReleitura(env, ["#900"]);
    chamadas = [];
    await releituraOlist(env, 1, new Date().toISOString());
    expect(chamadas).toEqual(["produto.obter.estoque"]);
    expect(await env.DB.prepare("SELECT saldo FROM olist_itens WHERE olist_id=900").first()).toMatchObject({ saldo: 9 });
    // resposta vazia do Olist para um item: o saldo antigo fica (não zera)
    const antes = (await env.DB.prepare("SELECT saldo FROM olist_itens WHERE olist_id=900").first() as any).saldo;
    expect(antes).toBeGreaterThan(0);
    const f0 = globalThis.fetch;
    vi.stubGlobal("fetch", async (u: any, i?: any) => String(u).includes("produto.obter.estoque") ? resp({ status: "Erro", codigo_erro: 20, erros: [{ erro: "A consulta não retornou registros" }] }) : f0(u, i));
    await env.DB.prepare("UPDATE olist_itens SET saldo_em='2000-01-01T00:00:00Z' WHERE olist_id=900").run();
    await releituraOlist(env, 1, new Date().toISOString());
    expect((await env.DB.prepare("SELECT saldo FROM olist_itens WHERE olist_id=900").first() as any).saldo).toBe(antes);
    // todos os itens com saldo vindo zerados de uma vez: não grava e avisa
    vi.stubGlobal("fetch", async (u: any, i?: any) => { if (String(u).includes("produto.obter.estoque")) { const id = Number(new URLSearchParams(i.body).get("id")); return resp({ produto: { id, saldo: 0, saldoReservado: 0 } }); } return f0(u, i); });
    for (const id of [900, 911, 913, 914, 915]) await env.DB.prepare("INSERT INTO olist_itens (olist_id, codigo, tipo, saldo, reservado, saldo_em, lido_em) VALUES (?,?,'N',7,0,'2000-01-01T00:00:00Z','x') ON CONFLICT(olist_id) DO UPDATE SET saldo=7, saldo_em='2000-01-01T00:00:00Z'").bind(id, "T" + id).run();
    const r = await releituraOlist(env, 5, new Date().toISOString());
    expect(r.parar).toBe(true);
    expect((await env.DB.prepare("SELECT COUNT(*) n FROM olist_itens WHERE saldo=7").first() as any).n).toBe(5);
    expect((await situacaoOlistV2(env)).erro).toMatch(/zerados/);
    vi.stubGlobal("fetch", f0);
    await env.DB.prepare("DELETE FROM estado_sync WHERE chave='olist2:erro'").run();
    // o alerta acende quando o saldo lido há mais tempo passa de 1 hora (a volta completa leva ~38 min) (a leitura "rodava" sem trazer nada)
    expect((await situacaoOlistV2(env)).erro).toMatch(/sem reler desde \d\d:\d\d/);
    await env.DB.prepare("UPDATE olist_itens SET saldo_em=? WHERE saldo_em='2000-01-01T00:00:00Z'").bind(new Date(Date.now() - 61 * 60_000).toISOString()).run();
    expect((await situacaoOlistV2(env)).erro).toMatch(/sem reler desde/); // 61 min: já acende
    await env.DB.prepare("UPDATE olist_itens SET saldo_em=? WHERE saldo_em < ?").bind(new Date(Date.now() - 50 * 60_000).toISOString(), new Date(Date.now() - 55 * 60_000).toISOString()).run();
    expect((await situacaoOlistV2(env)).erro ?? null).toBeNull(); // 50 min: dentro da volta normal
    await env.DB.prepare("DELETE FROM olist_itens WHERE olist_id IN (914, 915)").run();
    for (const [id, x] of Object.entries(saldo)) await env.DB.prepare("UPDATE olist_itens SET saldo=?, reservado=?, saldo_em=? WHERE olist_id=?").bind(x.s, x.r, new Date().toISOString(), Number(id)).run();
    expect((await situacaoOlistV2(env)).erro ?? null).toBeNull();
  });

  it("ajuste manual no painel é recusado (seria desfeito na próxima leitura); \"só no site\" continua valendo", async () => {
    const r1 = await chamar("POST", "/api/admin/estoque", { produtoId: simples.id, modo: "E", quantidade: 1, motivo: "teste" });
    expect(r1.status).toBe(409);
    expect(((await r1.json()) as any).erro).toMatch(/vem do Olist/);
    const r2 = await chamar("POST", "/api/admin/estoque", { produtoId: simples.id, modo: "E", quantidade: 1, motivo: "teste", soSite: true });
    expect(r2.status).toBe(200);
    expect(await est(null)).toBe(12);
    // e a próxima leitura do Olist mantém o "só no site" por cima
    saldo[900] = { s: 11, r: 0 }; mudouDesde = [900];
    await cronOlistV2(env);
    expect(await est(null)).toBe(12);
  });
  it("tempo real: aviso do Olist com o segredo dispara a leitura na hora; sem o segredo é recusado", async () => {
    const { url } = await (await chamar("GET", "/api/admin/olist2/aviso")).json() as any;
    expect(url).toMatch(/^https:\/\/srv\/api\/olist\/estoque\/[\w-]{20,}$/);
    const aviso = (u: string, corpo: unknown) => worker.fetch(new Request(u, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(corpo) }), env);
    // segredo errado: recusado e nada lido
    chamadas = [];
    expect((await aviso("https://srv/api/olist/estoque/" + "x".repeat(32), {})).status).toBe(401);
    expect(chamadas).toEqual([]);
    // o conteúdo do aviso não é usado (pode ser falso): vale o que o Olist responde na leitura
    saldo[911] = { s: 8, r: 0 }; mudouDesde = [911];
    const r = await aviso(url, { evento: "atualizacao_estoque", produtos: [{ id: 911, saldo: 999 }] });
    expect(r.status).toBe(200);
    expect(await r.json()).toEqual({ status: "processado" });
    expect(chamadas).toContain("lista.atualizacoes.estoque");
    expect(await est(s1)).toBe(8);
    expect(((await (await chamar("GET", "/api/admin/olist2")).json()) as any).avisoEm).toBeTruthy();
  });

  it("painel -> Olist: desligado não manda nada; em teste só o código escolhido; erro tenta de novo; sem resposta não duplica", async () => {
    const cod = comSabor.sku + "-1";
    // desligado (padrão): recusa como antes e não chama o Olist
    chamadas = [];
    expect((await chamar("POST", "/api/admin/estoque", { produtoId: comSabor.id, rotulo: s1, modo: "E", quantidade: 1, motivo: "t" })).status).toBe(409);
    expect(chamadas).not.toContain("produto.atualizar.estoque");
    // teste com 1 código: só ele vai; outro sabor continua recusado
    env.OLIST_ESCRITA = "teste";
    expect((await (await chamar("POST", "/api/admin/olist2/escrita", { codigos: [cod.toLowerCase()] })).json() as any).teste).toEqual([cod.toUpperCase()]);
    expect((await chamar("POST", "/api/admin/estoque", { produtoId: comSabor.id, rotulo: s3, modo: "E", quantidade: 1, motivo: "t" })).status).toBe(409);
    const antes = await est(s1);
    const r = await (await chamar("POST", "/api/admin/estoque", { produtoId: comSabor.id, rotulo: s1, modo: "S", quantidade: 2, motivo: "quebra" })).json() as any;
    expect(r).toMatchObject({ antes, depois: antes - 2, olist: "enviado" });
    expect(lancados).toEqual([expect.objectContaining({ idProduto: 911, tipo: "S", quantidade: 2 })]);
    // a leitura seguinte do Olist não desfaz nem dobra
    mudouDesde = [911]; await cronOlistV2(env);
    expect(await est(s1)).toBe(antes - 2);
    // Olist responde erro claro: nada gravado; a loja já mostra o novo número e o próximo minuto reenvia uma vez só
    falhaEnvio = "erro";
    const r2 = await (await chamar("POST", "/api/admin/estoque", { produtoId: comSabor.id, rotulo: s1, modo: "E", quantidade: 1, motivo: "t" })).json() as any;
    expect(r2.olist).toMatch(/erro/);
    mudouDesde = []; await cronOlistV2(env);
    expect(await est(s1)).toBe(antes - 1);
    falhaEnvio = "";
    await env.DB.prepare("DELETE FROM estado_sync WHERE chave='olist2:espera'").run(); await env.KV.delete("olist2:espera"); // o teste do limite deixou "espera"
    const esperas: Promise<any>[] = [];
    await worker.scheduled!({ cron: "* * * * *", scheduledTime: Date.UTC(2026, 0, 1, 0, 6) } as any, env, { waitUntil: (x: Promise<any>) => esperas.push(x) } as any);
    await Promise.all(esperas);
    expect(lancados.length).toBe(2);
    await worker.scheduled!({ cron: "* * * * *", scheduledTime: Date.UTC(2026, 0, 1, 0, 7) } as any, env, { waitUntil: (x: Promise<any>) => esperas.push(x) } as any);
    await Promise.all(esperas);
    expect(lancados.length).toBe(2);
    // sem resposta: fica "incerto", não reenvia sozinho
    falhaEnvio = "rede";
    const r3 = await (await chamar("POST", "/api/admin/estoque", { produtoId: comSabor.id, rotulo: s1, modo: "E", quantidade: 1, motivo: "t" })).json() as any;
    expect(r3.olist).toMatch(/erro/);
    falhaEnvio = "";
    await worker.scheduled!({ cron: "* * * * *", scheduledTime: Date.UTC(2026, 0, 1, 0, 8) } as any, env, { waitUntil: (x: Promise<any>) => esperas.push(x) } as any);
    await Promise.all(esperas);
    expect(lancados.length).toBe(2);
    expect((await (await chamar("GET", "/api/admin/estoque/incertos")).json() as any).itens.length).toBe(1);
    env.OLIST_ESCRITA = "desligado";
  });

  it("código de barras e SKU do filho vêm do Olist (só leitura) e não mudam a loja", async () => {
    const { passoComplementoOlist, codigosDoOlist } = await import("../src/olist-v2");
    const { exportar } = await import("../src/catalogo");
    const antes = await exportar(env), gravacoes = chamadas.filter((c) => /atualizar/.test(c)).length;
    let n = 0; for (let i = 0; i < 20 && (await passoComplementoOlist(env, 5)) > 0; i++) n++;
    const it = (id: number) => env.DB.prepare("SELECT gtin, categoria, custo FROM olist_itens WHERE olist_id=?").bind(id).first();
    expect(await it(900)).toMatchObject({ gtin: "7890000000900", categoria: "Suplementos >> Creatina", custo: 5000 });
    expect((await it(910) as any).categoria).toBe("Suplementos >> Whey");
    expect((await it(913) as any).gtin).toBe("7890000000913");
    await codigosDoOlist(env);
    expect((await env.DB.prepare("SELECT ean FROM produtos WHERE id=?").bind(simples.id).first() as any).ean).toBe("7890000000900");
    const v = await env.DB.prepare("SELECT ean, sku FROM variacoes WHERE produto_id=? AND rotulo=?").bind(comSabor.id, s3).first() as any;
    expect(v).toMatchObject({ ean: "7890000000913", sku: comSabor.sku + "-3" });
    expect(chamadas.filter((c) => /atualizar/.test(c)).length).toBe(gravacoes); // só leitura: nada gravado no Olist
    // publicar depois disso não muda categoria, nome, preço, estoque, filtro ou link da loja (categoria do Olist fica só no painel)
    const depois = await exportar(env);
    const vis = (d: any) => JSON.stringify(d.produtos.map((p: any) => [p.id, p.sku, p.n, p.c, p.b, p.pr, p.pp, p.st, p.at, (p.v ?? []).map((v: any) => [v.l, v.st, v.pr])]));
    expect(vis(depois)).toBe(vis(antes));
    expect(JSON.stringify(depois.config)).toBe(JSON.stringify(antes.config));
    expect(JSON.stringify(depois)).not.toContain("Suplementos >>");
    expect(JSON.stringify(depois)).not.toContain("7890000000913");
  });

  it("código trocado no Olist depois da 1ª leitura chega ao painel (antes: nunca) e resposta sem código não apaga", async () => {
    const { passoComplementoOlist, codigosDoOlist } = await import("../src/olist-v2");
    const { Est } = await import("../src/estado-sync") as any;
    const ean = async () => (await env.DB.prepare("SELECT ean FROM produtos WHERE id=?").bind(simples.id).first() as any).ean;
    const rodar = async () => { for (let i = 0; i < 20 && (await passoComplementoOlist(env, 5)) > 0; i++); await codigosDoOlist(env); };
    gtin900 = "7891000100103";
    await rodar(); expect(await ean()).toBe("7890000000900"); // menos de 1 hora: não pesquisa de novo
    await Est.put(env, "olist2:extraEm", new Date(Date.now() - 2 * 3600_000).toISOString());
    await rodar(); expect(await ean()).toBe("7891000100103");
    gtin900 = "";
    await Est.put(env, "olist2:extraEm", new Date(Date.now() - 2 * 3600_000).toISOString());
    await rodar(); expect(await ean()).toBe("7891000100103");
  });

  it("código cadastrado no painel: grava por cima do Olist, recusa errado e repetido, vazio volta ao do Olist, loja não muda", async () => {
    const { exportar } = await import("../src/catalogo");
    const antes = JSON.stringify(await exportar(env));
    const put = async (id: number, codigos: any) => { const r = await chamar("PUT", `/api/admin/produtos/${id}/codigos`, { codigos }); return { s: r.status, ...(await r.json() as any) }; };
    const visto = async (id: number, r?: string) => { const p = (await (await chamar("GET", "/api/admin/produtos?completo=1")).json() as any).itens.find((x: any) => x.id === id); return r ? p.variacoes.find((v: any) => v.rotulo === r).ean : p.ean; };
    expect((await put(comSabor.id, { [s1]: "7891000100104" })).s).toBe(400); // verificador errado
    expect((await put(comSabor.id, { [s1]: "7891000100103" })).s).toBe(409); // já é de outro produto
    expect((await put(comSabor.id, { [s1]: "0680193736445" })).s).toBe(200);
    expect((await put(comSabor.id, { [s2]: "680193736445" })).s).toBe(409); // o mesmo código sem o zero da frente
    expect(await visto(comSabor.id, s1)).toBe("0680193736445");
    const { codigosDoOlist } = await import("../src/olist-v2"); await codigosDoOlist(env);
    expect(await visto(comSabor.id, s1)).toBe("0680193736445"); // a releitura do Olist não desfaz
    await put(comSabor.id, { [s1]: "" });
    expect(await visto(comSabor.id, s1)).toBe("7890000000911");
    expect(JSON.stringify(await exportar(env))).toBe(antes);
  });
});
