// Olist ERP (Tiny) API v3: https://api-docs.erp.olist.com
// Autenticação OAuth2 (accounts.tiny.com.br): access token dura 4 h, refresh token dura 1 dia.
// Por isso o cron renova a cada 3 h. Os tokens ficam CIFRADOS no KV (AES-GCM com CHAVE_CRIPTO).
// Leitura (produtos, estoque) é sempre segura. Escrita no Olist (pedido) só com OLIST_ESCRITA=ligado.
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

async function pedirToken(env: Env, form: Record<string, string>) {
  const r = await fetch(`${AUTH}/token`, { method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" }, body: new URLSearchParams({ client_id: env.OLIST_CLIENT_ID!, client_secret: env.OLIST_CLIENT_SECRET!, ...form }) });
  const t: Raw = await r.json().catch(() => ({}));
  if (!r.ok || !t.access_token) throw new Error(`Olist recusou o token (${r.status}): ${t.error_description ?? t.error ?? ""}`);
  const dados = { access: t.access_token, refresh: t.refresh_token, expira: Date.now() + (Number(t.expires_in ?? 14400) - 120) * 1000 };
  await env.KV.put("olist:tokens", await cifrar(env, JSON.stringify(dados)));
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
  const raw = await env.KV.get("olist:tokens");
  if (!raw) throw new ErroUsuario("O Olist ainda não foi conectado ao painel.", 503);
  let t = JSON.parse(await decifrar(env, raw));
  if (forcarRenovar || Date.now() > t.expira) {
    try { t = await pedirToken(env, { grant_type: "refresh_token", refresh_token: t.refresh }); }
    catch (e: any) { await estado(env, "erro", "Conexão com o Olist caiu (token vencido). Conecte de novo no painel."); throw new ErroUsuario("A conexão com o Olist venceu. Conecte de novo em Configurar > Olist.", 503); }
  }
  return t.access;
}

/** GET/POST com renovação de token e nova tentativa em 429/5xx (até 3 vezes). */
export async function olist(env: Env, metodo: string, caminho: string, corpo?: unknown): Promise<Raw> {
  let tentativa = 0, renovou = false;
  for (;;) {
    const r = await fetch(`${OLIST_API}${caminho}`, { method: metodo, headers: { Authorization: `Bearer ${await tokenAcesso(env)}`, "Content-Type": "application/json", Accept: "application/json" }, body: corpo === undefined ? undefined : JSON.stringify(corpo) });
    if (r.status === 401 && !renovou) { renovou = true; await tokenAcesso(env, true); continue; }
    if ((r.status === 429 || r.status >= 500) && tentativa < 3) { tentativa++; await new Promise((ok) => setTimeout(ok, 800 * 2 ** tentativa)); continue; }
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
 * Compara SKU, preço e estoque do Olist com o banco. modo "simular" só mostra as diferenças;
 * "aplicar" grava no banco (o Olist nunca é alterado aqui). Produto que não está na loja é ignorado.
 * Variações: dependem do SKU de cada sabor no banco (hoje o dados.json não tem; ver ACOMPANHAMENTO).
 */
export async function sincronizarDoOlist(env: Env, modo: "simular" | "aplicar") {
  const lista = await listarProdutosOlist(env);
  const porSku = new Map(lista.map((p) => [String(p.sku).trim().toUpperCase(), p]));
  const nossos = (await env.DB.prepare("SELECT id, sku, olist_id, preco, preco_promo, estoque, reservado FROM produtos").all<Raw>()).results;
  const varsSku = (await env.DB.prepare("SELECT produto_id, rotulo, sku, olist_id, estoque, reservado FROM variacoes WHERE sku IS NOT NULL").all<Raw>()).results;
  const dif: Raw[] = [], semPar: string[] = [];
  const promoDoOlist = (await env.KV.get("dono:promo")) === "olist";
  const st: D1PreparedStatement[] = [];
  for (const n of nossos) {
    const o = porSku.get(String(n.sku).toUpperCase());
    if (!o) { semPar.push(n.sku); continue; }
    const preco = o.precos?.preco != null ? Math.round(o.precos.preco * 100) : null;
    const promo = o.precos?.precoPromocional ? Math.round(o.precos.precoPromocional * 100) : null;
    const mud: Raw = {};
    if (preco != null && preco !== n.preco) mud.preco = [n.preco, preco];
    // Promoção: quem manda é o painel, a menos que o Fernando escolha o Olist (KV dono:promo = "olist").
    if (promoDoOlist && (promo ?? null) !== (n.preco_promo ?? null) && !(promo != null && preco != null && promo >= preco)) mud.preco_promo = [n.preco_promo, promo];
    if (o.tipoVariacao !== "P") {
      const e = await olist(env, "GET", `/estoque/${o.id}`);
      const disp = Math.max(0, Math.floor(Number(e.disponivel ?? e.saldo ?? 0)));
      if (disp !== n.estoque) mud.estoque = [n.estoque, disp];
    }
    if (Object.keys(mud).length || !n.olist_id) {
      dif.push({ sku: n.sku, ...mud });
      if (modo === "aplicar") st.push(env.DB.prepare("UPDATE produtos SET olist_id=?, preco=COALESCE(?,preco), preco_promo=?, estoque=CASE WHEN ? IS NULL THEN estoque ELSE MAX(?, reservado) END, atualizado_em=? WHERE id=?")
        .bind(o.id, mud.preco?.[1] ?? null, (mud.preco_promo ? mud.preco_promo[1] : n.preco_promo) ?? null, mud.estoque?.[1] ?? null, mud.estoque?.[1] ?? 0, agora(), n.id));
    }
  }
  for (const v of varsSku) {
    const o = porSku.get(String(v.sku).toUpperCase());
    if (!o) { semPar.push(v.sku); continue; }
    const e = await olist(env, "GET", `/estoque/${o.id}`);
    const disp = Math.max(0, Math.floor(Number(e.disponivel ?? e.saldo ?? 0)));
    if (disp !== v.estoque) {
      dif.push({ sku: v.sku, estoque: [v.estoque, disp] });
      if (modo === "aplicar") st.push(env.DB.prepare("UPDATE variacoes SET olist_id=?, estoque=MAX(?, reservado) WHERE produto_id=? AND rotulo=?").bind(o.id, disp, v.produto_id, v.rotulo));
    }
  }
  if (st.length) for (let i = 0; i < st.length; i += 80) await env.DB.batch(st.slice(i, i + 80));
  await estado(env, "conectada", `Última comparação: ${dif.length} diferenças, ${semPar.length} SKUs sem par no Olist (${modo}).`);
  return { modo, diferencas: dif, semParNoOlist: semPar, totalOlist: lista.length };
}

/** Webhook do Olist: não tem assinatura, então a URL leva um segredo e o aviso só dispara uma nova leitura. */
export async function webhookOlist(env: Env, req: Request, segredo: string) {
  if (!env.OLIST_WEBHOOK_SEGREDO || !iguaisSeguro(segredo, env.OLIST_WEBHOOK_SEGREDO)) return json({ ok: false }, 401);
  const corpo = await req.text();
  const id = `${Date.now()}:${corpo.length}:${corpo.slice(0, 40)}`;
  await env.DB.prepare("INSERT OR IGNORE INTO eventos_externos (origem, id, recebido_em, resultado) VALUES ('olist',?,?,?)").bind(id, agora(), corpo.slice(0, 2000)).run();
  await env.KV.put("olist:sync-pendente", "1", { expirationTtl: 3600 }); // o próximo cron (ou o botão do painel) relê do Olist
  return json({ ok: true });
}
