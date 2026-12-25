// Estado das sincronizações (Olist) no D1, não no KV: o KV grátis tem limite de gravações por dia e 1 por segundo
// na mesma chave (a leitura a cada minuto estourou com erro 429 em 22/12).
// Transição: o que ainda não está no D1 é lido do KV antigo (só leitura), para não recomeçar leituras já feitas.
import type { Env } from "./tipos";

const APAGADO = "\u0000"; // apagar grava esta marca, para o valor antigo do KV não voltar
export const Est = {
  async get(env: Env, chave: string): Promise<string | null> {
    const r = await env.DB.prepare("SELECT valor FROM estado_sync WHERE chave=?").bind(chave).first<{ valor: string }>();
    if (r) return r.valor === APAGADO ? null : r.valor;
    return env.KV.get(chave);
  },
  async put(env: Env, chave: string, valor: string) {
    await env.DB.prepare("INSERT INTO estado_sync (chave, valor, em) VALUES (?,?,?) ON CONFLICT(chave) DO UPDATE SET valor=excluded.valor, em=excluded.em").bind(chave, valor, new Date().toISOString()).run();
  },
  async delete(env: Env, chave: string) {
    await Est.put(env, chave, APAGADO);
  },
};
