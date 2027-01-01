import { Est } from "./estado-sync";
// Clientes e histórico de compras do Olist (API v2, token, SÓ LEITURA), 22/12, para o CRM do painel.
// Etapas (o Olist limita consultas por minuto): 1) lista de contatos; 2) lista de pedidos; 3) itens de cada pedido
// (1 consulta por pedido); 4) ficha de cada contato (celular, aniversário); depois só o que mudou.
// Pedido cancelado não conta. Nada é gravado no Olist.
import type { Env, Raw } from "./tipos";
import { agora } from "./util";
import { temEsquema } from "./esquema";
import { v2, OlistLimite, paginaPesquisa, dataOlist, pedirReleitura } from "./olist-v2";

const txt = (v: unknown) => { const s = String(v ?? "").trim(); return s || null; };
const centavos = (v: unknown) => { const n = Number(String(v ?? "0").replace(/\.(?=\d{3}(\D|$))/g, "").replace(",", ".")); return Number.isFinite(n) ? Math.round(n * 100) : 0; };
const isoDeBR = (d: unknown) => { const m = String(d ?? "").match(/^(\d{2})\/(\d{2})\/(\d{4})/); return m ? `${m[3]}-${m[2]}-${m[1]}` : null; };
const digitos = (v: unknown) => String(v ?? "").replace(/\D/g, "");
const CANCELADO = /cancel/i;
export const SEM_DONO = /^\s*consumidor(\s+(final|n[aã]o\s+identificado|padr[aã]o))?\s*$/i;
const INCREMENTO_MS = 3 * 60_000; // procurar contatos e pedidos novos/alterados a cada 3 min (22/12: a venda pede a releitura do estoque dos itens)

function gravarContato(env: Env, c: Raw, t: string) {
  return env.DB.prepare(`INSERT INTO olist_contatos (olist_id, codigo, nome, fantasia, tipo, cpf_cnpj, fone, email, cep, endereco, numero, complemento, bairro, cidade, uf, situacao, vendedor, criado, lido_em)
    VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)
    ON CONFLICT(olist_id) DO UPDATE SET codigo=excluded.codigo, nome=excluded.nome, fantasia=excluded.fantasia, tipo=excluded.tipo, cpf_cnpj=excluded.cpf_cnpj, fone=excluded.fone, email=excluded.email,
      cep=excluded.cep, endereco=excluded.endereco, numero=excluded.numero, complemento=excluded.complemento, bairro=excluded.bairro, cidade=excluded.cidade, uf=excluded.uf,
      situacao=excluded.situacao, vendedor=excluded.vendedor, criado=COALESCE(excluded.criado, criado), lido_em=excluded.lido_em, detalhe_ok=0`)
    .bind(Number(c.id), txt(c.codigo), txt(c.nome), txt(c.fantasia), txt(c.tipo_pessoa), txt(c.cpf_cnpj), txt(c.fone), txt(c.email), txt(c.cep), txt(c.endereco), txt(c.numero), txt(c.complemento),
      txt(c.bairro), txt(c.cidade), txt(c.uf), txt(c.situacao), txt(c.nome_vendedor), isoDeBR(c.data_criacao), t);
}
function gravarPedido(env: Env, p: Raw, t: string) {
  // pedido que mudou no Olist: relê os itens
  return env.DB.prepare(`INSERT INTO olist_pedidos (olist_id, numero, data, nome, valor, situacao, vendedor, lido_em) VALUES (?,?,?,?,?,?,?,?)
    ON CONFLICT(olist_id) DO UPDATE SET numero=excluded.numero, data=excluded.data, nome=excluded.nome, valor=excluded.valor, situacao=excluded.situacao, vendedor=excluded.vendedor, lido_em=excluded.lido_em, itens_ok=0`)
    .bind(Number(p.id), txt(p.numero), isoDeBR(p.data_pedido), txt(p.nome), centavos(p.valor), txt(p.situacao), txt(p.nome_vendedor), t);
}

