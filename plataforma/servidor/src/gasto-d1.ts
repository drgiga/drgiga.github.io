// Trava do banco grátis (22/12): o D1 grátis lê até 5 milhões de linhas por dia (zera 00:00 UTC). Passou disso, TUDO para:
// painel, estoque da loja e pedidos. As tarefas de fundo anotam quanto leram e param antes, deixando folga para o dia a dia.
import type { Env } from "./tipos";
import { Est } from "./estado-sync";

export const LIMITE_FUNDO = 2_000_000;   // carga de clientes, complemento do Olist
export const LIMITE_ESTOQUE = 3_500_000; // leitura e aplicação do estoque (mais importante)

const dia = () => new Date().toISOString().slice(0, 10);
export async function gastoHoje(env: Env) {
  try { const x = JSON.parse((await Est.get(env, "d1:gasto")) ?? "{}"); return x.dia === dia() ? Number(x.n) || 0 : 0; } catch { return 0; }
}
export async function anotarGasto(env: Env, linhas: number) {
  if (!(linhas > 0)) return;
  const n = (await gastoHoje(env)) + Math.round(linhas);
  await Est.put(env, "d1:gasto", JSON.stringify({ dia: dia(), n }));
}
export async function podeGastar(env: Env, limite: number) { return (await gastoHoje(env)) < limite; }
