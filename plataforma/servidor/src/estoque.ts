// Estoque: sincroniza nos dois sentidos com o Olist (regra final do Fernando, 20/12).
// Ajuste no painel vai para o Olist como ENTRADA ou SAÍDA (soma com o que acontece lá, sem apagar nada),
// a não ser que ele marque "só no site": aí vira ajuste local que se mantém por cima do número do Olist.
import type { Env, Raw } from "./tipos";
import { ErroUsuario, agora, auditar, auditarVarios } from "./util";
import { olist, OlistIncerto } from "./olist";
import { soltarAcabados } from "./trocar-sabor";
import { escritaOlistV2, parOlistV2, lancarEstoqueOlistV2, OlistIncertoV2 } from "./olist-v2";

const alvo = (id: number, rotulo: string | null) => rotulo
  ? { tab: "variacoes", onde: "produto_id=? AND rotulo=?", args: [id, rotulo] as unknown[] }
  : { tab: "produtos", onde: "id=?", args: [id] as unknown[] };

export async function ajustarEstoque(env: Env, b: Raw, por: string) {
  const id = Number(b.produtoId), rotulo = b.rotulo ? String(b.rotulo) : null;
  const modo = String(b.modo), q = Number(b.quantidade), soSite = !!b.soSite;
  if (!["E", "S", "B"].includes(modo)) throw new ErroUsuario("Escolha: chegou mercadoria, saída ou balanço.");
  if (!Number.isInteger(q) || q < 0 || q > 99999 || (modo !== "B" && q === 0)) throw new ErroUsuario("Quantidade inválida.", 400, "quantidade");
  const a = alvo(id, rotulo);
  const row = await env.DB.prepare(`SELECT estoque, reservado, olist_id${rotulo ? "" : ", (SELECT COUNT(*) FROM variacoes WHERE produto_id=produtos.id) AS nv"} FROM ${a.tab} WHERE ${a.onde}`).bind(...a.args).first<Raw>();
  if (!row) throw new ErroUsuario("Produto ou sabor não encontrado.", 404);
  if (!rotulo && row.nv > 0) throw new ErroUsuario("Esse produto tem sabores: ajuste o estoque de cada sabor.");
  const antes = row.estoque ?? 0;
  // Duas telas abertas: o painel manda o "antes" que mostrou; se mudou, avisa em vez de sobrescrever.
  if (b.antes != null && Number(b.antes) !== antes) throw new ErroUsuario(`O estoque mudou enquanto você editava: agora são ${antes} un. Confira e tente de novo.`, 409);
  const depois = modo === "E" ? antes + q : modo === "S" ? antes - q : q;
  if (depois < 0) throw new ErroUsuario(`Só há ${antes} un. Não dá para tirar ${q}.`, 400, "quantidade");
  if (depois < row.reservado) throw new ErroUsuario(`Há ${row.reservado} un. reservadas em pedidos abertos. O estoque não pode ficar abaixo disso.`, 409);
  const delta = depois - antes;
  if (delta === 0) return { antes, depois, olist: "nada mudou" };
  // Olist ainda não conectado (antes do balanço): o ajuste vale só na loja e NÃO entra na fila,
  // senão seria mandado ao Olist semanas depois, quando ligassem a conexão.
  const v2 = !(await env.KV.get("olist:tokens")) && !soSite ? await parOlistV2(env, id, rotulo) : null;
  const conectado = !!(await env.KV.get("olist:tokens")) || (!!v2 && (await escritaOlistV2(env, v2.codigo)));
  const status = soSite ? "so_site" : conectado ? "pendente" : "sem_olist";
  const res = await env.DB.batch([
    env.DB.prepare(`UPDATE ${a.tab} SET estoque=?, ajuste_local=ajuste_local+? WHERE ${a.onde} AND COALESCE(estoque,0)=?`).bind(depois, soSite ? delta : 0, ...a.args, antes),
    env.DB.prepare("INSERT INTO movimentos_estoque (produto_id, rotulo, tipo, quantidade, delta, antes, depois, motivo, por, em, olist_status) SELECT ?,?,?,?,?,?,?,?,?,?,? WHERE changes() > 0")
      .bind(id, rotulo, modo, q, delta, antes, depois, String(b.motivo ?? "").slice(0, 200) || null, por, agora(), status),
  ]);
  if (!res[0].meta.changes) throw new ErroUsuario("O estoque mudou enquanto você editava. Tente de novo.", 409);
  await soltarAcabados(env, [`${id}|${rotulo ?? ""}`]); // a loja disse o número: vale ele, não o "acabou" da separação
  await auditar(env, por, "estoque", `${id}${rotulo ? "|" + rotulo : ""}`, soSite ? `${modo} só no site` : modo, antes, depois);
  const envio = soSite ? null : await enviarPendentes(env);
  return { antes, depois, olist: soSite ? "só no site" : !conectado ? "só na loja (Olist não conectado)" : envio?.enviados ? "enviado" : envio?.motivo ?? "na fila" };
}