/** Uma etapa da leitura de clientes e pedidos. */
export async function passoClientesOlist(env: Env, maxChamadas = 20) {
  if (!env.OLIST_TOKEN) return { fase: "sem token", chamadas: 0, pronto: false };
  let fase = (await Est.get(env, "olist2c:fase")) ?? "contatos";
  let chamadas = 0, lidas = 0;
  const t = agora();
  try {
    while (chamadas < maxChamadas) {
      if (fase === "contatos") {
        const r = await paginaPesquisa(env, "contatos.pesquisa", "olist2c:contatos"); chamadas++;
        const st = r.itens.map(({ contato: c }: Raw) => c?.id && gravarContato(env, c, t)).filter(Boolean) as D1PreparedStatement[];
        if (st.length) await env.DB.batch(st);
        if (r.fim) { fase = "pedidos"; await Est.put(env, "olist2c:fase", fase); }
      } else if (fase === "pedidos") {
        const pagina = Number((await Est.get(env, "olist2c:pagina")) ?? "1");
        const r = await v2(env, "pedidos.pesquisa", { dataInicial: "01/01/2000", pagina }); chamadas++;
        const st = (r.pedidos ?? []).map(({ pedido: p }: Raw) => p?.id && gravarPedido(env, p, t)).filter(Boolean) as D1PreparedStatement[];
        if (st.length) await env.DB.batch(st);
        if (r.vazio || pagina >= Number(r.numero_paginas ?? 1)) { fase = "itens"; await Est.put(env, "olist2c:fase", fase); await Est.delete(env, "olist2c:pagina"); }
        else await Est.put(env, "olist2c:pagina", String(pagina + 1));
      } else if (fase === "itens" || fase === "detalhe" || fase === "pronto") {
        // depois da 1ª carga: de 10 em 10 min procura o que mudou; no resto do tempo completa itens e fichas
        if (fase === "pronto") {
          const desde = (await Est.get(env, "olist2c:desde")) ?? t;
          if (Date.now() - Date.parse(desde) >= INCREMENTO_MS) {
            const inicio = agora(), de = dataOlist(new Date(Date.parse(desde) - INCREMENTO_MS).toISOString());
            for (let pg = 1; chamadas < maxChamadas; pg++) {
              const r = await v2(env, "pedidos.pesquisa", { dataAtualizacao: de, pagina: pg }); chamadas++;
              const st = (r.pedidos ?? []).map(({ pedido: p }: Raw) => p?.id && gravarPedido(env, p, inicio)).filter(Boolean) as D1PreparedStatement[];
              if (st.length) await env.DB.batch(st);
              if (r.vazio || pg >= Number(r.numero_paginas ?? 1)) break;
            }
            for (let pg = 1; chamadas < maxChamadas; pg++) {
              const r = await v2(env, "contatos.pesquisa", { pesquisa: "", dataMinimaAtualizacao: de, pagina: pg }).catch((e) => { if (e instanceof OlistLimite) throw e; return { vazio: true }; }); chamadas++;
              const st = (r.contatos ?? []).map(({ contato: c }: Raw) => c?.id && gravarContato(env, c, inicio)).filter(Boolean) as D1PreparedStatement[];
              if (st.length) await env.DB.batch(st);
              if (r.vazio || pg >= Number(r.numero_paginas ?? 1)) break;
            }
            await Est.put(env, "olist2c:desde", inicio);
            continue;
          }
        }
        // um pedido por vez, pelo índice (itens_ok, data): lê poucas linhas (antes ordenava os ~7 mil pendentes a cada pedido)
        let ped: Raw | null = null;
        for (;;) {
          const x = await env.DB.prepare("SELECT olist_id, situacao, data FROM olist_pedidos WHERE itens_ok=0 ORDER BY data DESC LIMIT 1").first<Raw>();
          lidas += 2;
          if (!x) break;
          if (!/ancel/i.test(String(x.situacao ?? ""))) { ped = x; break; }
          await env.DB.prepare("UPDATE olist_pedidos SET itens_ok=2 WHERE olist_id=?").bind(x.olist_id).run(); // cancelado: não busca itens
        }
        if (ped) {
          const r = await v2(env, "pedido.obter", { id: ped.olist_id }); chamadas++;
          const p = r.pedido ?? {}, c = p.cliente ?? {};
          const itens = (p.itens ?? []).map(({ item: i }: Raw) => ({ sku: txt(i?.codigo) ?? "", nome: txt(i?.descricao) ?? "", q: Number(String(i?.quantidade ?? 0).replace(",", ".")) || 0, v: centavos(i?.valor_unitario) }));
          await env.DB.prepare(`UPDATE olist_pedidos SET itens=?, itens_ok=1, cliente_codigo=?, cliente_doc=?, cliente_fone=?, cliente_email=?, forma=?, canal=?, valor=COALESCE(?, valor), situacao=COALESCE(?, situacao), obs_nums=? WHERE olist_id=?`)
            .bind(JSON.stringify(itens), txt(c.codigo), digitos(c.cpf_cnpj) || null, digitos(c.fone) || null, txt(c.email), txt(p.forma_pagamento), txt(p.ecommerce?.nomeEcommerce ?? p.ecommerce?.canalVenda), p.total_pedido != null ? centavos(p.total_pedido) : null, txt(p.situacao), numerosObs(p), ped.olist_id).run();
          // venda recente: o estoque desses itens é relido no Olist na próxima volta (a lista de "o que mudou" vem vazia)
          if (ped.data && Date.now() - Date.parse(String(ped.data)) < 3 * 86_400_000) await pedirReleitura(env, itens.map((i: Raw) => i.sku));
          continue;
        }
        if (fase === "itens") {
          fase = "detalhe"; await Est.put(env, "olist2c:fase", fase);
          // prioridade da ficha calculada UMA vez (antes era a cada ficha, varrendo contatos x pedidos)
          await env.DB.prepare(`UPDATE olist_contatos SET prioridade=1 WHERE REPLACE(REPLACE(REPLACE(REPLACE(COALESCE(cpf_cnpj,''),'.',''),'-',''),'/',''),' ','') IN (SELECT cliente_doc FROM olist_pedidos WHERE cliente_doc IS NOT NULL)`).run();
          lidas += 20_000;
        }
        // ficha (celular, aniversário): primeiro quem já comprou
        const ct = await env.DB.prepare("SELECT olist_id FROM olist_contatos WHERE detalhe_ok=0 ORDER BY prioridade DESC LIMIT 1").first<Raw>();
        lidas += 2;
        if (ct) {
          const r = await v2(env, "contato.obter", { id: ct.olist_id }); chamadas++;
          const c = r.contato ?? {};
          await env.DB.prepare("UPDATE olist_contatos SET celular=?, nascimento=?, sexo=?, obs=?, fone=COALESCE(?, fone), email=COALESCE(?, email), detalhe_ok=1 WHERE olist_id=?")
            .bind(txt(c.celular), isoDeBR(c.data_nascimento), txt(c.sexo), txt(c.obs), txt(c.fone), txt(c.email), ct.olist_id).run();
          continue;
        }
        if (fase !== "pronto") { fase = "pronto"; await Est.put(env, "olist2c:fase", fase); await Est.put(env, "olist2c:desde", t); await Est.put(env, "olist2c:completo", t); }
        break;
      } else break;
    }
    await Est.put(env, "olist2c:lido", t);
    await Est.delete(env, "olist2c:erro");
  } catch (e: any) {
    if (e instanceof OlistLimite) return { fase, chamadas, lidas, espera: true, pronto: fase === "pronto" };
    await Est.put(env, "olist2c:erro", String(e?.message ?? e).slice(0, 300));
    throw e;
  }
  return { fase, chamadas, lidas: lidas + chamadas * 5, pronto: fase === "pronto" };
}

