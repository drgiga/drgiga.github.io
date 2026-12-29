// Só para o workflow "Servidor (conferir grupos de clientes)": abre o PAINEL DE VERDADE com uma cópia do banco e conta cada
// grupo da aba Clientes; depois explica quem está em "Nunca compraram". O registro é público: aqui só saem CONTAGENS.
import { it, expect, vi } from "vitest";
import { createRequire } from "node:module";
import { readFileSync, existsSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { ambiente } from "../testes/ambiente";
import worker from "../src/index";
import { clientesDoOlist } from "../src/olist-v2-clientes";
import { clientesCompletos } from "../src/financeiro";

const DIR = process.env.GRUPOS!, PUB = resolve(__dirname, "../publico"), BASE = "https://painel.teste";
const { chromium } = createRequire(import.meta.url)("playwright");
const linhas: string[] = [], diz = (...x: unknown[]) => { linhas.push(x.map((v) => (typeof v === "string" ? v : JSON.stringify(v))).join(" ")); writeFileSync(DIR + "/contagens.txt", linhas.join("\n") + "\n"); };
const ler = (t: string): any[] => (existsSync(`${DIR}/${t}.json`) ? JSON.parse(readFileSync(`${DIR}/${t}.json`, "utf8")) : []);
const nm = (s: unknown) => String(s ?? "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
const dig = (s: unknown) => String(s ?? "").replace(/\D/g, ""), f8 = (s: unknown) => { const d = dig(s); return d.length >= 8 ? d.slice(-8) : ""; };
const conta = (l: any[], f: (x: any) => string) => { const o: Record<string, number> = {}; for (const x of l) { const k = f(x); o[k] = (o[k] ?? 0) + 1; } return o; };

it("grupos da aba Clientes", async () => {
  const { env, fim } = await ambiente({ SETUP_TOKEN: "codigo-de-instalacao-teste", OLIST_TOKEN: "x" });
  await env.DB.prepare("PRAGMA foreign_keys=OFF").run();
  for (const t of ["config", "produtos", "variacoes", "clientes", "pedidos", "pedido_itens", "painel_estado", "olist_contatos", "olist_pedidos", "olist_pedido_origem"]) {
    const l = ler(t); if (!l.length) continue;
    const cols = new Set((await env.DB.prepare(`PRAGMA table_info(${t})`).all()).results.map((c: any) => c.name)), k = Object.keys(l[0]).filter((c) => cols.has(c));
    const st = l.map((x) => env.DB.prepare(`INSERT OR REPLACE INTO ${t} (${k.map((c) => `"${c}"`).join(",")}) VALUES (${k.map(() => "?").join(",")})`).bind(...k.map((c) => x[c])));
    try { for (let i = 0; i < st.length; i += 80) await env.DB.batch(["PRAGMA defer_foreign_keys=ON"].map((s) => env.DB.prepare(s)).concat(st.slice(i, i + 80))); } catch { diz("não deu para copiar inteira a tabela", t); }
  }
  // ---- os grupos como o painel mostra
  await worker.fetch(new Request(BASE + "/api/admin/instalar", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ setup: "codigo-de-instalacao-teste", nome: "Dono", email: "dono@exemplo.com", senha: "Senha-forte-123" }) }), env);
  const e = await worker.fetch(new Request(BASE + "/api/admin/entrar", { method: "POST", headers: { "Content-Type": "application/json", Origin: BASE }, body: JSON.stringify({ email: "dono@exemplo.com", senha: "Senha-forte-123" }) }), env);
  const cookie = e.headers.get("set-cookie")!.split(";")[0];
  const nav = await chromium.launch(), ctx = await nav.newContext({ viewport: { width: 390, height: 844 } }), p = await ctx.newPage();
  await ctx.addCookies([{ name: cookie.split("=")[0], value: cookie.slice(cookie.indexOf("=") + 1), url: BASE }]);
  await ctx.route("**/*", async (rt: any) => {
    const q = rt.request(), u = new URL(q.url());
    if (u.origin !== BASE) return rt.fulfill({ status: 404, body: "" });
    if (u.pathname.startsWith("/painel/")) { const f = resolve(PUB, "." + (u.pathname.endsWith("/") ? u.pathname + "index.html" : u.pathname)); return existsSync(f) ? rt.fulfill({ status: 200, body: f.endsWith("index.html") ? readFileSync(f, "utf8").replace(/window\.__painel ?= ?\{/, "window.__ver=(x)=>eval(x);$&") : readFileSync(f), contentType: f.endsWith(".js") ? "application/javascript" : "text/html" }) : rt.fulfill({ status: 404, body: "" }); }
    const r = await worker.fetch(new Request(q.url(), { method: q.method(), headers: { ...q.headers(), Cookie: cookie }, body: q.postData() ?? undefined }), env);
    await rt.fulfill({ status: r.status, headers: Object.fromEntries(r.headers), body: Buffer.from(await r.arrayBuffer()) });
  });
  const completos = await clientesCompletos(env), n = completos.itens.length;
  if (!ler("produtos").length) await ctx.addInitScript("window.__semProd=1"); // cópia de mentira, sem catálogo
  await p.goto(BASE + "/painel/");
  await p.waitForFunction((n: number) => (window as any).__painel?.S.cl?.length + ((window as any).__painel?.S.clMkt?.length ?? 0) === n && ((window as any).__semProd || (window as any).__painel.S.produtos.some((x: any) => x.real)), n, { timeout: 30_000 });
  await p.waitForTimeout(1500);
  const g = await p.evaluate((x: string) => (window as any).__ver(x), "(()=>{const o={};for(const k of Object.keys(CLM).filter(k=>k!='mkt'))o[CLM[k][0]]=S.cl.filter(CLM[k][3]).length;for(const s of SEG)o['Saúde: '+s[1]]=S.cl.filter(c=>rfmSeg(c)==s[0]).length;o['Produto acabando']=recLista().length;o['Podem receber mensagem']=S.cl.filter(podeMsg).length;o['Nunca compraram e podem receber']=S.cl.filter(c=>!c.ped&&podeMsg(c)).length;o['Só marketplace']=S.cl.filter(c=>c.soMkt).length+(S.clMkt||[]).length;for(const [n,m] of [['Só Byopure','Byopure']]){const q=v=>S.cl.filter(c=>clSoMarca(c,m)==v),sub=c=>c.compras.some(x=>!x.m&&/crazyness|dowmith/i.test(x.n+' '+((clIx().p(x.sku)||{}).n||'')));o[n]=q('sim').length;o[n+': levaram algum item Crazyness ou Dowmith']=q('sim').filter(sub).length;o[n+': com item sem marca identificada (fora)']=q('duvida').length;o[n+': podem receber']=q('sim').filter(podeMsg).length}o['Tem a lista Academias e times']=(S.clListas||[]).filter(l=>norm(l.nome).trim()=='academias e times').length;o['Tem a lista Só Byopure']=(S.clListas||[]).filter(l=>l.id=='lbyo').length;for(const l of S.clListas||[])o['Lista sua '+(S.clListas.indexOf(l)+1)]=S.cl.filter(clModoDef('l:'+l.id)[3]).length;return o})()");
  diz("== GRUPOS COMO O PAINEL MOSTRA"); for (const [k, v] of Object.entries(g as any)) diz(k + ":", v);
  await nav.close();

  // ---- por que cada um está em "Nunca compraram"
  const peds = ler("olist_pedidos"), val = peds.filter((x) => !/cancel/i.test(x.situacao ?? ""));
  const semId = (x: any) => !dig(x.cliente_doc) && !x.cliente_codigo && !f8(x.cliente_fone) && !String(x.cliente_email ?? "").trim();
  const org = new Map(ler("olist_pedido_origem").map((x) => [x.olist_id, x]));
  diz("== PEDIDOS DO OLIST:", { total: peds.length, validos: val.length, semItensLidos: val.filter((x) => x.itens_ok !== 1).length, semNenhumDado: val.filter(semId).length, primeiro: peds.map((x) => x.data).sort()[0] });
  const dono = new Map<number, any>(); for (const c of await clientesDoOlist(env)) for (const x of c.pedidos) dono.set(x.id, c);
  const fora = val.filter((x) => !dono.has(x.olist_id));
  diz("pedidos que não entram em ninguém:", fora.length, "| nomes diferentes:", new Set(fora.map((x) => nm(x.nome))).size, "| consumidor final ou sem nome:", fora.filter((x) => !nm(x.nome) || /^consumidor/.test(nm(x.nome))).length);
  diz("  por ano:", conta(fora, (x) => String(x.data).slice(0, 4)), "por origem (1 PDV, 0 pedido):", conta(fora, (x) => String(org.get(x.olist_id)?.origem ?? "não lida")), "itens lidos:", conta(fora, (x) => String(x.itens_ok)));
  diz("  dados que vieram:", conta(val, (x) => [dig(x.cliente_doc) && "cpf", x.cliente_codigo && "codigo", f8(x.cliente_fone) && "fone", x.cliente_email && "email"].filter(Boolean).join("+") || "nada"));
  diz("  situação:", conta(peds, (x) => String(x.situacao)), "sabe de qual cadastro é:", val.filter((x) => org.get(x.olist_id)?.contato_id).length);
  const cs = ler("olist_contatos"), ct = new Map(cs.map((c) => [c.olist_id, c]));
  const nunca = completos.itens.filter((c: any) => !c.pedidos.length && ct.has(c.idOlist ?? c.id)).map((c: any) => ct.get(c.idOlist ?? c.id));
  const nomeado = fora.filter((x) => nm(x.nome) && !/^consumidor/.test(nm(x.nome)));
  const paraOnde = (x: any) => { const i = org.get(x.olist_id)?.contato_id, c = ct.get(i); return !i ? "sem número de cadastro" : !c ? "cadastro que não temos" : /^E/.test(c.situacao ?? "") ? "cadastro excluído (situação E)" : /^consumidor/.test(nm(c.nome)) ? "cadastro Consumidor final" : "cadastro existe aqui"; };
  diz("fora e com nome de gente, por destino:", conta(nomeado, paraOnde), "nomes diferentes:", Object.fromEntries(Object.keys(conta(nomeado, paraOnde)).map((k) => [k, new Set(nomeado.filter((x) => paraOnde(x) === k).map((x) => nm(x.nome))).size])));
  diz("  esse nome existe em outro cadastro:", conta(nomeado, (x) => (cs.some((c) => nm(c.nome) === nm(x.nome)) ? "sim" : "não")), "palavras:", conta(nomeado, (x) => (/balcao|cliente|loja|avulso|diversos|venda|giga|teste/.test(nm(x.nome)) ? "genérico" : nm(x.nome).split(" ").length + " palavra(s)")));
  const porNome = new Map<string, any[]>(); for (const x of val) { const k = nm(x.nome); if (k) (porNome.get(k) ?? porNome.set(k, []).get(k)!).push(x); }
  const cancel = new Set(peds.filter((x) => /cancel/i.test(x.situacao ?? "")).map((x) => nm(x.nome)));
  const nomesCt = conta(cs, (c) => nm(c.nome));
  const causa = (c: any) => {
    const l = porNome.get(nm(c.nome)) ?? [];
    if (!l.length) return cancel.has(nm(c.nome)) ? "só tem pedido cancelado com esse nome" : "nenhum pedido com esse nome";
    const u = nomesCt[nm(c.nome)] > 1 ? " (nome repetido em mais de um cadastro)" : "";
    if (l.some((x) => !dono.has(x.olist_id))) return "tem pedido com esse nome que não entrou em ninguém" + u;
    const d = l.map((x) => dono.get(x.olist_id));
    return (d.some((y) => !ct.has(y.id)) ? "o pedido virou uma ficha separada" : "o pedido está em outro cadastro") + u;
  };
  diz("== NUNCA COMPRARAM (vindos do Olist):", nunca.length); for (const [k, v] of Object.entries(conta(nunca, causa)).sort((a, b) => b[1] - a[1])) diz(" ", v, k);
  diz("  tipo:", conta(nunca, (c) => String(c.tipo)), "código:", conta(nunca, (c) => (c.codigo ? "tem" : "não tem")), "cpf:", conta(nunca, (c) => (dig(c.cpf_cnpj) ? "tem" : "não tem")), "celular:", conta(nunca, (c) => (f8(c.celular || c.fone) ? "tem" : "não tem")));
  diz("  cadastrado em:", conta(nunca, (c) => String(c.criado ?? "sem data").slice(0, 4)), "vendedor:", conta(nunca, (c) => (c.vendedor ? "tem" : "não tem")), "ficha lida:", conta(nunca, (c) => String(c.detalhe_ok)));
  diz("todos os cadastros, código:", conta(cs, (c) => (c.codigo ? "tem" : "não tem")), "situação:", conta(cs, (c) => String(c.situacao)), "total:", cs.length);
  const todos = completos.itens; diz("fichas separadas (pedido sem cadastro achado):", todos.filter((c: any) => c.olist && c.olist.codigo === undefined).length);
  // para a amostra no Olist (fica só nesta máquina)
  const cada = (l: any[], q: number) => l.filter((_, i) => i % Math.max(1, Math.floor(l.length / q)) === 0).slice(0, q);
  writeFileSync(DIR + "/amostra.json", JSON.stringify({ contatos: cada(nunca, 24).map((c: any) => ({ id: c.olist_id, nome: c.nome, causa: causa(c) })), pedidos: cada(fora, 12).map((x) => x.olist_id),
    // cadastros que têm venda e não existem na nossa cópia
    fora: Object.entries(conta(nomeado.filter((x) => !ct.has(org.get(x.olist_id)?.contato_id)), (x) => String(org.get(x.olist_id)?.contato_id))).sort((x, y) => y[1] - x[1]).slice(0, 32).map(([id, vendas]) => {
      const l = nomeado.filter((x) => String(org.get(x.olist_id)?.contato_id) === id);
      return { id, vendas, valor: l.reduce((t, x) => t + (x.valor ?? 0), 0), ultima: l.map((x) => String(x.data)).sort().at(-1)!.slice(0, 7), nome: l[0].nome, outro: cs.filter((c) => nm(c.nome) === nm(l[0].nome)).length };
    }) }));
  await fim(); vi.unstubAllGlobals();
  expect(n).toBeGreaterThan(0);
}, 300_000);