/** Manda ao Olist os ajustes do painel que ainda não foram. Só com OLIST_ESCRITA=ligado e Olist conectado. */
export async function enviarPendentes(env: Env): Promise<{ enviados: number; motivo?: string }> {
  if (!(await env.KV.get("olist:tokens")) && env.OLIST_TOKEN) return enviarPendentesV2(env);
  if (env.OLIST_ESCRITA !== "ligado") return { enviados: 0, motivo: "na fila (envio ao Olist desligado)" };
  if (!(await env.KV.get("olist:tokens"))) return { enviados: 0, motivo: "na fila (Olist não conectado)" };
  const pend = (await env.DB.prepare(`SELECT m.*, COALESCE(v.olist_id, p.olist_id) AS oid, COALESCE(v.olist_custo, p.olist_custo, 0) AS custo
    FROM movimentos_estoque m JOIN produtos p ON p.id=m.produto_id LEFT JOIN variacoes v ON v.produto_id=m.produto_id AND v.rotulo=m.rotulo
    WHERE m.olist_status IN ('pendente','erro') ORDER BY (COALESCE(v.olist_id, p.olist_id) IS NULL), m.id LIMIT 50`).all<Raw>()).results;
  let n = 0;
  for (const m of pend) {
    if (!m.oid) { if (m.olist_status === "pendente") await env.DB.prepare("UPDATE movimentos_estoque SET olist_status='erro', olist_erro=? WHERE id=?").bind("Produto/sabor sem par no Olist (SKU). Rode \"Atualizar do Olist\" antes.", m.id).run(); continue; }
    try {
      await olist(env, "POST", `/estoque/${m.oid}`, { tipo: m.delta > 0 ? "E" : "S", quantidade: Math.abs(m.delta), precoUnitario: (m.custo ?? 0) / 100, observacoes: `Painel Dr. Giga: ${m.motivo ?? "ajuste"} (${m.por})`.slice(0, 200) });
      await env.DB.batch([
        env.DB.prepare("UPDATE movimentos_estoque SET olist_status='enviado', olist_erro=NULL, enviado_em=? WHERE id=?").bind(agora(), m.id),
        // o Olist agora já tem esse ajuste: o "último número do Olist" anda junto
        env.DB.prepare(`UPDATE ${m.rotulo ? "variacoes" : "produtos"} SET olist_estoque=COALESCE(olist_estoque,0)+? WHERE ${m.rotulo ? "produto_id=? AND rotulo=?" : "id=?"}`).bind(m.delta, ...(m.rotulo ? [m.produto_id, m.rotulo] : [m.produto_id])),
      ]);
      n++;
    } catch (e: any) {
      // incerto: não reenvia sozinho (duplicaria no Olist); a loja confere lá e decide em "Ajustes sem confirmação"
      const incerto = e instanceof OlistIncerto;
      await env.DB.prepare("UPDATE movimentos_estoque SET olist_status=?, olist_erro=? WHERE id=?").bind(incerto ? "incerto" : "erro", (incerto ? "Não deu para confirmar se o Olist gravou. Confira o estoque lá e escolha: reenviar ou já gravou. " : "") + String(e?.message ?? e).slice(0, 250), m.id).run();
    }
  }
  return { enviados: n, motivo: n ? undefined : pend.length ? "erro ao enviar (ver histórico)" : undefined };
}

