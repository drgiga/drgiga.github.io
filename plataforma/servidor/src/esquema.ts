// Confere se as migrações novas já estão no banco (22/12): o código pode subir antes delas quando o banco grátis
// está no limite do dia. Sem elas, as tarefas de fundo que dependem delas ficam paradas (em vez de varrer tabelas).
import type { Env } from "./tipos";
let visto: { t: number; ok: Record<string, boolean> } | null = null;
export async function temEsquema(env: Env, nome: "pend_pedidos" | "gtin" | "vinculo") {
  if (!visto || Date.now() - visto.t > 10 * 60_000) {
    const ix = await env.DB.prepare("SELECT name FROM sqlite_master WHERE name IN ('olist_pedidos_pend','olist_itens_gtin','olist_pedido_origem_contato')").all<{ name: string }>();
    const n = new Set(ix.results.map((x) => x.name));
    visto = { t: Date.now(), ok: { pend_pedidos: n.has("olist_pedidos_pend"), gtin: n.has("olist_itens_gtin"), vinculo: n.has("olist_pedido_origem_contato") } };
  }
  return visto.ok[nome];
}
