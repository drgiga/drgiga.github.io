// Prova de leitura do aplicativo do Olist (API v3), 23/12. A extensão de estoque em tempo real (v2) e os webhooks exigem
// plano Evoluir; a v3 tem GET /estoque?dataAlteracao=... (lista só o que mudou, 100 por chamada, com depósitos). Se isso
// funcionar no plano Crescer, a loja acompanha o Olist com 1 chamada por minuto. Esta prova só LÊ e guarda contagens
// (nenhum nome, preço ou cliente) em estado_sync "olist3:prova", para conferir antes de trocar a leitura.
import { Est } from "./estado-sync";
import { olist } from "./olist";
import { pedirReleitura } from "./olist-v2";
import type { Env, Raw } from "./tipos";

/** "Y-m-d H:i:s" no horário de Recife (o Olist trabalha no horário local). */
export function horaOlist(ms: number) {
  const d = new Date(ms - 3 * 3_600_000).toISOString();
  return `${d.slice(0, 10)} ${d.slice(11, 19)}`;
}

async function mudadosDesde(env: Env, ms: number) {
  const pg = await olist(env, "GET", `/estoque?dataAlteracao=${encodeURIComponent(horaOlist(ms))}&limit=100`);
  return { total: Number(pg?.paginacao?.total ?? (pg?.itens ?? []).length), itens: (pg?.itens ?? []) as Raw[] };
}

export async function provaOlistV3(env: Env): Promise<Raw> {
  const r: Raw = { em: new Date().toISOString(), ok: false };
  try {
    r.totalSemFiltro = Number((await olist(env, "GET", "/estoque?limit=1"))?.paginacao?.total ?? 0);
    const dia = await mudadosDesde(env, Date.now() - 86_400_000);
    r.mudados24h = dia.total;
    r.mudados2h = (await mudadosDesde(env, Date.now() - 2 * 3_600_000)).total;
    r.comDepositos = dia.itens.filter((i) => Array.isArray(i.depositos) && i.depositos.length).length;
    // confere com o saldo que a leitura da v2 guardou (mesmo id de produto no Olist)
    let iguais = 0, diferentes = 0, semPar = 0;
    for (const i of dia.itens) {
      const v2 = await env.DB.prepare("SELECT saldo FROM olist_itens WHERE olist_id=?").bind(Number(i.idProduto)).first<Raw>();
      if (!v2) semPar++; else if (Number(i.saldo) === Number(v2.saldo)) iguais++; else diferentes++;
    }
    Object.assign(r, { conferidos: dia.itens.length, iguaisV2: iguais, diferentesV2: diferentes, semParV2: semPar, ok: true });
  } catch (e: any) {
    r.erro = String(e?.message ?? e).slice(0, 300);
  }
  await Est.put(env, "olist3:prova", JSON.stringify(r));
  return r;
}

/** A cada minuto (23/12): pergunta à API v3 o que mudou desde a última vez (com 2 min de folga) e põe esses itens na
 *  frente da releitura da v2, que continua sendo quem grava o saldo (caminho já provado: vazio nunca zera etc.).
 *  Só leitura. Erro aqui não para nada: a releitura em rodízio segue cobrindo tudo. */
export async function mudancasOlistV3(env: Env): Promise<number> {
  const inicio = Date.now();
  const desde = Date.parse((await Est.get(env, "olist3:desde")) ?? "") || inicio - 10 * 60_000;
  let chamadas = 0;
  try {
    const ids: string[] = [];
    for (let offset = 0; offset < 300; offset += 100) {
      const pg = await olist(env, "GET", `/estoque?dataAlteracao=${encodeURIComponent(horaOlist(desde - 2 * 60_000))}&limit=100&offset=${offset}`); chamadas++;
      for (const i of (pg?.itens ?? []) as Raw[]) if (Number(i.idProduto) > 0) ids.push("#" + Number(i.idProduto));
      if ((pg?.itens ?? []).length < 100) break;
    }
    if (ids.length) await pedirReleitura(env, ids);
    await Est.put(env, "olist3:desde", new Date(inicio).toISOString());
    await Est.put(env, "olist3:ultima", JSON.stringify({ em: new Date(inicio).toISOString(), mudados: ids.length }));
  } catch (e: any) {
    await Est.put(env, "olist3:ultima", JSON.stringify({ em: new Date(inicio).toISOString(), erro: String(e?.message ?? e).slice(0, 200) }));
  }
  return chamadas;
}
