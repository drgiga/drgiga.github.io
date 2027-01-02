import { Est } from "./estado-sync";
// Estoque do Olist pela API v2 (token de Configurações > Geral > Token API), 22/12.
// Por quê: o aplicativo da API v3 não pôde ser criado (erro do Olist), e o Fernando quer o estoque chegando sozinho.
// O nosso código SÓ LÊ com este token (o token em si dá acesso total à conta: nunca no código, só segredo OLIST_TOKEN).
//
// Leitura em etapas pequenas (o plano grátis da Cloudflare limita chamadas externas por execução e o Olist limita
// por minuto): 1) lista de produtos ativos; 2) variações de cada produto "pai" (para casar sabor do site com o do Olist);
// 3) saldo de cada item; depois, só o que mudou (lista.atualizacoes.estoque). Fica tudo na tabela olist_itens.
// A loja só muda em aplicarOlistV2: o Fernando confere a lista antes (ou liga o automático depois da 1ª vez).
import { nomeDaGrade } from "./tipo-variacao";
import type { Env, Raw } from "./tipos";
import { agora, auditar, ErroUsuario, iguaisSeguro, tokenAleatorio } from "./util";
import { pendentesPorItem } from "./estoque";
import { acabados, soltarAcabados } from "./trocar-sabor";

const BASE = "https://api.tiny.com.br/api2/";
const POR_EXECUCAO = 25; // chamadas ao Olist por execução (Cloudflare grátis: 50 externas)

export class OlistLimite extends Error {}
/** Gravação sem resposta clara: pode ter gravado no Olist. Não reenviar sozinho (duplicaria). */
export class OlistIncertoV2 extends Error {}
const GRAVA = new Set(["produto.atualizar.estoque"]);
let limiteVisto = 0;
/** Limite por minuto do plano (cabeçalho x-limit-api do Olist), guardado no KV; 0 = ainda não visto. */
export async function limiteOlist(env: Env) {
  if (limiteVisto) { await Est.put(env, "olist2:limite", String(limiteVisto)); return limiteVisto; }
  return Number((await Est.get(env, "olist2:limite")) ?? 0);
}