/** Desfaz o "só no site": a loja volta a mostrar o número do Olist. */
export async function zerarAjusteLocal(env: Env, id: number, rotulo: string | null, por: string) {
  const a = alvo(id, rotulo);
  const r = await env.DB.prepare(`SELECT estoque, reservado, ajuste_local, olist_estoque FROM ${a.tab} WHERE ${a.onde}`).bind(...a.args).first<Raw>();
  if (!r) throw new ErroUsuario("Produto ou sabor não encontrado.", 404);
  if (!r.ajuste_local) return { estoque: r.estoque };
  const novo = Math.max(r.reservado, (r.estoque ?? 0) - r.ajuste_local);
  await env.DB.batch([
    env.DB.prepare(`UPDATE ${a.tab} SET estoque=?, ajuste_local=0 WHERE ${a.onde}`).bind(novo, ...a.args),
    env.DB.prepare("INSERT INTO movimentos_estoque (produto_id, rotulo, tipo, quantidade, delta, antes, depois, motivo, por, em, olist_status) VALUES (?,?,?,?,?,?,?,?,?,?,?)")
      .bind(id, rotulo, "B", novo, novo - (r.estoque ?? 0), r.estoque, novo, "Desfez ajuste só no site", por, agora(), "so_site"),
  ]);
  await auditar(env, por, "estoque", `${id}${rotulo ? "|" + rotulo : ""}`, "desfazer só no site", r.estoque, novo);
  return { estoque: novo };
}

export async function historicoEstoque(env: Env, id: number, rotulo: string | null) {
  return (await env.DB.prepare("SELECT tipo, quantidade, delta, antes, depois, motivo, por, em, olist_status, olist_erro FROM movimentos_estoque WHERE produto_id=? AND rotulo IS ? ORDER BY id DESC LIMIT 100").bind(id, rotulo).all()).results;
}

/** Soma dos ajustes do painel que ainda não chegaram ao Olist (entram no número da loja). */
export async function pendentesPorItem(env: Env) {
  const r = (await env.DB.prepare("SELECT produto_id, rotulo, SUM(delta) AS s FROM movimentos_estoque WHERE olist_status IN ('pendente','erro') GROUP BY produto_id, rotulo").all<Raw>()).results;
  return new Map(r.map((x) => [`${x.produto_id}|${x.rotulo ?? ""}`, x.s as number]));
}

// ---------------- Promoção: mesma regra do estoque (Fernando, 20/12) ----------------
// Mudou no painel -> vai para o Olist (PUT /produtos/{id}/preco), a não ser que marque "só no site".
// "Só no site" (promo_local=1): a leitura do Olist não troca a promoção desse produto até ele desfazer.
// O preço NORMAL continua vindo do Olist (o painel não muda preço normal).

