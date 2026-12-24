// Ponte banco <-> dados.json. importar() copia o dados.json atual para o banco; exportar() monta
// um dados.json a partir do banco. A ida e volta é EXATA (testes/catalogo.test.ts): o site não
// percebe diferença, então a aparência da loja não muda por causa do banco.
import type { Env, Raw } from "./tipos";
import { agora } from "./util";
import { abrirComBanco, selado } from "./selo";

const CHUNK = 80;
async function emLotes(env: Env, stmts: D1PreparedStatement[]) {
  for (let i = 0; i < stmts.length; i += CHUNK) await env.DB.batch(stmts.slice(i, i + CHUNK));
}

export async function importar(env: Env, dados: Raw, por: string) {
  const t = agora();
  const st: D1PreparedStatement[] = [
    env.DB.prepare("DELETE FROM variacoes"), env.DB.prepare("DELETE FROM produtos"),
    env.DB.prepare("DELETE FROM categorias"), env.DB.prepare("DELETE FROM config"),
  ];
  const cfg = { ...(dados.config ?? {}) };
  if (cfg.cupons?.some?.(selado)) {
    const r = await env.DB.prepare("SELECT valor FROM config WHERE chave='cupons'").first<{ valor: string }>();
    cfg.cupons = await abrirComBanco(cfg.cupons, r ? JSON.parse(r.valor) : []);
  }
  st.push(env.DB.prepare("INSERT INTO config (chave, valor, atualizado_em, atualizado_por) VALUES (?,?,?,?)").bind("__ordem", JSON.stringify(Object.keys(cfg)), t, por));
  for (const [k, v] of Object.entries(cfg)) {
    if (k === "categorias") continue; // vai para a tabela categorias
    st.push(env.DB.prepare("INSERT INTO config (chave, valor, atualizado_em, atualizado_por) VALUES (?,?,?,?)").bind(k, JSON.stringify(v), t, por));
  }
  (cfg.categorias ?? []).forEach((c: Raw, i: number) => {
    const { subcategorias, ...resto } = c;
    st.push(env.DB.prepare("INSERT INTO categorias (chave, nome, pai, ordem, visivel, extra, atualizado_em) VALUES (?,?,?,?,?,?,?)").bind(c.chave, c.rotulo ?? c.chave, "", i, 1, JSON.stringify({ ...resto, _temSub: Array.isArray(subcategorias) }), t));
    (subcategorias ?? []).forEach((s: Raw, j: number) => {
      st.push(env.DB.prepare("INSERT INTO categorias (chave, nome, pai, ordem, visivel, extra, atualizado_em) VALUES (?,?,?,?,?,?,?)").bind(s.chave, s.rotulo ?? s.chave, c.chave, j, 1, JSON.stringify(s), t));
    });
  });
  (dados.produtos ?? []).forEach((p: Raw, i: number) => {
    st.push(env.DB.prepare("INSERT INTO produtos (id, sku, nome, marca, categoria, preco, preco_promo, estoque, ativo, ordem, extra, atualizado_em) VALUES (?,?,?,?,?,?,?,?,?,?,?,?)")
      .bind(p.id, p.sku, p.n, p.b ?? null, p.c ?? null, p.pr, p.pp ?? null, p.st ?? null, p.at === false ? 0 : 1, i, JSON.stringify(p), t));
    (p.v ?? []).forEach((v: Raw, j: number) => {
      st.push(env.DB.prepare("INSERT INTO variacoes (produto_id, rotulo, sku, preco, preco_promo, estoque, ordem, extra) VALUES (?,?,?,?,?,?,?,?)")
        .bind(p.id, v.l, v.sku ?? null, v.pr ?? null, v.pp ?? null, v.st ?? null, j, JSON.stringify(v)));
    });
  });
  // apaga tudo e reinsere numa sequência de lotes; se um lote falhar, a função lança erro
  await emLotes(env, st);
  return { produtos: dados.produtos?.length ?? 0, categorias: (cfg.categorias ?? []).length };
}

export async function exportar(env: Env): Promise<Raw> {
  const cfgRows = (await env.DB.prepare("SELECT chave, valor FROM config").all<{ chave: string; valor: string }>()).results;
  const cfgMap = Object.fromEntries(cfgRows.map((r) => [r.chave, JSON.parse(r.valor)]));
  const ordem: string[] = cfgMap.__ordem ?? [];
  delete cfgMap.__ordem;
  const cats = (await env.DB.prepare("SELECT chave, nome, pai, ordem, extra FROM categorias ORDER BY ordem").all<Raw>()).results;
  const principais = cats.filter((c) => !c.pai).map((c) => {
    const { _temSub, ...ex } = JSON.parse(c.extra);
    const subs = cats.filter((s) => s.pai === c.chave).map((s) => ({ ...JSON.parse(s.extra), chave: s.chave, rotulo: s.nome }));
    return { ...ex, chave: c.chave, rotulo: c.nome, ...(_temSub || subs.length ? { subcategorias: subs } : {}) };
  });
  const config: Raw = {};
  for (const k of ordem) if (k === "categorias") config.categorias = principais; else if (k in cfgMap) config[k] = cfgMap[k];
  for (const k of Object.keys(cfgMap)) if (!(k in config)) config[k] = cfgMap[k];
  if (!("categorias" in config) && principais.length) config.categorias = principais;

  const prods = (await env.DB.prepare("SELECT * FROM produtos ORDER BY ordem, id").all<Raw>()).results;
  const vars = (await env.DB.prepare("SELECT * FROM variacoes ORDER BY produto_id, ordem").all<Raw>()).results;
  const porProd = new Map<number, Raw[]>();
  for (const v of vars) (porProd.get(v.produto_id) ?? porProd.set(v.produto_id, []).get(v.produto_id)!).push(v);
  const produtos = prods.map((r) => {
    const p = JSON.parse(r.extra);
    p.id = r.id; p.sku = r.sku; p.n = r.nome; p.b = r.marca; p.c = r.categoria;
    p.pr = r.preco; p.pp = r.preco_promo; p.st = r.estoque;
    if (r.ativo) { if (p.at === false) p.at = true; } else p.at = false;
    const vs = porProd.get(r.id);
    if (vs?.length || Array.isArray(p.v)) {
      p.v = (vs ?? []).filter((v) => v.ativo).map((v) => {
        const o = JSON.parse(v.extra);
        o.l = v.rotulo; o.st = v.estoque; o.pr = v.preco; o.pp = v.preco_promo;
        if (v.sku) o.sku = v.sku;
        return o;
      });
    }
    return p;
  });
  return { produtos, config };
}
