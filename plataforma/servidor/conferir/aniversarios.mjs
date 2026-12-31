// As datas de aniversário do painel batem com o cadastro do Olist? (Fernando, 31/12). Só leitura.
// O registro do workflow é público: aqui só se imprime CONTAGEM, nunca data, nome, telefone ou número de cadastro.
import { execFileSync } from "node:child_process";
import { pathToFileURL } from "node:url";

export const isoDeBR = (d) => { const m = String(d ?? "").match(/^(\d{2})\/(\d{2})\/(\d{4})/); return m ? `${m[3]}-${m[2]}-${m[1]}` : null; }; // igual a src/olist-v2-clientes.ts
const valida = (s) => /^\d{4}-\d{2}-\d{2}$/.test(s) && !Number.isNaN(Date.parse(s + "T00:00:00Z")) && new Date(s + "T00:00:00Z").toISOString().slice(0, 10) === s;

/** Conta sinais de data que não é aniversário de verdade. l = [{ n: 'AAAA-MM-DD', criado }] */
export function contar(l, ano) {
  const r = { total: l.length, invalidas: 0, menorDe10: 0, maisDe100: 0, primeiroDeJaneiro: 0, igualAoCadastro: 0, diaAte12: 0 }, datas = new Map(), mes = Array(12).fill(0);
  for (const { n, criado } of l) {
    if (!valida(n)) { r.invalidas++; continue; }
    const a = +n.slice(0, 4), d = +n.slice(8);
    if (a > ano - 10) r.menorDe10++;
    if (a < ano - 100) r.maisDe100++;
    if (n.slice(5) === "01-01") r.primeiroDeJaneiro++;
    if (criado && n.slice(5) === String(criado).slice(5, 10)) r.igualAoCadastro++; // mesmo dia e mês em que foi cadastrado: ao acaso seria 1 em 365
    if (d <= 12) r.diaAte12++; // ao acaso, uns 39%
    mes[+n.slice(5, 7) - 1]++; datas.set(n, (datas.get(n) ?? 0) + 1);
  }
  const rep = [...datas.values()].sort((x, y) => y - x);
  return { ...r, porMes: mes.join(" "), mesmaDataCompletaEmMaisDe3: rep.filter((x) => x > 3).length, maiorRepeticao: rep[0] ?? 0 };
}
/** Uma ficha: o que está no banco x o que o Olist responde agora. */
export function comparar(banco, resposta) {
  const o = isoDeBR(resposta), cru = String(resposta ?? "").trim();
  if (cru && !o) return "o Olist devolveu em formato que não lemos: " + cru.replace(/\d/g, "9").replace(/[^9/\-: T]/g, "x").slice(0, 20);
  if ((banco || null) === o) return o ? "igual, com data" : "igual, sem data nos dois";
  if (!banco) return "o Olist tem a data e o painel não";
  if (!o) return "o painel tem a data e o Olist não";
  if (banco.slice(5) === o.slice(5)) return "mesmo dia e mês, ano diferente";
  if (banco.slice(5, 7) === o.slice(8) && banco.slice(8) === o.slice(5, 7)) return "DIA E MÊS TROCADOS";
  return Math.abs(Date.parse(banco) - Date.parse(o)) <= 864e5 ? "UM DIA DE DIFERENÇA" : "data diferente";
}

function q(sql) {
  try { return JSON.parse(execFileSync("npx", ["wrangler", "d1", "execute", "drgiga", "--remote", "--json", "--command", sql], { encoding: "utf8", maxBuffer: 2e8, stdio: ["ignore", "pipe", "ignore"] }))[0].results; }
  catch { throw new Error("a leitura falhou"); } // sem a resposta, que pode ter dado de cliente
}
const mostrar = (t, o) => { console.log(`=== ${t} ===`); for (const [k, v] of Object.entries(o)) console.log(`${k}: ${v}`); };