export async function situacaoClientesOlist(env: Env) {
  const [fase, lido, erro, n] = await Promise.all([
    Est.get(env, "olist2c:fase"), Est.get(env, "olist2c:lido"), Est.get(env, "olist2c:erro"),
    env.DB.prepare(`SELECT (SELECT COUNT(*) FROM olist_contatos) AS contatos, (SELECT COUNT(*) FROM olist_contatos WHERE detalhe_ok=1) AS fichas,
      (SELECT COUNT(*) FROM olist_pedidos) AS pedidos, (SELECT COUNT(*) FROM olist_pedidos WHERE itens_ok<>0) AS comItens`).first<Raw>(),
  ]);
  return { fase: fase ?? (env.OLIST_TOKEN ? "contatos" : "sem token"), lidoEm: lido, erro, ...(n ?? {}) };
}

/**
 * Clientes do Olist no formato de clientesCompletos (financeiro.ts). Pedido sem contato achado vira cliente pelo nome.
 * id = id do contato no Olist (números grandes; os clientes do site têm ids pequenos).
 */
export async function clientesDoOlist(env: Env) {
  const vinculo = await temEsquema(env, "vinculo");
  const [cs, ps] = await Promise.all([
    env.DB.prepare("SELECT * FROM olist_contatos WHERE COALESCE(situacao,'') NOT LIKE 'E%'").all<Raw>(),
    env.DB.prepare(`SELECT o.olist_id, o.numero, o.data, o.nome, o.valor, o.situacao, o.cliente_codigo, o.cliente_doc, o.cliente_fone, o.cliente_email, o.forma, o.canal, o.itens${vinculo ? ", g.contato_id FROM olist_pedidos o LEFT JOIN olist_pedido_origem g ON g.olist_id=o.olist_id" : " FROM olist_pedidos o"} ORDER BY o.data`).all<Raw>(),
  ]);
  // 28/12: primeiro o número do cadastro que o Olist guarda na própria venda (contato_id, ver olist-v3-vinculos.ts); acompanha
  // cadastros juntados lá. O resto vale só para a venda que ainda não tem esse número.
  // 23/12 (Fernando): nunca juntar só pelo nome. Pedido -> contato por CPF, código do contato, celular (últimos 8 dígitos,
  // só se um único contato tem esse celular) ou e-mail (idem). Sem nada disso, o pedido vira ficha própria pelo celular ou
  // e-mail do pedido; sem nenhum dos dois, fica fora do CRM (não dá para saber quem é). Nada é gravado: é só a leitura do painel.
  const fone8 = (v: unknown) => { const d = digitos(v); return d.length >= 8 ? d.slice(-8) : ""; };
  const mail = (v: unknown) => String(v ?? "").trim().toLowerCase();
  const porDoc = new Map<string, Raw>(), porCod = new Map<string, Raw>(), porFone = new Map<string, Raw | null>(), porEmail = new Map<string, Raw | null>();
  const unico = (m: Map<string, Raw | null>, k: string, item: Raw) => { if (k) m.set(k, m.has(k) && m.get(k) !== item ? null : item); };
  const out = new Map<number | string, Raw>(), balcao = new Set<number>();
  for (const c of cs.results) {
    if (SEM_DONO.test(c.nome ?? "")) { balcao.add(c.olist_id); continue; } // cadastro de balcão: não é uma pessoa
    const item = {
      id: c.olist_id, nome: c.nome, telefone: digitos(c.celular || c.fone) || null, email: c.email, criado_em: c.criado ?? c.lido_em,
      endereco: c.endereco || c.cidade ? { cep: c.cep ?? "", street: c.endereco ?? "", number: c.numero ?? "", complement: c.complemento ?? "", neighborhood: c.bairro ?? "", city: c.cidade ?? "", state: c.uf ?? "" } : null,
      site: false, pedidos: [] as Raw[],
      olist: { doc: c.cpf_cnpj ?? "", tipo: c.tipo === "J" ? "Jurídica" : "Física", fant: c.fantasia ?? "", fone: c.celular && c.fone ? c.fone : "", nasc: c.nascimento ?? "", sexo: c.sexo === "M" ? "Masculino" : c.sexo === "F" ? "Feminino" : "", vend: c.vendedor ?? "", obs: c.obs ?? "", codigo: c.codigo ?? "" },
    };
    out.set(c.olist_id, item);
    const d = digitos(c.cpf_cnpj); if (d) porDoc.set(d, item);
    if (c.codigo) porCod.set(String(c.codigo), item);
    unico(porFone, fone8(c.celular), item); unico(porFone, fone8(c.fone), item);
    unico(porEmail, mail(c.email), item);
  }
  const sumidos = cs.results.filter((c) => c.sumiu_em).map((c) => c.olist_id);
  const avulsos = new Map<string, Raw>();
  for (const p of ps.results) {
    if (CANCELADO.test(p.situacao ?? "") || balcao.has(p.contato_id)) continue;
    const f = fone8(p.cliente_fone), e = mail(p.cliente_email);
    let c = (p.contato_id && out.get(p.contato_id)) || (p.cliente_doc && porDoc.get(digitos(p.cliente_doc))) || (p.cliente_codigo && porCod.get(String(p.cliente_codigo))) || (f && porFone.get(f)) || (e && porEmail.get(e)) || undefined;
    if (!c) {
      const k = f ? "f:" + f : e ? "e:" + e : "";
      if (!k) continue; // sem CPF, código, celular nem e-mail: não dá para saber quem é
      c = avulsos.get(k);
      if (!c) { // comprou sem cadastro achado: ficha própria pelo celular/e-mail do pedido
        c = { id: p.olist_id, nome: p.nome ?? "Sem nome", telefone: p.cliente_fone, email: p.cliente_email, criado_em: p.data, endereco: null, site: false, pedidos: [], olist: { doc: p.cliente_doc ?? "" }, ...(f && porFone.get(f) === null ? { duvida: "mesmo celular de mais de um cadastro no Olist" } : {}) };
        avulsos.set(k, c); out.set("a" + p.olist_id, c);
      }
    }
    c.pedidos.push({ id: p.olist_id, numero: p.numero, em: p.data ? p.data + "T12:00:00.000Z" : null, total: p.valor ?? 0, canal: p.canal, mkt: marketplace(p.canal), lendo: !p.itens, forma: p.forma, itens: p.itens ? JSON.parse(p.itens) : [] });
  }
  // cadastro que não existe mais no Olist (excluído ou juntado a outro) e ficou sem venda: não é cliente
  for (const id of sumidos) if (!out.get(id)?.pedidos.length) out.delete(id);
  return [...out.values()];
}

