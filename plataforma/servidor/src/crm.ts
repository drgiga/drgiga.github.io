// CRM do painel (Fernando, 28/12): histórico de cada cliente num lugar só. Toda mensagem aberta pelo painel, de qualquer
// ferramenta, vira um registro aqui; assim uma ferramenta sabe o que a outra já mandou.
import type { Env, Raw } from "./tipos";
import { ErroUsuario, agora } from "./util";
import { entregarAPessoa } from "./avisos";

const TIPOS = ["nota", "lembrete", "msg", "conversa", "neg", "pular"];
// etapa da negociação: "fechou" e "nao" são fixas; as abertas são do dono (painel_estado > recompra > etapas)
const LIMITE = 5000; // os mais novos; lembrete e negociação em aberto vêm sempre
const ESPERAS_MIN = [0, 5, 15, 30, 60]; // aviso que não chegou a nenhum aparelho tenta de novo

export async function listarCrm(env: Env) {
  const itens = (await env.DB.prepare(`SELECT id, tipo, cliente, fone, nome, texto, quando, avisar_em, feito_em, etapa, etapa_em, valor, motivo, (SELECT nome FROM admins WHERE email=por) AS por, criado_em FROM crm_registros
    WHERE id IN (SELECT id FROM crm_registros ORDER BY criado_em DESC LIMIT ${LIMITE}) OR (tipo='lembrete' AND feito_em IS NULL) OR (tipo='neg' AND etapa NOT IN ('fechou','nao')) ORDER BY criado_em DESC`).all<Raw>()).results;
  // com uma pessoa só no painel, o nome em cada linha não ajuda
  const varios = (await env.DB.prepare("SELECT COUNT(DISTINCT por) AS n FROM crm_registros WHERE por<>'Avise-me'").first<{ n: number }>())!.n > 1;
  const et = await env.DB.prepare("SELECT json_extract(valor, '$.etapas') AS e, json_extract(valor, '$.fila') AS f FROM painel_estado WHERE chave='recompra'").first<{ e: string | null; f: string | null }>();
  return { itens: varios ? itens : itens.map((x) => ({ ...x, por: null })), etapas: et?.e ? JSON.parse(et.e) : null, fila: et?.f ? JSON.parse(et.f) : null };
}

const dataHora = (v: unknown, campo: string) => {
  if (v == null || v === "") return null;
  const t = Date.parse(String(v));
  if (!Number.isFinite(t)) throw new ErroUsuario(`Data inválida: ${campo}.`);
  return new Date(t).toISOString();
};

const conferirTexto = (x: string) => { if (!x || x.length > 500) throw new ErroUsuario("O texto precisa ter de 1 a 500 letras."); };
const conferirDia = (x: string) => { if (!/^\d{4}-\d{2}-\d{2}$/.test(x) || !Number.isFinite(Date.parse(x))) throw new ErroUsuario("Escolha o dia do lembrete."); };

const conferirEtapa = (x: unknown) => { if (typeof x !== "string" || !/^[a-z0-9]{2,20}$/.test(x)) throw new ErroUsuario("Etapa inválida."); return x as string; };
const conferirValor = (x: unknown) => {
  if (x == null || x === "") return null;
  if (!Number.isInteger(x) || (x as number) < 0 || (x as number) > 100_000_000) throw new ErroUsuario("Valor inválido.");
  return x as number;
};
const conferirMotivo = (x: unknown) => String(x ?? "").trim().slice(0, 80) || null;
// hora do futuro não vale: o registro não pode parecer mais novo do que é
const passado = (v: unknown, campo: string, t: string) => { const x = dataHora(v, campo) ?? t; return x > t ? t : x; };

