// Preço de custo no painel (Fernando, 28/12): "eu preciso ter acesso ao custo nos cadastros dos produtos", com permissão por pessoa.
// O custo vem do Olist (olist_itens, relido a cada hora) e NUNCA vai para a loja nem para o dados.json. Quem não pode ver nem recebe o número.
import type { Env, Raw } from "./tipos";
import type { Admin } from "./auth";
import { chaveSabor } from "./olist-v2";

/** O dono sempre vê. Consulta à parte do login: sem a coluna (migração 0080 ainda não aplicada), ninguém fica de fora do painel. */
export async function podeVerCusto(env: Env, a: Admin) {
  if (!a.papel || a.papel === "dono") return true;
  try { return !!(await env.DB.prepare("SELECT ver_custo FROM admins WHERE id=?").bind(a.id).first<{ ver_custo: number }>())?.ver_custo; }
  catch { return false; }
}

const cod = (c: unknown) => String(c ?? "").trim().toUpperCase();
/** Custo de cada produto e de cada sabor, em centavos: { custo, medio } ou null. Mesmo par de códigos da conferência do estoque. */
export async function custosDoPainel(env: Env) {
  const [its, ps] = await Promise.all([
    env.DB.prepare("SELECT olist_id, codigo, pai_id, grade, custo, custo_medio FROM olist_itens ORDER BY olist_id").all<Raw>(), // código repetido: vale o último cadastro
    env.DB.prepare("SELECT id, sku, olist_custo FROM produtos").all<Raw>(),
  ]);
  const porCodigo = new Map<string, Raw>(), filhos = new Map<number, Raw[]>();
  for (const i of its.results) {
    if (i.codigo) porCodigo.set(cod(i.codigo), i);
    if (i.pai_id) { const l = filhos.get(i.pai_id) ?? []; l.push(i); filhos.set(i.pai_id, l); }
  }
  const prod = new Map(ps.results.map((p) => [Number(p.id), p]));
  const real = (v: unknown) => (Number(v) > 0 ? Number(v) : null); // zero é "não cadastrado", não um produto de graça
  const valor = (i?: Raw) => { const medio = real(i?.custo_medio), custo = real(i?.custo) ?? medio; return custo == null ? null : { custo, medio }; };
  return {
    de(id: number, rotulo?: string, sku?: string | null) {
      const p = prod.get(Number(id)), pai = porCodigo.get(cod(p?.sku));
      let i: Raw | undefined;
      if (rotulo != null) {
        const kids = pai ? filhos.get(pai.olist_id) ?? [] : [], k = chaveSabor(rotulo);
        i = (sku ? porCodigo.get(cod(sku)) : undefined) ?? kids.find((x) => chaveSabor(x.grade) === k) ?? kids.find((x) => String(x.grade ?? "").split(" / ").map(chaveSabor).includes(k));
      }
      return valor(i) ?? valor(pai) ?? valor({ custo: p?.olist_custo });
    },
  };
}

// As notas de entrada guardam o custo de cada item: saem sem ele para quem não pode ver e, quando essa pessoa grava, o número guardado fica.
const DA_NOTA = ["tot"], DO_ITEM = ["cu", "c0", "c1"];
const sem = (o: Raw, campos: string[]) => Object.fromEntries(Object.entries(o ?? {}).filter(([k]) => !campos.includes(k)));
export function estadoSemCusto(e: Raw) {
  if (!e.nfNotas) return e;
  return { ...e, nfNotas: Object.fromEntries(Object.entries(e.nfNotas as Raw).map(([k, n]) => [k, n && { ...sem(n as Raw, DA_NOTA), semCusto: true, itens: ((n as Raw).itens ?? []).map((r: Raw) => sem(r, DO_ITEM)) }])) };
}
export function devolverCusto(novas: Raw, guardadas: Raw) {
  return Object.fromEntries(Object.entries(novas ?? {}).map(([k, n]) => {
    const g = guardadas?.[k] as Raw | undefined;
    if (!n || !g) return [k, n];
    const pega = (o: Raw, campos: string[]) => Object.fromEntries(campos.filter((c) => o?.[c] !== undefined).map((c) => [c, o[c]]));
    return [k, { ...sem(n as Raw, ["semCusto"]), ...pega(g, DA_NOTA), itens: ((n as Raw).itens ?? []).map((r: Raw, i: number) => { const v = g.itens?.[i]; return v && v.sku === r.sku && v.vi === r.vi ? { ...r, ...pega(v, DO_ITEM) } : r; }) }];
  }));
}