export async function mudarPromocao(env: Env, id: number, promo: number | null, soSite: boolean, por: string) {
  return mudarPromocoes(env, [{ id, promo }], soSite, por);
}
/** Muda a promoção de um ou de centenas de produtos com o mesmo número de consultas. Um valor inválido recusa todos, antes de gravar. */
export async function mudarPromocoes(env: Env, l: { id: number; promo: number | null }[], soSite: boolean, por: string) {
  const ps = new Map((await env.DB.prepare("SELECT id, preco, preco_promo FROM produtos WHERE id IN (SELECT value FROM json_each(?))").bind(JSON.stringify(l.map((x) => x.id))).all<Raw>()).results.map((p) => [Number(p.id), p]));
  for (const { id, promo } of l) {
    const p = ps.get(id);
    if (!p) throw new ErroUsuario("Produto não encontrado.", 404);
    if (promo != null && !(Number.isInteger(promo) && promo > 0 && promo < p.preco)) throw new ErroUsuario("O preço promocional precisa ser maior que zero e menor que o preço normal.", 400, "preco_promo");
  }
  const conectado = !!(await env.KV.get("olist:tokens"));
  await env.DB.batch([
    env.DB.prepare("UPDATE produtos SET preco_promo=json_extract(j.value,'$.promo'), promo_local=?1, promo_olist_status=?2, promo_olist_erro=NULL, atualizado_em=?3 FROM json_each(?4) j WHERE produtos.id=json_extract(j.value,'$.id')")
      .bind(soSite ? 1 : 0, soSite || !conectado ? null : "pendente", agora(), JSON.stringify(l)),
    auditarVarios(env, por, "produto", l.map((x) => ({ chave: x.id, acao: soSite ? "promoção só no site" : "promoção", antes: ps.get(x.id)!.preco_promo, depois: x.promo }))),
  ]);
  if (soSite) return { olist: "só no site" };
  if (!conectado) return { olist: "só na loja (Olist não conectado)" };
  const e = await enviarPromosPendentes(env); // o que passar de 50 vai na próxima volta do cron
  return { olist: e.enviados ? "enviado" : e.motivo ?? "na fila" };
}

export async function enviarPromosPendentes(env: Env): Promise<{ enviados: number; motivo?: string }> {
  if (env.OLIST_ESCRITA !== "ligado") return { enviados: 0, motivo: "na fila (envio ao Olist desligado)" };
  if (!(await env.KV.get("olist:tokens"))) return { enviados: 0, motivo: "na fila (Olist não conectado)" };
  const pend = (await env.DB.prepare("SELECT id, olist_id, preco, preco_promo FROM produtos WHERE promo_olist_status IN ('pendente','erro') ORDER BY (olist_id IS NULL), id LIMIT 50").all<Raw>()).results;
  let n = 0;
  for (const p of pend) {
    if (!p.olist_id) { await env.DB.prepare("UPDATE produtos SET promo_olist_status='erro', promo_olist_erro=? WHERE id=?").bind("Produto sem par no Olist (SKU). Rode \"Atualizar do Olist\" antes.", p.id).run(); continue; }
    try {
      // sem promoção = null (a documentação oficial do PUT /produtos/{id}/preco diz "precoPromocional: number, nullable";
      // antes mandava 0, que pode virar promoção de R$ 0,00 no Olist). Conferir no 1º teste real (IMPLANTACAO.md).
      await olist(env, "PUT", `/produtos/${p.olist_id}/preco`, { preco: p.preco / 100, precoPromocional: p.preco_promo != null ? p.preco_promo / 100 : null });
      await env.DB.prepare("UPDATE produtos SET promo_olist_status='enviado', promo_olist_erro=NULL WHERE id=?").bind(p.id).run();
      n++;
    } catch (e: any) {
      await env.DB.prepare("UPDATE produtos SET promo_olist_status='erro', promo_olist_erro=? WHERE id=?").bind(String(e?.message ?? e).slice(0, 300), p.id).run();
    }
  }
  return { enviados: n, motivo: n ? undefined : pend.length ? "erro ao enviar" : undefined };
}

/** Desfaz a promoção "só no site": na próxima leitura vale a promoção do Olist. */
export async function desfazerPromoSoSite(env: Env, id: number, por: string) {
  const r = await env.DB.prepare("UPDATE produtos SET promo_local=0 WHERE id=? AND promo_local=1").bind(id).run();
  if (r.meta.changes) await auditar(env, por, "produto", String(id), "promoção volta a seguir o Olist", 1, 0);
  return { ok: true };
}

