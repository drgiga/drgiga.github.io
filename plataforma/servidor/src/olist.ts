// Olist ERP (Tiny) API v3: https://api-docs.erp.olist.com
// Autenticação OAuth2 (accounts.tiny.com.br): access token dura 4 h, refresh token dura 1 dia.
// Por isso o cron renova a cada 3 h. Os tokens ficam CIFRADOS no KV (AES-GCM com CHAVE_CRIPTO).
// Leitura é sempre segura. Escrita no Olist (ajuste de estoque do painel; pedido, no futuro) só com
// OLIST_ESCRITA=ligado. Regra do estoque (Fernando 20/12): dois sentidos, com opção "só no site".
import type { Env, Raw } from "./tipos";
import { ErroUsuario, agora, tokenAleatorio, iguaisSeguro, json } from "./util";

const AUTH = "https://accounts.tiny.com.br/realms/tiny/protocol/openid-connect";
export const OLIST_API = "https://api.tiny.com.br/public-api/v3";

async function chave(env: Env) {
  if (!env.CHAVE_CRIPTO || env.CHAVE_CRIPTO.length < 32) throw new ErroUsuario("Falta o segredo CHAVE_CRIPTO (32+ caracteres) no servidor.", 503);
  const h = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(env.CHAVE_CRIPTO));
  return crypto.subtle.importKey("raw", h, "AES-GCM", false, ["encrypt", "decrypt"]);
}
export async function cifrar(env: Env, txt: string) {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const c = await crypto.subtle.encrypt({ name: "AES-GCM", iv }, await chave(env), new TextEncoder().encode(txt));
  return btoa(String.fromCharCode(...iv)) + "." + btoa(String.fromCharCode(...new Uint8Array(c)));
}
export async function decifrar(env: Env, s: string) {
  const [a, b] = s.split(".");
  const iv = Uint8Array.from(atob(a), (x) => x.charCodeAt(0));
  const c = Uint8Array.from(atob(b), (x) => x.charCodeAt(0));
  return new TextDecoder().decode(await crypto.subtle.decrypt({ name: "AES-GCM", iv }, await chave(env), c));
}

async function estado(env: Env, est: string, detalhe: string | null) {
  await env.DB.prepare("INSERT INTO integracoes (nome, estado, detalhe, ultima_execucao, atualizado_em) VALUES ('olist',?,?,?,?) ON CONFLICT(nome) DO UPDATE SET estado=excluded.estado, detalhe=excluded.detalhe, ultima_execucao=excluded.ultima_execucao, atualizado_em=excluded.atualizado_em")
    .bind(est, detalhe, agora(), agora()).run();
}

/** Passo 1: link para o Fernando autorizar o app no Olist (abre a tela de login do Olist). */
export async function linkConectar(env: Env) {
  if (!env.OLIST_CLIENT_ID || !env.OLIST_CLIENT_SECRET) throw new ErroUsuario("Faltam OLIST_CLIENT_ID e OLIST_CLIENT_SECRET (do aplicativo criado no Olist).", 503);
  const st = tokenAleatorio(16);
  await env.KV.put(`olist:state:${st}`, "1", { expirationTtl: 600 });
  const u = new URL(`${AUTH}/auth`);
  u.search = new URLSearchParams({ client_id: env.OLIST_CLIENT_ID, redirect_uri: env.OLIST_REDIRECT_URI, scope: "openid", response_type: "code", state: st }).toString();
  return u.toString();
}

/** Onde ficam os tokens do aplicativo (API v3). Enquanto OLIST_V3 não está "ligado" (23/12), a conexão fica EM TESTE numa chave
 * separada: só a prova de leitura usa o token, e nada do caminho antigo da v3 (sincronizar preço/estoque, fila de envio) acorda.
 * Motivo: com "olist:tokens" presente, o cron de 3 h aplicaria preços do Olist na loja (Byopure tem preço cheio só no site). */
export const chaveTokens = (env: Env) => (env.OLIST_V3 === "ligado" ? "olist:tokens" : "olist3:teste");

