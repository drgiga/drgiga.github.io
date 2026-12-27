// O que os clientes mais compram juntos (Fernando, 27/12): pares tirados das vendas dos últimos 90 dias, para o "Leve junto".
// Com o Olist na central, valem as vendas de lá (loja e balcão; o pedido do site também está lá). Sem ERP, os pedidos deste sistema.
// Para a loja vai só o número dos produtos, em ordem: nenhum cliente, quantidade ou valor sai daqui.
import type { Env, Raw } from "./tipos";
import { Est } from "./estado-sync";
import { anotarGasto } from "./gasto-d1";
import { agora } from "./util";

const CHAVE = "junto:vendas", DIAS = 90, CLIENTES = 3, POR_PRODUTO = 8, MAIOR_VENDA = 10;
export type Venda = { quem: string; ids: number[] };
export type Juntos = { em: string; vendas: number; pares: [number, number, number][]; p: Record<string, number[]> };

/** Pares que pelo menos 3 clientes diferentes levaram na mesma compra. O mesmo cliente repetindo conta uma vez;
 *  venda com mais de 10 produtos (revenda, evento) não diz o que combina e fica de fora. */
export function contarJuntos(vendas: Venda[]): Pick<Juntos, "vendas" | "pares" | "p"> {
  const par = new Map<string, Set<string>>(), de = new Map<number, Set<string>>();
  let n = 0;
  for (const v of vendas) {
    const ids = [...new Set(v.ids)].sort((a, b) => a - b);
    for (const id of ids) de.set(id, (de.get(id) ?? new Set()).add(v.quem));
    if (ids.length < 2 || ids.length > MAIOR_VENDA) continue;
    n++;
    for (let i = 0; i < ids.length; i++) for (let j = i + 1; j < ids.length; j++) { const k = `${ids[i]}|${ids[j]}`; par.set(k, (par.get(k) ?? new Set()).add(v.quem)); }
  }
  const pares = [...par].map(([k, q]) => [...k.split("|").map(Number), q.size] as [number, number, number]).filter((x) => x[2] >= CLIENTES).sort((a, b) => b[2] - a[2] || a[0] - b[0] || a[1] - b[1]);
  const lista: Record<string, [number, number][]> = {};
  for (const [a, b, q] of pares) { (lista[a] ??= []).push([b, q]); (lista[b] ??= []).push([a, q]); }
  // empate: primeiro o que quase só sai com este produto, e não o que sai com tudo
  const p = Object.fromEntries(Object.entries(lista).map(([id, l]) => [id, l.sort((x, y) => y[1] - x[1] || de.get(x[0])!.size - de.get(y[0])!.size || x[0] - y[0]).slice(0, POR_PRODUTO).map((x) => x[0])]));
  return { vendas: n, pares, p };
}

// Documento ou celular de verdade; vazio, curto ou repetido ("000...", consumidor final) não identifica ninguém.
const pessoa = (v: unknown, min: number, fim: number) => { const d = String(v ?? "").replace(/\D/g, ""); return d.length < min || /^(\d)\1*$/.test(d) ? "" : d.slice(-fim); };

export async function apurarJuntos(env: Env): Promise<Juntos> {
  const de = new Date(Date.now() - DIAS * 86_400_000).toISOString().slice(0, 10);
  const [ps, vs, olist] = await Promise.all([
    env.DB.prepare("SELECT id, sku FROM produtos WHERE sku IS NOT NULL AND sku<>''").all<Raw>(),
    env.DB.prepare("SELECT produto_id, sku FROM variacoes WHERE sku IS NOT NULL AND sku<>''").all<Raw>(),
    env.DB.prepare("SELECT olist_id, cliente_doc, cliente_fone, itens FROM olist_pedidos WHERE itens_ok=1 AND data>=? AND COALESCE(situacao,'') NOT LIKE '%ancel%'").bind(de).all<Raw>(),
  ]);
  const cod = (s: unknown) => String(s ?? "").trim().toUpperCase(), porSku = new Map<string, number>();
  for (const v of vs.results) porSku.set(cod(v.sku), v.produto_id);
  for (const p of ps.results) porSku.set(cod(p.sku), p.id);
  let vendas: Venda[], lidas = ps.results.length + vs.results.length + olist.results.length;
  if (olist.results.length) {
    vendas = olist.results.map((o) => ({ quem: pessoa(o.cliente_doc, 11, 20) || pessoa(o.cliente_fone, 8, 8) || `v${o.olist_id}`,
      ids: (JSON.parse(o.itens || "[]") as Raw[]).map((i) => porSku.get(cod(i.sku))).filter((x): x is number => x !== undefined) }));
  } else {
    const l = (await env.DB.prepare(`SELECT p.id, p.cliente_id, i.produto_id FROM pedidos p JOIN pedido_itens i ON i.pedido_id=p.id
      WHERE p.criado_em>=? AND p.teste=0 AND p.situacao NOT IN ('cancelado','expirado','aguardando_pagamento')`).bind(de).all<Raw>()).results, m = new Map<string, Venda>();
    for (const x of l) { const v: Venda = m.get(x.id) ?? { quem: x.cliente_id ? `c${x.cliente_id}` : x.id, ids: [] }; v.ids.push(x.produto_id); m.set(x.id, v); }
    vendas = [...m.values()]; lidas += l.length * 2;
  }
  const r = { em: agora(), ...contarJuntos(vendas) };
  r.pares = r.pares.slice(0, 50);
  await Est.put(env, CHAVE, JSON.stringify(r));
  await anotarGasto(env, lidas);
  return r;
}

const guardado = async (env: Env): Promise<Juntos | null> => { try { return JSON.parse((await Est.get(env, CHAVE)) ?? "null"); } catch { return null; } };
/** Para a loja: só os números dos produtos. */
export const juntosDaLoja = async (env: Env) => (await guardado(env))?.p ?? {};
/** Para o painel: quando foi feito, quantas vendas e os pares mais comprados. */
export async function juntosDoPainel(env: Env) {
  const r = (await guardado(env)) ?? (await apurarJuntos(env));
  return { em: r.em, dias: DIAS, clientes: CLIENTES, vendas: r.vendas, produtos: Object.keys(r.p).length, pares: r.pares };
}