export async function v2(env: Env, metodo: string, params: Record<string, string | number> = {}): Promise<Raw> {
  if (!env.OLIST_TOKEN) throw new ErroUsuario("Falta o token do Olist (segredo OLIST_TOKEN no GitHub).", 409);
  const corpo = new URLSearchParams({ token: env.OLIST_TOKEN, formato: "json" });
  for (const [k, v] of Object.entries(params)) corpo.set(k, String(v));
  let r: Response;
  try { r = await fetch(BASE + metodo + ".php", { method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" }, body: corpo.toString() }); }
  catch (e) { if (GRAVA.has(metodo)) throw new OlistIncertoV2(`Olist ${metodo}: sem resposta (${String(e).slice(0, 100)})`); throw e; }
  const lim = Number(r.headers?.get?.("x-limit-api")); if (lim > 0) limiteVisto = lim; // limite por minuto do plano
  if (r.status === 429) { await Est.put(env, "olist2:espera", agora()); throw new OlistLimite("limite de consultas do Olist"); }
  const out: Raw = await r.json().catch(() => null);
  const ret = out?.retorno;
  if (!r.ok || !ret) { if (GRAVA.has(metodo)) throw new OlistIncertoV2(`Olist ${metodo} → ${r.status} (pode ter gravado)`); throw new Error(`Olist v2 ${metodo} → ${r.status}`); }
  if (ret.status === "Erro") {
    const cod = Number(ret.codigo_erro);
    const msg = (ret.erros ?? []).map((e: Raw) => e?.erro ?? e).join("; ").slice(0, 200);
    if (cod === 6 || /excedid|bloquead/i.test(msg)) { await Est.put(env, "olist2:espera", agora()); throw new OlistLimite(msg || "limite de consultas do Olist"); }
    if (cod === 20) return { ...ret, vazio: true }; // a consulta não retornou registros
    if (cod === 2) throw new ErroUsuario("O Olist recusou o token (token inválido ou removido).", 409);
    throw new Error(`Olist v2 ${metodo}: ${msg || "erro " + cod}`);
  }
  return ret;
}

/** Data no formato do Olist, no horário de Brasília (UTC-3). */
export function dataOlist(iso: string) {
  const d = new Date(Date.parse(iso) - 3 * 3600_000);
  const p = (n: number) => String(n).padStart(2, "0");
  return `${p(d.getUTCDate())}/${p(d.getUTCMonth() + 1)}/${d.getUTCFullYear()} ${p(d.getUTCHours())}:${p(d.getUTCMinutes())}:${p(d.getUTCSeconds())}`;
}

/**
 * Uma página de uma pesquisa do Olist que pede o campo "pesquisa" (produtos, contatos). Tenta com ele vazio (traz tudo);
 * se o Olist recusar, passa a pesquisar letra por letra (repete registros; o banco guarda uma vez só).
 * Guarda no KV onde parou. Devolve os registros da página e se acabou.
 */
const LETRAS = "abcdefghijklmnopqrstuvwxyz0123456789";
export async function paginaPesquisa(env: Env, metodo: string, chave: string, extra: Record<string, string> = {}) {
  const modo = (await Est.get(env, chave + ":modo")) ?? "tudo";
  const pagina = Number((await Est.get(env, chave + ":pagina")) ?? "1");
  const letra = Number((await Est.get(env, chave + ":letra")) ?? "0");
  let r: Raw;
  try { r = await v2(env, metodo, { ...extra, pesquisa: modo === "tudo" ? "" : LETRAS[letra], pagina }); }
  catch (e) {
    if (modo === "tudo" && pagina === 1 && !(e instanceof OlistLimite) && !(e instanceof ErroUsuario)) { await Est.put(env, chave + ":modo", "letras"); return { itens: [] as Raw[], fim: false }; }
    throw e;
  }
  const ultima = r.vazio || pagina >= Number(r.numero_paginas ?? 1);
  let fim = false;
  if (!ultima) await Est.put(env, chave + ":pagina", String(pagina + 1));
  else if (modo === "letras" && letra + 1 < LETRAS.length) { await Est.put(env, chave + ":pagina", "1"); await Est.put(env, chave + ":letra", String(letra + 1)); }
  else { fim = true; await Promise.all([Est.delete(env, chave + ":pagina"), Est.delete(env, chave + ":letra")]); }
  return { itens: (r.vazio ? [] : r[metodo.startsWith("produtos") ? "produtos" : "contatos"] ?? []) as Raw[], fim };
}

const limpaGtin = (g: unknown) => { const x = String(g ?? "").replace(/\D/g, ""); return x.length >= 8 ? x : null; };
const centavos = (v: unknown) => { const n = Number(String(v ?? "").replace(",", ".")); return Number.isFinite(n) && n > 0 ? Math.round(n * 100) : null; };
/** Código de barras, preço e custo que a pesquisa de produtos já traz (não muda tipo nem saldo). */
function extrasDaPesquisa(env: Env, p: Raw) {
  return env.DB.prepare("UPDATE olist_itens SET gtin=COALESCE(?, gtin), preco=COALESCE(?, preco), custo=COALESCE(?, custo), custo_medio=COALESCE(?, custo_medio) WHERE olist_id=?")
    .bind(limpaGtin(p.gtin), centavos(p.preco), centavos(p.preco_custo), centavos(p.preco_custo_medio), Number(p.id));
}

/** Uma página da releitura de preço, custo e código de barras; false = a volta já está completa. */
async function lerPaginaProdutos(env: Env) {
  if ((await Est.get(env, "olist2:extra")) === "feito") return false;
  const r = await paginaPesquisa(env, "produtos.pesquisa", "olist2:extraLista", { situacao: "A" });
  const st = r.itens.filter((x) => x?.produto?.id).map(({ produto: p }) => extrasDaPesquisa(env, p));
  if (st.length) await env.DB.batch(st);
  if (r.fim) { await Est.put(env, "olist2:extra", "feito"); await Est.put(env, "olist2:extraEm", agora()); }
  return true;
}
/** Só essas páginas, a pedido da tela "Trazer preços do Olist". No limite do Olist, para e avisa. */
export async function lerPaginasProdutos(env: Env, max: number) {
  try { for (let i = 0; i < max; i++) if (!(await lerPaginaProdutos(env))) break; return { espera: false }; }
  catch (e) { if (e instanceof OlistLimite) return { espera: true }; throw e; }
}

/**
 * Complemento (22/12, só leitura): código de barras, custo e categoria de TODOS os itens, inclusive os já lidos antes disso.
 * 1) a pesquisa de produtos de novo (poucas páginas: traz gtin/preço/custo de pais, filhos e simples);
 * 2) produto.obter de cada pai/simples ainda sem categoria (traz a categoria do Olist e o gtin dos filhos).
 * 23/12: não é mais uma vez só. Código cadastrado ou corrigido no Olist depois da 1ª leitura nunca chegava ao painel. Agora a
 * pesquisa volta a cada hora (código novo ou trocado) e cada produto é aberto de novo uma vez por dia (código dos sabores e categoria). Resposta sem código nunca apaga o que já tinha.
 * Usa só o que sobra do limite depois do estoque; os clientes ficam com o resto.
 */
export async function passoComplementoOlist(env: Env, max: number) {
  let chamadas = 0;
  if ((await Est.get(env, "olist2:fase")) !== "pronto") return 0;
  const feitoEm = Date.parse((await Est.get(env, "olist2:extraEm")) ?? "") || 0, voltaEm = Date.parse((await Est.get(env, "olist2:catVolta")) ?? "") || 0;
  if (Date.now() - feitoEm > 3600_000 && (await Est.get(env, "olist2:extra")) === "feito") await Est.delete(env, "olist2:extra");
  if (Date.now() - voltaEm > 24 * 3600_000 && !(await env.DB.prepare("SELECT 1 FROM olist_itens WHERE tipo IN ('N','P') AND cat_ok=0 LIMIT 1").first())) {
    await env.DB.prepare("UPDATE olist_itens SET cat_ok=0 WHERE tipo IN ('N','P')").run();
    await Est.put(env, "olist2:catVolta", agora());
  }
  while (chamadas < max) {
    if (await lerPaginaProdutos(env)) { chamadas++; continue; }
    const it = await env.DB.prepare("SELECT olist_id FROM olist_itens WHERE tipo IN ('N','P') AND cat_ok=0 LIMIT 1").first<Raw>();
    if (!it) break;
    const r = await v2(env, "produto.obter", { id: it.olist_id }); chamadas++;
    const p = r.produto ?? {};
    const st: D1PreparedStatement[] = [env.DB.prepare("UPDATE olist_itens SET cat_ok=1, categoria=CASE WHEN ? THEN ? ELSE categoria END, gtin=COALESCE(?, gtin), grade_tipo=COALESCE(?, grade_tipo) WHERE olist_id=?")
      .bind(r.produto ? 1 : 0, p.categoria ? String(p.categoria) : null, limpaGtin(p.gtin), nomeDaGrade(p.variacoes), it.olist_id)];
    for (const { variacao: v } of p.variacoes ?? []) if (v?.id) st.push(env.DB.prepare("UPDATE olist_itens SET gtin=COALESCE(?, gtin) WHERE olist_id=?").bind(limpaGtin(v.gtin), Number(v.id)));
    await env.DB.batch(st);
  }
  return chamadas;
}

/** Leva o código de barras e o SKU do filho do Olist para os produtos/sabores do painel (não muda o que a loja mostra). */
export async function codigosDoOlist(env: Env) {
  const [its, ps, vs] = await Promise.all([
    env.DB.prepare("SELECT olist_id, codigo, tipo, pai_id, grade, gtin FROM olist_itens").all<Raw>(),
    env.DB.prepare("SELECT id, sku, ean FROM produtos").all<Raw>(),
    env.DB.prepare("SELECT produto_id, rotulo, sku, ean FROM variacoes").all<Raw>(),
  ]);
  const porCodigo = new Map<string, Raw>(), filhos = new Map<number, Raw[]>();
  for (const i of its.results) {
    if (i.codigo) porCodigo.set(String(i.codigo).trim().toUpperCase(), i);
    if (i.pai_id) { const l = filhos.get(i.pai_id) ?? []; l.push(i); filhos.set(i.pai_id, l); }
  }
  const prod = new Map(ps.results.map((p) => [p.id, p]));
  const st: D1PreparedStatement[] = [];
  for (const p of ps.results) {
    const o = porCodigo.get(String(p.sku).trim().toUpperCase());
    if (o && o.tipo !== "P" && o.gtin && o.gtin !== p.ean) st.push(env.DB.prepare("UPDATE produtos SET ean=? WHERE id=?").bind(o.gtin, p.id));
  }
  for (const v of vs.results) {
    const p = prod.get(v.produto_id); if (!p) continue;
    let i = v.sku ? porCodigo.get(String(v.sku).trim().toUpperCase()) : undefined;
    if (!i) { const pai = porCodigo.get(String(p.sku).trim().toUpperCase()); const kids = pai ? filhos.get(pai.olist_id) ?? [] : []; const k = chaveSabor(v.rotulo);
      i = kids.find((x) => chaveSabor(x.grade) === k) ?? kids.find((x) => String(x.grade ?? "").split(" / ").map(chaveSabor).includes(k)); }
    if (!i) continue;
    if ((i.gtin && i.gtin !== v.ean) || (!v.sku && i.codigo)) st.push(env.DB.prepare("UPDATE variacoes SET ean=COALESCE(?, ean), sku=COALESCE(sku, ?) WHERE produto_id=? AND rotulo=?").bind(i.gtin ?? null, i.codigo ?? null, v.produto_id, v.rotulo));
  }
  for (let k = 0; k < st.length; k += 80) await env.DB.batch(st.slice(k, k + 80));
  return st.length;
}

const inteiro = (v: unknown) => { const n = Number(String(v ?? "").replace(",", ".")); return Number.isFinite(n) ? Math.floor(n) : null; };

async function gravarSaldo(env: Env, p: Raw, t: string) {
  const id = Number(p.id); if (!id) return null;
  return env.DB.prepare(`INSERT INTO olist_itens (olist_id, codigo, nome, saldo, reservado, saldo_em, lido_em) VALUES (?,?,?,?,?,?,?)
    ON CONFLICT(olist_id) DO UPDATE SET saldo=excluded.saldo, reservado=excluded.reservado, saldo_em=excluded.saldo_em, codigo=COALESCE(excluded.codigo, codigo), nome=COALESCE(excluded.nome, nome)`)
    .bind(id, p.codigo ?? null, p.nome ?? null, inteiro(p.saldo) ?? 0, inteiro(p.saldoReservado) ?? 0, t, t);
}

/** Uma etapa da leitura. Devolve em que fase está e se terminou. Para no limite do Olist e continua na próxima. */
export async function passoOlistV2(env: Env, maxChamadas = POR_EXECUCAO) {
  let fase = (await Est.get(env, "olist2:fase")) ?? "lista";
  let chamadas = 0, mudou = 0;
  const t = agora();
  try {
    while (chamadas < maxChamadas) {
      if (fase === "lista") {
        const r = await paginaPesquisa(env, "produtos.pesquisa", "olist2:lista", { situacao: "A" }); chamadas++;
        const st: D1PreparedStatement[] = [];
        for (const { produto: p } of r.itens) {
          if (!p?.id) continue;
          st.push(env.DB.prepare(`INSERT INTO olist_itens (olist_id, codigo, nome, tipo, lido_em) VALUES (?,?,?,?,?)
            ON CONFLICT(olist_id) DO UPDATE SET codigo=excluded.codigo, nome=excluded.nome, tipo=excluded.tipo, lido_em=excluded.lido_em`)
            .bind(Number(p.id), p.codigo ?? null, p.nome ?? null, p.tipoVariacao ?? "N", t));
          st.push(extrasDaPesquisa(env, p));
        }
        if (st.length) await env.DB.batch(st);
        if (r.fim) { fase = "detalhe"; await Est.put(env, "olist2:fase", fase); }
      } else if (fase === "detalhe") {
        const pai = await env.DB.prepare("SELECT olist_id FROM olist_itens WHERE tipo='P' AND detalhe_ok=0 LIMIT 1").first<Raw>();
        if (!pai) { fase = "saldo"; await Est.put(env, "olist2:fase", fase); continue; }
        const r = await v2(env, "produto.obter", { id: pai.olist_id }); chamadas++;
        const st: D1PreparedStatement[] = [env.DB.prepare("UPDATE olist_itens SET detalhe_ok=1, grade_tipo=COALESCE(?, grade_tipo) WHERE olist_id=?").bind(nomeDaGrade(r.produto?.variacoes), pai.olist_id)];
        for (const { variacao: v } of r.produto?.variacoes ?? []) {
          if (!v?.id) continue;
          const grade = Object.values(v.grade ?? {}).map(String).join(" / ");
          st.push(env.DB.prepare(`INSERT INTO olist_itens (olist_id, codigo, tipo, pai_id, grade, detalhe_ok, lido_em, gtin) VALUES (?,?,?,?,?,1,?,?)
            ON CONFLICT(olist_id) DO UPDATE SET codigo=COALESCE(excluded.codigo, codigo), tipo='V', pai_id=excluded.pai_id, grade=excluded.grade, gtin=COALESCE(excluded.gtin, gtin)`)
            .bind(Number(v.id), v.codigo ?? null, "V", pai.olist_id, grade, t, limpaGtin(v.gtin)));
        }
        await env.DB.batch(st);
      } else if (fase === "saldo") {
        // 1º: todos os saldos de uma vez pela lista de alterações desde 2010 (poucas páginas); se o Olist não aceitar, 1 a 1
        const tudo = await Est.get(env, "olist2:saldoTudo");
        if (tudo !== "feito" && tudo !== "nao") {
          const pg = Number(tudo ?? "1");
          let r: Raw;
          try { r = await v2(env, "lista.atualizacoes.estoque", { dataAlteracao: "01/01/2010", pagina: pg }); chamadas++; }
          catch (e) { if (e instanceof OlistLimite || e instanceof ErroUsuario) throw e; chamadas++; await Est.put(env, "olist2:saldoTudo", "nao"); continue; }
          const st = (await Promise.all((r.produtos ?? []).map(({ produto: p }: Raw) => gravarSaldo(env, p, t)))).filter(Boolean) as D1PreparedStatement[];
          if (st.length) await env.DB.batch(st);
          await Est.put(env, "olist2:saldoTudo", r.vazio || pg >= Number(r.numero_paginas ?? 1) ? "feito" : String(pg + 1));
          continue;
        }
        // saldo de cada item que vende (pai não tem saldo próprio)
        const it = await env.DB.prepare("SELECT olist_id FROM olist_itens WHERE tipo<>'P' AND saldo_em IS NULL LIMIT 1").first<Raw>();
        if (!it) {
          fase = "pronto"; await Est.put(env, "olist2:fase", fase);
          await Est.put(env, "olist2:desde", t); await Est.put(env, "olist2:completo", t);
          break;
        }
        const r = await v2(env, "produto.obter.estoque", { id: it.olist_id }); chamadas++;
        const s = r.vazio ? null : await gravarSaldo(env, { ...r.produto, id: it.olist_id }, t);
        if (s) await s.run(); else await env.DB.prepare("UPDATE olist_itens SET saldo=0, reservado=0, saldo_em=? WHERE olist_id=?").bind(t, it.olist_id).run();
      } else {
        // pronto: 1) itens de pedidos novos (fila); 2) rodízio dos saldos lidos há mais tempo; 3) a lista de "o que mudou".
        // 22/12: nesta conta a lista do Olist volta SEMPRE vazia (nem a venda do Black Viper apareceu), e a loja ficou parada
        // desde a 1ª leitura. A lista continua (se o Olist passar a preenchê-la, ajuda), mas quem garante é a releitura.
        const rel = await releituraOlist(env, maxChamadas - chamadas - 1, t);
        chamadas += rel.chamadas; mudou += rel.mudou;
        if (rel.parar) break;
        const desde = (await Est.get(env, "olist2:desde")) ?? t;
        const inicio = agora();
        const de = dataOlist(new Date(Date.parse(desde) - 10 * 60_000).toISOString());
        for (let pagina = 1; chamadas < maxChamadas; pagina++) {
          const r = await v2(env, "lista.atualizacoes.estoque", { dataAlteracao: de, pagina }); chamadas++;
          const st = (await Promise.all((r.produtos ?? []).map(({ produto: p }: Raw) => gravarSaldo(env, p, inicio)))).filter(Boolean) as D1PreparedStatement[];
          if (st.length) { await env.DB.batch(st); mudou += st.length; }
          if (r.vazio || pagina >= Number(r.numero_paginas ?? 1)) { await Est.put(env, "olist2:desde", inicio); break; }
        }
        break;
      }
    }
    await Est.put(env, "olist2:lido", t);
    await Est.delete(env, "olist2:erro");
  } catch (e: any) {
    if (e instanceof OlistLimite) return { fase, chamadas, espera: true, pronto: fase === "pronto" };
    await Est.put(env, "olist2:erro", String(e?.message ?? e).slice(0, 300));
    throw e;
  }
  return { fase, chamadas, mudou, pronto: fase === "pronto" };
}

// ---------- Releitura do estoque (22/12) ----------
const FILA = "olist2:reler";
/** Pede a releitura, na próxima volta (até 1 min), dos itens destes códigos (SKU do produto ou do sabor). */
export async function pedirReleitura(env: Env, codigos: unknown[]) {
  const novos = [...new Set(codigos.map((c) => String(c ?? "").trim().toUpperCase()).filter(Boolean))];
  if (!novos.length) return;
  const l: string[] = JSON.parse((await Est.get(env, FILA)) ?? "[]");
  await Est.put(env, FILA, JSON.stringify([...new Set([...l, ...novos])].slice(-300)));
}
/** Relê no Olist o saldo de cada item (soma dos depósitos, como a 1ª leitura). Primeiro a fila dos pedidos, depois os lidos
 *  há mais tempo. Resposta vazia ou com erro NUNCA vira zero: o saldo antigo fica e o item vai para o fim do rodízio. */
export async function releituraOlist(env: Env, max: number, t: string) {
  let chamadas = 0, mudou = 0, vazios = 0;
  if (max <= 0) return { chamadas, mudou, parar: false };
  const fila: string[] = JSON.parse((await Est.get(env, FILA)) ?? "[]");
  const ids: number[] = [];
  if (fila.length) {
    const ph = fila.map(() => "?").join(",");
    // "#123" = id do Olist (vem da lista do que mudou, API v3); o resto é código (SKU) do item ou do pai
    const nums = fila.filter((c) => /^#\d+$/.test(c)).map((c) => Number(c.slice(1)));
    const r = await env.DB.prepare(`SELECT i.olist_id FROM olist_itens i WHERE i.tipo<>'P' AND (UPPER(i.codigo) IN (${ph}) OR i.olist_id IN (${nums.map(() => "?").join(",") || "NULL"}) OR i.pai_id IN (${nums.map(() => "?").join(",") || "NULL"}) OR i.pai_id IN (SELECT olist_id FROM olist_itens WHERE tipo='P' AND UPPER(codigo) IN (${ph})))`).bind(...fila, ...nums, ...nums, ...fila).all<Raw>();
    for (const x of r.results) ids.push(Number(x.olist_id));
  }
  const daFila = ids.length;
  if (ids.length < max) {
    const r = await env.DB.prepare("SELECT olist_id FROM olist_itens WHERE saldo_em IS NOT NULL AND tipo<>'P' ORDER BY saldo_em LIMIT ?").bind(max).all<Raw>();
    for (const x of r.results) if (!ids.includes(Number(x.olist_id))) ids.push(Number(x.olist_id));
  }
  const lote = ids.slice(0, max);
  const antes = new Map<number, number>();
  if (lote.length) for (const x of (await env.DB.prepare(`SELECT olist_id, saldo FROM olist_itens WHERE olist_id IN (${lote.map(() => "?").join(",")})`).bind(...lote).all<Raw>()).results) antes.set(Number(x.olist_id), Number(x.saldo ?? 0));
  const lidos: { id: number; saldo: number; reservado: number }[] = [], tocar: number[] = [];
  for (const id of lote) {
    let r: Raw;
    try { r = await v2(env, "produto.obter.estoque", { id }); chamadas++; }
    catch (e) { if (e instanceof OlistLimite || e instanceof ErroUsuario) { await gravarReleitura(env, lidos, tocar, t); throw e; } chamadas++; tocar.push(id); vazios++; continue; }
    const p = r.produto;
    const s = inteiro(p?.saldo), res = inteiro(p?.saldoReservado);
    if (r.vazio || !p || s == null) { tocar.push(id); vazios++; continue; }
    lidos.push({ id, saldo: s, reservado: res ?? 0 });
  }
  // trava: muitos itens que tinham saldo zerando de uma vez é sinal de resposta estranha do Olist; não grava e avisa
  const zerados = lidos.filter((x) => x.saldo <= 0 && (antes.get(x.id) ?? 0) > 0).length, tinham = lidos.filter((x) => (antes.get(x.id) ?? 0) > 0).length;
  if (tinham >= 5 && zerados === tinham) {
    await Est.put(env, "olist2:erro", `Releitura parada: ${zerados} itens com saldo vieram zerados de uma vez. Confira no Olist.`);
    return { chamadas, mudou, parar: true };
  }
  mudou += lidos.filter((x) => x.saldo !== antes.get(x.id)).length;
  await gravarReleitura(env, lidos, tocar, t);
  if (daFila) await Est.put(env, FILA, "[]");
  if (vazios) await Est.put(env, "olist2:releituraFalhas", JSON.stringify({ em: t, n: vazios }));
  return { chamadas, mudou, parar: false };
}
async function gravarReleitura(env: Env, lidos: { id: number; saldo: number; reservado: number }[], tocar: number[], t: string) {
  const st = [
    ...lidos.map((x) => env.DB.prepare("UPDATE olist_itens SET saldo=?, reservado=?, saldo_em=? WHERE olist_id=? AND (saldo_em IS NULL OR saldo_em<=?)").bind(x.saldo, x.reservado, t, x.id, t)),
    ...tocar.map((id) => env.DB.prepare("UPDATE olist_itens SET saldo_em=? WHERE olist_id=?").bind(t, id)), // só vai para o fim da fila
  ];
  if (st.length) await env.DB.batch(st);
}

const norm = (s: unknown) => String(s ?? "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();

export const chaveSabor = (s: unknown) => norm(s).replace(/ /g, "");

/** Compara o estoque do Olist (lido) com o do painel. Não muda nada. */
export async function conferirOlistV2(env: Env) {
  const [its, ps, vs, pend, fim] = await Promise.all([
    env.DB.prepare("SELECT * FROM olist_itens ORDER BY olist_id").all<Raw>(), // recriado no Olist com o mesmo código: o último cadastro (número maior) é o que vale
    env.DB.prepare("SELECT id, sku, nome, ativo, categoria, estoque, reservado, ajuste_local FROM produtos").all<Raw>(),
    env.DB.prepare("SELECT produto_id, rotulo, sku, estoque, reservado, ajuste_local, ativo FROM variacoes").all<Raw>(),
    pendentesPorItem(env), acabados(env),
  ]);
  const soltar: string[] = [];
  const porCodigo = new Map<string, Raw>(), filhos = new Map<number, Raw[]>();
  for (const i of its.results) {
    if (i.codigo) porCodigo.set(String(i.codigo).trim().toUpperCase(), i);
    if (i.pai_id) { const l = filhos.get(i.pai_id) ?? []; l.push(i); filhos.set(i.pai_id, l); }
  }
  const varsDe = new Map<number, Raw[]>();
  for (const v of vs.results) { const l = varsDe.get(v.produto_id) ?? []; l.push(v); varsDe.set(v.produto_id, l); }
  const disp = (i: Raw) => Math.max(0, Number(i.saldo ?? 0) - Number(i.reservado ?? 0));
  const alvo = (d: number, r: Raw, chave: string) => Math.max(Number(r.reservado ?? 0), d + Number(r.ajuste_local ?? 0) + (pend.get(chave) ?? 0));
  const mudancas: Raw[] = [], semPar: Raw[] = [], semSaldo: Raw[] = [], separados: Raw[] = [], pares: Raw[] = [];
  // categorias que ficam fora do "Aplicar" até o dono incluir (ex.: saldo ainda não conferido no Olist)
  const fora: string[] = JSON.parse((await Est.get(env, "olist2:fora")) ?? "[]");
  const ehFora = (cat: unknown) => fora.some((f) => cat === f || String(cat ?? "").startsWith(f + "-"));
  let iguais = 0;
  const comparar = (p: Raw, r: Raw, rotulo: string | null, i: Raw) => {
    const noSite = !!p.ativo && (rotulo == null || !!r.ativo);
    pares.push({ olistId: i.olist_id, produtoId: p.id, codigo: i.codigo, nome: p.nome, sku: p.sku, rotulo, estoque: Number(r.estoque ?? 0), reservado: Number(r.reservado ?? 0), noSite });
    if (i.saldo_em == null) { semSaldo.push({ id: p.id, nome: p.nome, rotulo }); return; }
    const ch = `${p.id}|${rotulo ?? ""}`, d = disp(i);
    pares[pares.length - 1].noOlist = d;
    if (!fim.vale(ch, d)) soltar.push(ch);
    const novo = fim.esconde(ch, d) ? Number(r.reservado ?? 0) : alvo(d, r, ch); // acabou na separação: fora da loja até o Olist mudar
    if (novo === r.estoque) { iguais++; return; }
    (ehFora(p.categoria) ? separados : mudancas).push({ id: p.id, nome: p.nome, sku: p.sku, categoria: p.categoria, rotulo, codigo: i.codigo, olistId: i.olist_id, antes: r.estoque, depois: novo, noSite });
  };
  for (const p of ps.results) {
    const vars = varsDe.get(p.id) ?? [];
    const o = porCodigo.get(String(p.sku).trim().toUpperCase());
    if (!p.ativo && !o) continue; // escondido do site e sem par no Olist (ex.: doses que ficaram só no Olist): não é pendência
    if (!vars.length) {
      if (!o) { semPar.push({ id: p.id, nome: p.nome, sku: p.sku, motivo: "SKU não encontrado no Olist" }); continue; }
      if (o.tipo === "P") { semPar.push({ id: p.id, nome: p.nome, sku: p.sku, motivo: "no Olist tem variações, no site não" }); continue; }
      comparar(p, p, null, o);
      continue;
    }
    const kids = o ? filhos.get(o.olist_id) ?? [] : [];
    for (const v of vars) {
      let i = v.sku ? porCodigo.get(String(v.sku).trim().toUpperCase()) : undefined;
      // sabor: ignora acento, maiúscula, espaço e pontuação ("Cookies n' Cream" = "COOKIESN CREAM")
      if (!i) { const alvoNome = chaveSabor(v.rotulo); i = kids.find((k) => chaveSabor(k.grade) === alvoNome) ?? kids.find((k) => String(k.grade ?? "").split(" / ").map(chaveSabor).includes(alvoNome)); }
      if (!i) { semPar.push({ id: p.id, nome: p.nome, sku: p.sku, rotulo: v.rotulo, motivo: o ? "sabor não achado no Olist" : "SKU não encontrado no Olist" }); continue; }
      comparar(p, v, v.rotulo, i);
    }
  }
  return {
    fase: (await Est.get(env, "olist2:fase")) ?? "lista",
    lidoEm: await Est.get(env, "olist2:lido"),
    completoEm: await Est.get(env, "olist2:completo"),
    itensOlist: its.results.length,
    mudancas, separados, fora, semPar, semSaldo: semSaldo.length, iguais, pares, soltar,
  };
}

/** Item que faltou em 10 leituras completas seguidas do Olist (uns 5 a 10 minutos): apagado, desativado ou trocado lá. */
export const SUMIU_VOLTAS = 10;
export type Sumidos = Record<string, { n: number; desde: string }>;
/** Dos itens que sumiram, só os que a loja ainda está vendendo. Escondido do site ou já zerado não é problema. */
async function sumidosDoOlist(env: Env) {
  const todos: Sumidos = JSON.parse((await Est.get(env, "olist3:sumidos")) ?? "{}");
  if (!Object.values(todos).some((x) => x.n >= SUMIU_VOLTAS)) return [];
  return (await conferirOlistV2(env)).pares.filter((x) => x.noSite && x.estoque > x.reservado && todos[x.olistId]?.n >= SUMIU_VOLTAS)
    .map((x) => ({ nome: x.nome, sku: x.codigo ?? x.sku, rotulo: x.rotulo, estoque: x.estoque - x.reservado, desde: todos[x.olistId].desde }));
}

/** Aplica o estoque do Olist no painel (e, por ele, na loja). Na 1ª vez o painel vira o dono do estoque. */
export async function aplicarOlistV2(env: Env, por: string) {
  const c = await conferirOlistV2(env);
  if (c.fase !== "pronto") throw new ErroUsuario("A leitura do Olist ainda não terminou. Espere ela chegar a 100%.", 409);
  const t = agora();
  const st: D1PreparedStatement[] = [];
  for (const m of c.mudancas) {
    if (m.rotulo == null) st.push(env.DB.prepare("UPDATE produtos SET estoque=?, olist_estoque=?, atualizado_em=? WHERE id=?").bind(m.depois, m.depois, t, m.id));
    else st.push(env.DB.prepare("UPDATE variacoes SET estoque=?, olist_estoque=?, sku=COALESCE(sku, ?) WHERE produto_id=? AND rotulo=?").bind(m.depois, m.depois, m.codigo ?? null, m.id, m.rotulo));
    st.push(env.DB.prepare("INSERT INTO movimentos_estoque (produto_id, rotulo, tipo, quantidade, delta, antes, depois, motivo, por, em, olist_status) VALUES (?,?,?,?,?,?,?,?,?,?,?)")
      .bind(m.id, m.rotulo, "O", m.depois, m.depois - (m.antes ?? 0), m.antes, m.depois, "Atualizado do Olist", por, t, "do_olist"));
  }
  for (let i = 0; i < st.length; i += 80) await env.DB.batch(st.slice(i, i + 80));
  const primeira = (await env.KV.get("dono:estoque")) !== "plataforma";
  if (primeira) {
    await env.KV.put("dono:estoque", "plataforma"); // a cópia do site para; a loja passa a mostrar o estoque do painel na hora
    await Est.put(env, "olist2:auto", "1");
  }
  await soltarAcabados(env, c.soltar);
  await Est.put(env, "olist2:aplicado", t);
  if (c.mudancas.length || primeira) await auditar(env, por, "estoque", "olist-v2", "aplicar estoque do Olist", null, { mudancas: c.mudancas.length, semPar: c.semPar.length, primeira });
  return { aplicadas: c.mudancas.length, semPar: c.semPar.length, primeira };
}

export async function situacaoOlistV2(env: Env) {
  const [fase, lido, erro, auto, aplicado, dono, n] = await Promise.all([
    Est.get(env, "olist2:fase"), Est.get(env, "olist2:lido"), Est.get(env, "olist2:erro"), Est.get(env, "olist2:auto"), Est.get(env, "olist2:aplicado"), env.KV.get("dono:estoque"),
    env.DB.prepare("SELECT COUNT(*) AS total, SUM(CASE WHEN tipo<>'P' AND saldo_em IS NOT NULL THEN 1 ELSE 0 END) AS comSaldo, SUM(CASE WHEN tipo<>'P' THEN 1 ELSE 0 END) AS vendem FROM olist_itens").first<Raw>(),
  ]);
  const avisoEm = await Est.get(env, "olist2:avisoEm");
  // 22/12: a leitura rodava a cada minuto sem erro, mas não trazia nada; o alerta agora olha o saldo lido há mais tempo
  const velho = fase === "pronto" ? (await env.DB.prepare("SELECT MIN(saldo_em) AS m FROM olist_itens WHERE saldo_em IS NOT NULL AND tipo<>'P'").first<Raw>())?.m : null;
  const parado = velho && Date.now() - Date.parse(velho) > 60 * 60_000 ? `há saldo sem reler desde ${new Date(velho).toLocaleTimeString("pt-BR", { timeZone: "America/Recife", hour: "2-digit", minute: "2-digit" })} (a volta completa leva ~40 min)` : null;
  // leitura completa pela v3 (23/12): avisa se está ligada e parou de completar voltas
  const v3 = (await Est.get(env, "olist3:leitura")) === "ligado" ? { em: await Est.get(env, "olist3:varrido"), volta: JSON.parse((await Est.get(env, "olist3:volta")) ?? "{}") } : null;
  const v3Parada = v3 && (!v3.em || Date.now() - Date.parse(v3.em) > 10 * 60_000) ? `a leitura completa do Olist não termina há mais de 10 minutos${v3.volta.erro ? " (" + v3.volta.erro + ")" : ""}` : null;
  return { sumidos: v3 ? await sumidosDoOlist(env) : [], completaEm: v3?.em ?? null, avisoEm, token: !!env.OLIST_TOKEN, fase: fase ?? "lista", lidoEm: lido, erro: erro || v3Parada || parado, saldoMaisAntigo: velho ?? null, auto: auto === "1", aplicadoEm: aplicado, donoEstoque: dono ?? "outro_projeto", itens: n?.total ?? 0, comSaldo: n?.comSaldo ?? 0, vendem: n?.vendem ?? 0 };
}

/** Cron (a cada 10 min): lê um pouco; se o automático estiver ligado, aplica. */
export async function cronOlistV2(env: Env, max = POR_EXECUCAO, forcar = false) {
  if (!env.OLIST_TOKEN) return { chamadas: 0, pronto: false };
  const r = await passoOlistV2(env, max);
  // aplica quando o Olist trouxe mudança; de 10 em 10 min confere tudo mesmo assim (economiza leituras do banco grátis)
  const minuto = new Date().getUTCMinutes();
  let lidas = 30 + ((r as Raw).mudou ?? 0) * 2;
  if (r.pronto && ((r as Raw).mudou > 0 || minuto % 10 === 0 || forcar) && (await Est.get(env, "olist2:auto")) === "1") { await aplicarOlistV2(env, "automático (Olist)"); lidas += 3000; }
  return { ...r, lidas };
}

// ---------- Tempo real: aviso "Atualização de estoque" do Olist (Configurações > Integrações > Webhooks) ----------
// O aviso não tem assinatura: a URL leva um segredo (gerado aqui, só o dono vê no painel) e o conteúdo do aviso
// NÃO é usado como verdade; ele só dispara a leitura do que mudou direto do Olist, com o token.
export async function enderecoAvisoOlist(env: Env, origem: string) {
  let s = await Est.get(env, "olist2:aviso");
  if (!s) { s = tokenAleatorio(24); await Est.put(env, "olist2:aviso", s); }
  return `${origem}/api/olist/estoque/${s}`;
}
export async function avisoEstoqueOlist(env: Env, segredo: string) {
  const s = await Est.get(env, "olist2:aviso");
  if (!s || !env.OLIST_TOKEN || !iguaisSeguro(segredo, s)) return { ok: false };
  await Est.put(env, "olist2:avisoEm", agora());
  return { ok: true };
}
export async function lerAvisoOlist(env: Env) {
  try {
    if ((await Est.get(env, "olist2:fase")) !== "pronto") return; // 1ª leitura ainda em andamento: o cron cuida
    await passoOlistV2(env, 5);
    if ((await Est.get(env, "olist2:auto")) === "1") await aplicarOlistV2(env, "automático (aviso do Olist)");
  } catch (e) { console.log("aviso olist", e); }
}

// ---------- Painel -> Olist (22/12, Fernando: "eu mudo no painel, muda no site e no Olist") ----------
// Só com OLIST_ESCRITA = "ligado" (todos) ou "teste" (só os códigos em olist2:escritaTeste, que o dono escolhe no painel).
export async function escritaOlistV2(env: Env, codigo?: string | null) {
  if (!env.OLIST_TOKEN || (await Est.get(env, "olist2:auto")) !== "1") return false;
  if (env.OLIST_ESCRITA === "ligado") return true;
  if (env.OLIST_ESCRITA !== "teste" || !codigo) return false;
  const l: string[] = JSON.parse((await Est.get(env, "olist2:escritaTeste")) ?? "[]");
  return l.map((x) => x.trim().toUpperCase()).includes(String(codigo).trim().toUpperCase());
}

/** Item do Olist que corresponde ao produto/sabor do painel (mesma regra da conferência). */
export async function parOlistV2(env: Env, produtoId: number, rotulo: string | null): Promise<Raw | null> {
  const p = await env.DB.prepare("SELECT sku FROM produtos WHERE id=?").bind(produtoId).first<Raw>();
  if (!p) return null;
  const porCod = (c: unknown) => c ? env.DB.prepare("SELECT * FROM olist_itens WHERE UPPER(TRIM(codigo))=?").bind(String(c).trim().toUpperCase()).first<Raw>() : Promise.resolve(null);
  if (rotulo == null) { const o = await porCod(p.sku); return o && o.tipo !== "P" ? o : null; }
  const v = await env.DB.prepare("SELECT sku FROM variacoes WHERE produto_id=? AND rotulo=?").bind(produtoId, rotulo).first<Raw>();
  const direto = v?.sku ? await porCod(v.sku) : null;
  if (direto) return direto;
  const pai = await porCod(p.sku);
  if (!pai) return null;
  const kids = (await env.DB.prepare("SELECT * FROM olist_itens WHERE pai_id=?").bind(pai.olist_id).all<Raw>()).results;
  const alvoNome = chaveSabor(rotulo);
  return kids.find((k) => chaveSabor(k.grade) === alvoNome) ?? kids.find((k) => String(k.grade ?? "").split(" / ").map(chaveSabor).includes(alvoNome)) ?? null;
}

/** Lança uma entrada/saída no Olist (soma com o que acontece lá). Depois atualiza a cópia local para a leitura seguinte não desfazer. */
export async function lancarEstoqueOlistV2(env: Env, olistId: number, delta: number, obs: string) {
  await v2(env, "produto.atualizar.estoque", { estoque: JSON.stringify({ estoque: { idProduto: olistId, tipo: delta > 0 ? "E" : "S", quantidade: Math.abs(delta), observacoes: obs.slice(0, 200) } }) });
  await env.DB.prepare("UPDATE olist_itens SET saldo=COALESCE(saldo,0)+? WHERE olist_id=?").bind(delta, olistId).run();
}