/** Nome do marketplace da venda, ou "" se foi direta (balcão, WhatsApp, loja própria como Nuvemshop ou Yampi). */
export function marketplace(canal: unknown): string {
  const c = String(canal ?? "").normalize("NFD").replace(/[\u0300-\u036f]/g, "");
  const M: [RegExp, string][] = [[/mercado\s*li[bv]re|\bmeli\b/i, "Mercado Livre"], [/shopee/i, "Shopee"], [/amazon/i, "Amazon"], [/magalu|magazine\s*luiza/i, "Magalu"], [/tik\s*tok/i, "TikTok Shop"], [/shein/i, "Shein"], [/temu/i, "Temu"],
    [/americanas|submarino|b2w/i, "Americanas"], [/casas\s*bahia|via\s*varejo/i, "Casas Bahia"], [/netshoes/i, "Netshoes"], [/centauro/i, "Centauro"], [/carrefour/i, "Carrefour"], [/ifood/i, "iFood"], [/rappi/i, "Rappi"], [/olist\s*store|marketplace/i, "marketplace"]];
  return M.find(([r]) => r.test(c))?.[1] ?? "";
}

/** Marketplace da venda pelo canal. Sem canal (itens ainda não lidos, ou cancelada antes da leitura), usa o formato do nº no e-commerce:
 *  Mercado Livre = 16 dígitos começando em 2000; Amazon = 3-7-7 dígitos; Shopee = data (aammdd) + 8 letras ou números. */
export function marketplaceDaVenda(canal: unknown, ecommerce: unknown): string {
  if (String(canal ?? "").trim()) return marketplace(canal);
  const n = String(ecommerce ?? "").trim().replace(/^#/, "").toUpperCase();
  return /^2000\d{12}$/.test(n) ? "Mercado Livre" : /^\d{3}-\d{7}-\d{7}$/.test(n) ? "Amazon" : /^2\d(0[1-9]|1[0-2])([0-2]\d|3[01])(?=.*[A-Z])[0-9A-Z]{8}$/.test(n) ? "Shopee" : "";
}

/** Números de 3 a 8 dígitos das observações do pedido no Olist (ex.: "Pedido do site #123456"), para juntar com o pedido do site. */
export function numerosObs(p: Raw): string | null {
  const t = [p?.obs, p?.obs_interna, p?.observacoes, p?.observacoes_internas].filter((x) => typeof x === "string").join(" ");
  const n = [...new Set(t.match(/(?<!\d)\d{3,8}(?!\d)/g) ?? [])].slice(0, 20);
  return n.length ? " " + n.join(" ") + " " : null;
}