async function principal() {
  const VIVO = "COALESCE(situacao,'') NOT LIKE 'E%' AND sumiu_em IS NULL";
  mostrar("cadastros do Olist na nossa cópia", q(`SELECT COUNT(*) cadastros, SUM(COALESCE(tipo,'')<>'J') pessoas, SUM(nascimento IS NOT NULL) com_data, SUM(COALESCE(tipo,'')<>'J' AND nascimento IS NOT NULL) pessoas_com_data, SUM(detalhe_ok=0) ficha_ainda_nao_relida FROM olist_contatos WHERE ${VIVO}`)[0]);
  mostrar("sinais de data que não é aniversário", contar(q(`SELECT nascimento n, criado FROM olist_contatos WHERE ${VIVO} AND nascimento IS NOT NULL`), new Date().getFullYear()));
  mostrar("clube", q("SELECT COUNT(*) participantes, SUM(nascimento IS NOT NULL) com_data FROM clube_membros WHERE teste=0 AND estado<>'saiu'")[0]);
  mostrar("anotado na ficha do painel", q("SELECT COUNT(*) fichas, SUM(COALESCE(json_extract(CASE WHEN j.type='object' THEN j.value ELSE '{}' END,'$.nasc'),'')<>'') com_data, SUM(json_extract(CASE WHEN j.type='object' THEN j.value ELSE '{}' END,'$.nasc')='') apagadas FROM painel_estado p, json_each(p.valor) j WHERE p.chave='clExtra' AND j.type='object' AND json_type(CASE WHEN j.type='object' THEN j.value ELSE '{}' END,'$.nasc') IS NOT NULL")[0] ?? {});
  mostrar("leitura do Olist", Object.fromEntries(q("SELECT chave, valor, em FROM estado_sync WHERE chave IN ('olist2c:fase','olist2c:desde','olist2c:lido')").map((x) => [x.chave, x.valor])));

  // amostra ao acaso: metade com data, metade sem. A loja usa o mesmo limite por minuto, por isso a espera
  const am = [...q(`SELECT olist_id id, nascimento n, tipo FROM olist_contatos WHERE ${VIVO} AND detalhe_ok=1 AND nascimento IS NOT NULL ORDER BY RANDOM() LIMIT 60`), ...q(`SELECT olist_id id, nascimento n, tipo FROM olist_contatos WHERE ${VIVO} AND detalhe_ok=1 AND nascimento IS NULL AND COALESCE(tipo,'')<>'J' ORDER BY RANDOM() LIMIT 60`)], n = {};
  let feitas = 0;
  for (const c of am) {
    await new Promise((ok) => setTimeout(ok, 8000));
    const r = await fetch("https://api.tiny.com.br/api2/contato.obter.php", { method: "POST", body: new URLSearchParams({ token: process.env.OLIST_TOKEN, formato: "json", id: c.id }) }).catch(() => null);
    const o = (await r?.json().catch(() => null))?.retorno;
    if (r?.status === 429 || Number(o?.codigo_erro) === 6 || /excedid|bloquead/i.test(JSON.stringify(o?.erros ?? ""))) { console.log("parou: o Olist avisou que passou do limite por minuto"); break; } // para não pausar a leitura da loja
    feitas++;
    const k = !o?.contato ? `não deu para perguntar (erro ${Number(o?.codigo_erro) || "sem código"})` : !("data_nascimento" in o.contato) ? "A RESPOSTA NÃO TEM O CAMPO DE NASCIMENTO" : comparar(c.n, o.contato.data_nascimento);
    n[`${c.n ? "com data no painel" : "sem data no painel"} -> ${k}`] = (n[`${c.n ? "com data no painel" : "sem data no painel"} -> ${k}`] ?? 0) + 1;
  }
  mostrar(`amostra perguntada ao Olist agora (${feitas} de ${am.length})`, n);
}
if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) principal().catch((e) => { console.error("::error::" + (/^a leitura falhou$/.test(e?.message) ? e.message : "a conferência falhou")); process.exit(1); });