/** Ajuste que ficou "incerto" (o Olist pode ou não ter gravado). A loja confere no Olist e decide. */
export async function resolverIncerto(env: Env, id: number, acao: string, por: string) {
  const m = await env.DB.prepare("SELECT * FROM movimentos_estoque WHERE id=? AND olist_status='incerto'").bind(id).first<Raw>();
  if (!m) throw new ErroUsuario("Esse ajuste não está esperando conferência.", 404);
  if (acao !== "reenviar" && acao !== "ja_gravado") throw new ErroUsuario("Escolha reenviar ou já gravado.");
  if (acao === "reenviar") await env.DB.prepare("UPDATE movimentos_estoque SET olist_status='pendente', olist_erro=NULL WHERE id=?").bind(id).run();
  else await env.DB.batch([
    env.DB.prepare("UPDATE movimentos_estoque SET olist_status='enviado', olist_erro=NULL, enviado_em=? WHERE id=?").bind(agora(), id),
    env.DB.prepare(`UPDATE ${m.rotulo ? "variacoes" : "produtos"} SET olist_estoque=COALESCE(olist_estoque,0)+? WHERE ${m.rotulo ? "produto_id=? AND rotulo=?" : "id=?"}`).bind(m.delta, ...(m.rotulo ? [m.produto_id, m.rotulo] : [m.produto_id])),
  ]);
  await auditar(env, por, "estoque", String(id), acao === "reenviar" ? "ajuste incerto: reenviar" : "ajuste incerto: já estava no Olist", "incerto", acao);
  return { ok: true };
}
export async function listarIncertos(env: Env) {
  return (await env.DB.prepare("SELECT m.id, m.produto_id, p.nome, m.rotulo, m.delta, m.motivo, m.por, m.em, m.olist_erro FROM movimentos_estoque m JOIN produtos p ON p.id=m.produto_id WHERE m.olist_status='incerto' ORDER BY m.id").all()).results;
}

/** Mesmo envio pelo token v2 (o que a Dr. Giga usa hoje). Erro claro do Olist = nada gravado, tenta de novo no próximo minuto;
 *  sem resposta = "incerto", não reenvia sozinho (duplicaria) e o painel pede para conferir. */
export async function enviarPendentesV2(env: Env): Promise<{ enviados: number; motivo?: string }> {
  const pend = (await env.DB.prepare("SELECT * FROM movimentos_estoque WHERE olist_status IN ('pendente','erro') ORDER BY id LIMIT 20").all<Raw>()).results;
  let n = 0, desligado = 0;
  for (const m of pend) {
    const o = await parOlistV2(env, m.produto_id, m.rotulo);
    if (!o) { await env.DB.prepare("UPDATE movimentos_estoque SET olist_status='erro', olist_erro=? WHERE id=?").bind("Produto/sabor sem par no Olist (código).", m.id).run(); continue; }
    if (!(await escritaOlistV2(env, o.codigo))) { desligado++; continue; }
    try {
      await lancarEstoqueOlistV2(env, Number(o.olist_id), m.delta, `Painel: ${m.motivo ?? "ajuste"} (${m.por})`);
      await env.DB.prepare("UPDATE movimentos_estoque SET olist_status='enviado', olist_erro=NULL, enviado_em=? WHERE id=?").bind(agora(), m.id).run();
      n++;
    } catch (e: any) {
      const incerto = e instanceof OlistIncertoV2;
      await env.DB.prepare("UPDATE movimentos_estoque SET olist_status=?, olist_erro=? WHERE id=?").bind(incerto ? "incerto" : "erro", (incerto ? "Não deu para confirmar se o Olist gravou. Confira o estoque lá e escolha: reenviar ou já gravou. " : "") + String(e?.message ?? e).slice(0, 250), m.id).run();
    }
  }
  return { enviados: n, motivo: n ? undefined : desligado ? "na fila (envio ao Olist desligado)" : pend.length ? "erro ao enviar (ver histórico)" : undefined };
}
