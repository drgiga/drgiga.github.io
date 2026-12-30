// Lista de Pedidos do painel com o banco real (30/12). SÓ LEITURA (qualquer comando que não seja SELECT é recusado aqui)
// e só CONTAGENS no registro, que é público: nenhum nome, telefone, valor ou número de pedido.
// uso: node conferir/pedidos-lista.mjs servidor.mjs   (src/index.ts empacotado, com pedidosCompletos exportado)
import { writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
const { CLOUDFLARE_API_TOKEN: T, CLOUDFLARE_ACCOUNT_ID: C, BANCO } = process.env;
const limpa = (e) => String(e?.message ?? e).replace(/["'][^"']*["']/g, "'…'").replace(/\d{4,}/g, "#").slice(0, 200);
async function ler(sql, params = []) {
  if (!/^\s*SELECT\b/i.test(sql) || /;\s*\S/.test(sql)) throw new Error("recusado: só leitura");
  const r = await fetch(`https://api.cloudflare.com/client/v4/accounts/${C}/d1/database/${BANCO}/query`, { method: "POST", headers: { Authorization: `Bearer ${T}`, "Content-Type": "application/json" }, body: JSON.stringify({ sql, params }) });
  const j = await r.json();
  if (!j.success) throw new Error("D1_ERROR: " + (j.errors?.[0]?.message ?? r.status));
  return j.result[0];
}
const prepare = (sql, p = []) => ({ bind: (...x) => prepare(sql, x), all: () => ler(sql, p), first: async (c) => { const l = (await ler(sql, p)).results[0] ?? null; return c && l ? l[c] : l; }, run: () => { throw new Error("recusado: só leitura"); } });
const env = { DB: { prepare, batch: () => { throw new Error("recusado: só leitura"); } } };
const conta = async (t, sql) => { try { console.log(t, JSON.stringify((await ler(sql)).results)); } catch (e) { console.log(t, "ERRO", limpa(e)); } };
await conta("pedidos:", "SELECT COUNT(*) AS total, SUM(teste=1) AS testes FROM pedidos");
await conta("por situação:", "SELECT situacao, teste, COUNT(*) AS n FROM pedidos GROUP BY 1,2 ORDER BY 1,2");
await conta("eventos:", "SELECT COUNT(*) AS n FROM pedido_eventos");
await conta("Olist 60 dias:", "SELECT COUNT(*) AS n FROM olist_pedidos WHERE data >= date('now','-60 days')");
await conta("testes excluídos hoje:", "SELECT acao, COUNT(*) AS n FROM auditoria WHERE entidade LIKE 'pedido%' AND em >= date('now','-1 day') GROUP BY 1");
await conta("coluna do histórico:", "SELECT COUNT(*) AS n FROM (SELECT COALESCE((SELECT nome FROM admins WHERE email=por), por) AS por FROM pedido_eventos)");
await conta("devolvidos:", "SELECT COUNT(*) AS n FROM pagamentos_devolvidos");
const { pedidosCompletos } = await import(pathToFileURL(resolve(process.argv[2])));
try {
  const t = Date.now(), r = await pedidosCompletos(env);
  if (process.env.LISTA) writeFileSync(process.env.LISTA, JSON.stringify(r));
  console.log("lista inteira: ok |", Date.now() - t, "ms | itens:", r.itens.length, "| testes:", r.itens.filter((p) => p.teste).length, "| vendas do Olist:", r.olist.length, "| marketplace:", r.olist.filter((o) => o.mkt).length);
} catch (e) { console.log("lista inteira: ERRO", limpa(e)); process.exitCode = 1; }