/** Grava só o que veio: itens novos inteiros, só os campos mexidos dos que já existem, e os números dos apagados. Dois aparelhos abertos não se atropelam. */
export async function salvarCrm(env: Env, b: Raw, por: string) {
  const itens = b?.itens ?? [], mudar = b?.mudar ?? [], apagar = b?.apagar ?? [];
  if (![itens, mudar, apagar].every(Array.isArray) || itens.length + mudar.length + apagar.length > 200) throw new ErroUsuario("Dados inválidos.");
  const t = agora(), idOk = (x: unknown) => typeof x === "string" && /^[\w-]{8,40}$/.test(x);
  if (![...[...itens, ...mudar].map((i: Raw) => i?.id), ...apagar].every(idOk)) throw new ErroUsuario("Dados inválidos.");
  const linhas = itens.map((i: Raw) => {
    const texto = String(i.texto ?? "").trim(), nome = String(i.nome ?? "").trim().slice(0, 120), cliente = String(i.cliente ?? "");
    if (!TIPOS.includes(i.tipo) || !cliente || cliente.length > 40) throw new ErroUsuario("Dados inválidos.");
    conferirTexto(texto);
    const lemb = i.tipo === "lembrete", neg = i.tipo === "neg", quando = lemb || i.tipo === "pular" ? String(i.quando ?? "") : null;
    if (quando != null) conferirDia(quando);
    const em = passado(i.em, "registro", t); // o painel manda a hora do toque: numa volta da internet, o registro não pode parecer de agora
    return env.DB.prepare(`INSERT INTO crm_registros (id, tipo, cliente, fone, nome, texto, quando, avisar_em, feito_em, por, criado_em, atualizado_em, etapa, etapa_em, valor, motivo) VALUES (?1,?2,?3,?4,?5,?6,?7,?8,?9,?10,?11,?12,?13,?14,?15,?16)
      ON CONFLICT(id) DO UPDATE SET texto=excluded.texto, quando=excluded.quando, feito_em=excluded.feito_em, atualizado_em=excluded.atualizado_em,
        etapa=excluded.etapa, etapa_em=excluded.etapa_em, valor=excluded.valor, motivo=excluded.motivo,
        avisado_em=CASE WHEN crm_registros.avisar_em IS excluded.avisar_em THEN crm_registros.avisado_em END,
        tentativas=CASE WHEN crm_registros.avisar_em IS excluded.avisar_em THEN crm_registros.tentativas ELSE 0 END, avisar_em=excluded.avisar_em`)
      .bind(i.id, i.tipo, cliente, /^\d{8}$/.test(i.fone ?? "") ? i.fone : null, nome, texto, quando, lemb ? dataHora(i.avisar, "aviso") : null, lemb ? dataHora(i.feito, "feito") : null, por, em, t,
        neg ? conferirEtapa(i.etapa) : null, neg ? passado(i.etapaEm, "etapa", t) : null, neg ? conferirValor(i.valor) : null, neg ? conferirMotivo(i.motivo) : null);
  });
  // só os campos mexidos: o que o outro aparelho mudou no mesmo registro continua. Registro já apagado não volta.
  const mudancas = mudar.map((m: Raw) => {
    const set: string[] = ["atualizado_em=?"], v: unknown[] = [t], tem = (k: string) => Object.hasOwn(m, k);
    if (tem("texto")) { const x = String(m.texto ?? "").trim(); conferirTexto(x); set.push("texto=?"); v.push(x); }
    if (tem("quando")) { conferirDia(String(m.quando ?? "")); set.push("quando=?"); v.push(m.quando); }
    if (tem("feito")) { set.push("feito_em=?"); v.push(dataHora(m.feito, "feito")); }
    if (tem("avisar")) { const a = dataHora(m.avisar, "aviso"); set.push("avisado_em=CASE WHEN avisar_em IS ? THEN avisado_em END", "tentativas=CASE WHEN avisar_em IS ? THEN tentativas ELSE 0 END", "avisar_em=?"); v.push(a, a, a); }
    if (tem("etapa")) { set.push("etapa=?"); v.push(conferirEtapa(m.etapa)); }
    if (tem("etapaEm")) { set.push("etapa_em=?"); v.push(passado(m.etapaEm, "etapa", t)); }
    if (tem("valor")) { set.push("valor=?"); v.push(conferirValor(m.valor)); }
    if (tem("motivo")) { set.push("motivo=?"); v.push(conferirMotivo(m.motivo)); }
    return env.DB.prepare(`UPDATE crm_registros SET ${set.join(", ")} WHERE id=?${["quando", "feito", "avisar"].some(tem) ? " AND tipo='lembrete'" : ""}${["etapa", "etapaEm", "valor", "motivo"].some(tem) ? " AND tipo='neg'" : ""}`).bind(...v, m.id);
  });
  const st = [...linhas, ...mudancas, ...apagar.map((id: string) => env.DB.prepare("DELETE FROM crm_registros WHERE id=?").bind(id))];
  if (st.length) await env.DB.batch(st);
  return { ok: true };
}

/** A cada minuto: lembrete cuja hora chegou vai para os aparelhos com aviso ligado no sino. Vários juntos viram um aviso só. */
export async function avisarLembretes(env: Env, t = Date.now()) {
  const iso = new Date(t).toISOString();
  const l = (await env.DB.prepare("SELECT id, nome, texto, avisar_em, tentativas, por FROM crm_registros WHERE avisar_em<=? AND avisar_em IS NOT NULL AND avisado_em IS NULL AND feito_em IS NULL ORDER BY avisar_em LIMIT 50").bind(iso).all<Raw>()).results
    .filter((x) => t >= Date.parse(x.avisar_em) + ESPERAS_MIN[Math.min(x.tentativas, ESPERAS_MIN.length - 1)] * 60_000);
  if (!l.length) return 0;
  // quem marcar primeiro avisa: duas passadas ao mesmo tempo não repetem
  const r = await env.DB.batch(l.map((x) => env.DB.prepare("UPDATE crm_registros SET avisado_em=?, tentativas=tentativas+1 WHERE id=? AND avisado_em IS NULL").bind(iso, x.id)));
  const meus = l.filter((_, i) => r[i].meta.changes);
  if (!meus.length) return 0;
  const nome = (x: Raw) => String(x.nome).trim().split(/\s+/)[0] || "cliente"; // só o primeiro nome: aparece na tela bloqueada
  for (const por of new Set(meus.map((x) => x.por as string))) { // cada um recebe os seus
    const dela = meus.filter((x) => x.por === por), um = dela.length === 1;
    const chegou = await entregarAPessoa(env, por, { titulo: um ? `Lembrete: ${nome(dela[0])}` : `${dela.length} lembretes para agora`, texto: um ? String(dela[0].texto).slice(0, 140) : [...new Set(dela.map(nome))].slice(0, 5).join(", "), tag: um ? dela[0].id : "lembretes", url: `/painel/?lembrete=${um ? dela[0].id : "hoje"}` },
      { titulo: "Lembrete da loja", texto: "Entre no painel para ver." });
    const denovo = chegou ? [] : dela.filter((x) => x.tentativas + 1 < ESPERAS_MIN.length);
    if (denovo.length) await env.DB.batch(denovo.map((x) => env.DB.prepare("UPDATE crm_registros SET avisado_em=NULL WHERE id=?").bind(x.id)));
  }
  return meus.length;
}