async function pedirToken(env: Env, form: Record<string, string>) {
  const r = await fetch(`${AUTH}/token`, { method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" }, body: new URLSearchParams({ client_id: env.OLIST_CLIENT_ID!, client_secret: env.OLIST_CLIENT_SECRET!, ...form }) });
  const t: Raw = await r.json().catch(() => ({}));
  if (!r.ok || !t.access_token) throw new Error(`Olist recusou o token (${r.status}): ${t.error_description ?? t.error ?? ""}`);
  const dados = { access: t.access_token, refresh: t.refresh_token, expira: Date.now() + (Number(t.expires_in ?? 14400) - 120) * 1000 };
  await env.KV.put(chaveTokens(env), await cifrar(env, JSON.stringify(dados)));
  return dados;
}

/** Passo 2: o Olist volta com ?code=...; trocamos por tokens. */
export async function retornoOAuth(env: Env, url: URL) {
  const st = url.searchParams.get("state") ?? "";
  if (!st || !(await env.KV.get(`olist:state:${st}`))) throw new ErroUsuario("Link de conexão vencido. Comece de novo pelo painel.", 400);
  await env.KV.delete(`olist:state:${st}`);
  const code = url.searchParams.get("code");
  if (!code) throw new ErroUsuario("O Olist não autorizou a conexão.", 400);
  await pedirToken(env, { grant_type: "authorization_code", code, redirect_uri: env.OLIST_REDIRECT_URI });
  await estado(env, "conectada", null);
}

export async function tokenAcesso(env: Env, forcarRenovar = false): Promise<string> {
  const raw = await env.KV.get(chaveTokens(env));
  if (!raw) throw new ErroUsuario("O Olist ainda não foi conectado ao painel.", 503);
  let t = JSON.parse(await decifrar(env, raw));
  if (forcarRenovar || Date.now() > t.expira) {
    try { t = await pedirToken(env, { grant_type: "refresh_token", refresh_token: t.refresh }); }
    catch (e: any) { await estado(env, "erro", "Conexão com o Olist caiu (token vencido). Conecte de novo no painel."); throw new ErroUsuario("A conexão com o Olist venceu. Conecte de novo em Configurar > Olist.", 503); }
  }
  return t.access;
}

/** GET/POST com renovação de token e nova tentativa em 429/5xx (até 3 vezes). */
/** Erro em que NÃO dá para saber se o Olist gravou (timeout, queda, 5xx num POST). Não pode ser reenviado sozinho. */
export class OlistIncerto extends Error {}

export async function olist(env: Env, metodo: string, caminho: string, corpo?: unknown, aoResponder?: (h: Headers, status: number) => void): Promise<Raw> {
  let tentativa = 0, renovou = false;
  // POST (lançamento de estoque) não é idempotente: um 5xx ou queda de conexão pode ter sido gravado lá.
  // Repetir sozinho duplicaria a entrada/saída (auditoria 21/12, F-019). GET e PUT podem repetir.
  const repetivel = metodo === "GET" || metodo === "PUT";
  for (;;) {
    let r: Response;
    try {
      r = await fetch(`${OLIST_API}${caminho}`, { method: metodo, headers: { Authorization: `Bearer ${await tokenAcesso(env)}`, "Content-Type": "application/json", Accept: "application/json" }, body: corpo === undefined ? undefined : JSON.stringify(corpo) });
    } catch (e) {
      if (repetivel && tentativa < 3) { tentativa++; await new Promise((ok) => setTimeout(ok, 800 * 2 ** tentativa)); continue; }
      if (!repetivel) throw new OlistIncerto(`Olist ${metodo} ${caminho}: sem resposta (${String(e).slice(0, 120)})`);
      throw e;
    }
    aoResponder?.(r.headers, r.status); // limite que sobra (X-RateLimit-*), para a medição e a varredura
    if (r.status === 401 && !renovou) { renovou = true; await tokenAcesso(env, true); continue; }
    // 429 = recusado por limite (não gravou): sempre pode repetir. 5xx só se a operação for repetível.
    if ((r.status === 429 || (r.status >= 500 && repetivel)) && tentativa < 3) { tentativa++; await new Promise((ok) => setTimeout(ok, 800 * 2 ** tentativa)); continue; }
    if (r.status >= 500 && !repetivel) throw new OlistIncerto(`Olist ${metodo} ${caminho} → ${r.status} (pode ter gravado)`);
    const out: Raw = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(`Olist ${metodo} ${caminho} → ${r.status}: ${out?.mensagem ?? ""} ${JSON.stringify(out?.detalhes ?? "")}`.slice(0, 400));
    return out;
  }
}

export async function listarProdutosOlist(env: Env) {
  const itens: Raw[] = [];
  for (let offset = 0; ; offset += 100) {
    const pg = await olist(env, "GET", `/produtos?situacao=A&limit=100&offset=${offset}`);
    itens.push(...(pg.itens ?? []));
    if (!pg.paginacao || offset + 100 >= pg.paginacao.total || !(pg.itens ?? []).length) break;
  }
  return itens;
}

/**
 * Olist -> loja. Estoque da loja = Olist + ajuste "só no site" + ajustes do painel ainda não enviados
 * (nunca abaixo do que está reservado em pedidos). modo "simular" só mostra; "aplicar" grava no banco.
 * campos: estoque e/ou preços. skus: opcional, só alguns produtos. O Olist nunca é alterado aqui.
 * Variações dependem do SKU de cada sabor no banco (hoje o dados.json não tem; ver ACOMPANHAMENTO).
 */
export async function sincronizarDoOlist(env: Env, modo: "simular" | "aplicar", opc: { estoque?: boolean; precos?: boolean; skus?: string[] } = {}, por = "sistema") {
  const { pendentesPorItem } = await import("./estoque");
  const querEstoque = opc.estoque !== false, querPreco = opc.precos !== false;
  const filtro = opc.skus?.length ? new Set(opc.skus.map((s) => s.trim().toUpperCase())) : null;
  const lista = await listarProdutosOlist(env), precosAqui = querPreco && (await (await import("./precos")).centralPrecos(env)) === "aqui";
  const porSku = new Map(lista.map((p) => [String(p.sku).trim().toUpperCase(), p]));
  const nossos = (await env.DB.prepare("SELECT id, sku, olist_id, preco, preco_promo, preco_local, promo_local, promo_olist_status, estoque, reservado, ajuste_local FROM produtos").all<Raw>()).results.filter((n) => !filtro || filtro.has(String(n.sku).toUpperCase()));
  const varsSku = (await env.DB.prepare("SELECT produto_id, rotulo, sku, olist_id, estoque, reservado, ajuste_local FROM variacoes WHERE sku IS NOT NULL").all<Raw>()).results.filter((v) => !filtro || filtro.has(String(v.sku).toUpperCase()));
  const pend = await pendentesPorItem(env), { acabados, soltarAcabados } = await import("./trocar-sabor"), fim = await acabados(env), soltar: string[] = [];
  const dif: Raw[] = [], semPar: string[] = [];
  const st: D1PreparedStatement[] = [];
  const t = agora();
  const lerDisp = async (oid: number) => { const e = await olist(env, "GET", `/estoque/${oid}`); return Math.max(0, Math.floor(Number(e.disponivel ?? e.saldo ?? 0))); };
  const alvo = (disp: number, r: Raw, chave: string) => Math.max(r.reservado ?? 0, disp + (r.ajuste_local ?? 0) + (pend.get(chave) ?? 0));
  const mov = (pid: number, rot: string | null, antes: number | null, depois: number) =>
    env.DB.prepare("INSERT INTO movimentos_estoque (produto_id, rotulo, tipo, quantidade, delta, antes, depois, motivo, por, em, olist_status) VALUES (?,?,?,?,?,?,?,?,?,?,?)")
      .bind(pid, rot, "O", depois, depois - (antes ?? 0), antes, depois, "Atualizado do Olist", por, t, "do_olist");
  for (const n of nossos) {
    const o = porSku.get(String(n.sku).toUpperCase());
    if (!o) { semPar.push(n.sku); continue; }
    const mud: Raw = {};
    const custo = o.precos?.precoCusto != null ? Math.round(o.precos.precoCusto * 100) : null;
    if (querPreco) {
      // preço "só no site" (preco_local=1): o preço normal do Olist não entra na loja
      const preco = !n.preco_local && !precosAqui && o.precos?.preco != null ? Math.round(o.precos.preco * 100) : null;
      let promo = o.precos?.precoPromocional ? Math.round(o.precos.precoPromocional * 100) : null;
      if (promo != null && promo >= (preco ?? n.preco)) promo = null; // promoção inválida no Olist: ignora
      if (preco != null && preco !== n.preco) mud.preco = [n.preco, preco];
      // promoção "só no site" ou mudança do painel ainda não enviada ao Olist: não sobrescreve
      const promoTravada = n.promo_local || n.promo_olist_status === "pendente" || n.promo_olist_status === "erro";
      const promoAtual = n.preco_promo ?? null, precoFinal = preco ?? n.preco;
      if (!promoTravada && (promo ?? null) !== promoAtual) mud.preco_promo = [n.preco_promo, promo];
      // preço normal caiu abaixo da promoção que ficou: a promoção deixa de valer (não fica "promoção" mais cara)
      if (promoTravada && promoAtual != null && promoAtual >= precoFinal) mud.preco_promo = [n.preco_promo, null];
    }
    let disp: number | null = null;
    if (querEstoque && o.tipoVariacao !== "P") { disp = await lerDisp(o.id); const novo = alvo(disp, n, `${n.id}|`); if (novo !== n.estoque) mud.estoque = [n.estoque, novo]; }
    if (Object.keys(mud).length) dif.push({ sku: n.sku, ...mud, ...(n.ajuste_local ? { soNoSite: n.ajuste_local } : {}), ...(n.promo_local ? { promoSoNoSite: true } : {}) });
    if (modo === "aplicar") {
      st.push(env.DB.prepare("UPDATE produtos SET olist_id=?, olist_custo=COALESCE(?, olist_custo), olist_estoque=COALESCE(?, olist_estoque), preco=?, preco_promo=?, estoque=?, atualizado_em=? WHERE id=?")
        .bind(o.id, custo, disp, mud.preco?.[1] ?? n.preco, mud.preco_promo ? mud.preco_promo[1] : n.preco_promo, mud.estoque ? mud.estoque[1] : n.estoque, t, n.id));
      if (mud.estoque) st.push(mov(n.id, null, n.estoque, mud.estoque[1]));
    }
  }
  if (querEstoque) for (const v of varsSku) {
    const o = porSku.get(String(v.sku).toUpperCase());
    if (!o) { semPar.push(v.sku); continue; }
    const disp = await lerDisp(o.id);
    const ch = `${v.produto_id}|${v.rotulo}`;
    if (!fim.vale(ch, disp)) soltar.push(ch);
    const novo = fim.esconde(ch, disp) ? Number(v.reservado ?? 0) : alvo(disp, v, ch);
    if (novo !== v.estoque) dif.push({ sku: v.sku, estoque: [v.estoque, novo], ...(v.ajuste_local ? { soNoSite: v.ajuste_local } : {}) });
    if (modo === "aplicar") {
      st.push(env.DB.prepare("UPDATE variacoes SET olist_id=?, olist_estoque=?, estoque=? WHERE produto_id=? AND rotulo=?").bind(o.id, disp, novo, v.produto_id, v.rotulo));
      if (novo !== v.estoque) st.push(mov(v.produto_id, v.rotulo, v.estoque, novo));
    }
  }
  if (st.length) for (let i = 0; i < st.length; i += 80) await env.DB.batch(st.slice(i, i + 80));
  if (modo === "aplicar") await soltarAcabados(env, soltar);
  await estado(env, "conectada", `Última ${modo === "aplicar" ? "atualização" : "comparação"}: ${dif.length} diferenças, ${semPar.length} SKUs sem par no Olist.`);
  return { modo, diferencas: dif, semParNoOlist: semPar, totalOlist: lista.length };
}

/** Webhook do Olist: não tem assinatura, então a URL leva um segredo e o aviso só dispara uma nova leitura. */
export async function webhookOlist(env: Env, req: Request, segredo: string) {
  if (!env.OLIST_WEBHOOK_SEGREDO || !iguaisSeguro(segredo, env.OLIST_WEBHOOK_SEGREDO)) return json({ ok: false }, 401);
  const corpo = await req.text();
  const id = `${Date.now()}:${corpo.length}:${corpo.slice(0, 40)}`;
  await env.DB.prepare("INSERT OR IGNORE INTO eventos_externos (origem, id, recebido_em, resultado) VALUES ('olist',?,?,?)").bind(id, agora(), corpo.slice(0, 2000)).run();
  // O aviso só fica registrado: o cron de 3 h (ou o botão "Atualizar do Olist") relê estoque e preço.
  // (auditoria 21/12: havia uma marca "sync-pendente" no KV que nada lia.)
  return json({ ok: true });
}
