// Ambiente de teste: a loja, o painel e o servidor da branch escolhida, juntos num endereço só e com banco próprio.
import "./saida"; // primeiro: tranca a saída antes de carregar o servidor
import { trancarSaida, dadosDaLoja, fotoPublicada, doPacote, type EnvTeste } from "./saida";
import servidor from "../servidor/src/index";
import { importar } from "../servidor/src/catalogo";
import { gravarBase } from "../servidor/src/publicar";
import { adminDaSessao } from "../servidor/src/auth";
import { json } from "../servidor/src/util";
import type { Raw } from "../servidor/src/tipos";
import { rodarAvise } from "../servidor/src/aviseme";
import { paginaEmails, paginaTeste, paginaZap } from "./paginas";
import { contarJuntos } from "../servidor/src/junto";

const pacote = async (env: EnvTeste, f: string): Promise<Raw> => (await doPacote(env, `_teste/${f}`)).json();

/** Apaga tudo do banco de TESTE (menos o login) e deixa como no primeiro dia: catálogo da fotografia e pedidos de exemplo. */
export async function recomecar(env: EnvTeste, ctx?: ExecutionContext) {
  if (env.AMBIENTE !== "teste") throw new Error("só no ambiente de teste");
  const inicio: Record<string, Raw[]> = await pacote(env, "banco-inicial.json"); // toda tabela, com o que as migrações põem nela
  const st = [env.DB.prepare("PRAGMA defer_foreign_keys=on")];
  for (const t of Object.keys(inicio)) if (t !== "admins" && t !== "sessoes") st.push(env.DB.prepare(`DELETE FROM "${t}"`));
  for (const [t, linhas] of Object.entries(inicio)) for (const l of linhas) {
    const c = Object.keys(l);
    st.push(env.DB.prepare(`INSERT INTO "${t}" (${c.map((x) => `"${x}"`).join(",")}) VALUES (${c.map(() => "?").join(",")})`).bind(...c.map((x) => l[x])));
  }
  st.push(env.DB.prepare("INSERT INTO admins (email, nome, senha_hash, papel, criado_em) VALUES (?,?,?,?,?) ON CONFLICT(email) DO UPDATE SET senha_hash=excluded.senha_hash")
    .bind(env.TESTE_EMAIL, "Teste", env.TESTE_SENHA_HASH, "dono", new Date().toISOString()));
  await env.DB.batch(st);
  for (let cursor: string | undefined; ;) {
    const l = await env.KV.list({ cursor });
    await Promise.all(l.keys.map((k) => env.KV.delete(k.name)));
    if (l.list_complete) break;
    cursor = l.cursor;
  }
  // sem Olist, a central do estoque é este sistema: dá para mudar o estoque no painel e ver na loja
  await env.KV.put("dono:estoque", "plataforma");
  const txt = await dadosDaLoja(env);
  const r = await importar(env, JSON.parse(txt), "ambiente de teste");
  await gravarBase(env, txt);
  // pedidos de exemplo pela mesma rota que a loja usa
  const exemplos: Raw[] = await pacote(env, "pedidos.json");
  let pedidos = 0;
  for (const [i, p] of exemplos.entries()) {
    const x = await servidor.fetch(new Request(`${env.SITE_URL}/api/pedido/site`, { method: "POST", headers: { "Content-Type": "text/plain", "CF-Connecting-IP": `192.0.2.${i + 1}` }, body: JSON.stringify(p) }), env, ctx);
    if (x.ok) pedidos++; else console.log("pedido de exemplo recusado", await x.text());
  }
  return { ok: true, produtos: r.produtos, pedidos };
}

/** E-mail de mentira: em vez de sair, fica guardado aqui e aparece em /teste/emails. Só endereços do teste, nunca de cliente. */
function emailDeTeste(env: EnvTeste) {
  env.EMAIL_REMETENTE = "avisos@loja-de-teste.exemplo";
  env.EMAIL = { async send(m) {
    const l: Raw[] = JSON.parse((await env.DB.prepare("SELECT valor FROM estado_sync WHERE chave='teste:emails'").first<{ valor: string }>())?.valor ?? "[]");
    l.unshift({ em: new Date().toISOString(), para: m.to, assunto: m.subject, html: m.html });
    await env.DB.prepare("INSERT INTO estado_sync (chave, valor, em) VALUES ('teste:emails',?,?) ON CONFLICT(chave) DO UPDATE SET valor=excluded.valor, em=excluded.em").bind(JSON.stringify(l.slice(0, 10)), new Date().toISOString()).run();
  } };
}

/** Leve junto pelas vendas: aqui não há vendas de verdade para contar, então os pares saem destas vendas inventadas. */
async function vendasDeExemplo(env: EnvTeste) {
  if (await env.DB.prepare("SELECT 1 FROM estado_sync WHERE chave='junto:vendas'").first()) return;
  const compras: [number, string[]][] = [[5, ["BYO10", "UND412"]], [4, ["BYO10", "BYO023"]], [4, ["VDX14", "BYO19"]], [3, ["VDX14", "BYO10"]]];
  const ids = Object.fromEntries((await env.DB.prepare("SELECT id, sku FROM produtos WHERE sku IN ('BYO10','UND412','BYO023','VDX14','BYO19')").all<Raw>()).results.map((x) => [x.sku, x.id]));
  const vendas = compras.flatMap(([n, skus], i) => Array.from({ length: n }, (_, j) => ({ quem: `exemplo ${i}-${j}`, ids: skus.map((s) => ids[s]).filter(Boolean) })));
  await env.DB.prepare("INSERT OR IGNORE INTO estado_sync (chave, valor, em) VALUES ('junto:vendas',?,?)").bind(JSON.stringify({ em: new Date().toISOString(), ...contarJuntos(vendas) }), new Date().toISOString()).run();
}

const html = (corpo: string, status = 200) => new Response(corpo, { status, headers: {
  "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store", "X-Robots-Tag": "noindex, nofollow", "X-Frame-Options": "DENY", "X-Content-Type-Options": "nosniff",
  "Content-Security-Policy": "default-src 'none'; img-src 'self' https:; script-src 'unsafe-inline'; style-src 'unsafe-inline'; connect-src 'self'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'",
} });

export default {
  async fetch(req: Request, env: EnvTeste, ctx: ExecutionContext): Promise<Response> {
    trancarSaida(env); emailDeTeste(env);
    const url = new URL(req.url), p = url.pathname;
    if (p === "/teste" || p === "/teste/") return html(paginaTeste(await pacote(env, "versao.json"), env.TESTE_EMAIL));
    // o que está em teste agora, para o botão do painel de verdade (é o mesmo título que a central já mostra; nada de login)
    if (p === "/teste/agora.json") return new Response(JSON.stringify({ titulo: (await pacote(env, "versao.json")).titulo }), { headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store", "Access-Control-Allow-Origin": "*" } });
    if (p === "/teste/emails") return html(paginaEmails(JSON.parse((await env.DB.prepare("SELECT valor FROM estado_sync WHERE chave='teste:emails'").first<{ valor: string }>())?.valor ?? "[]")));
    if (p.startsWith("/teste/zap/")) return html(paginaZap(p.slice("/teste/zap/".length), url.searchParams.get("text") ?? ""));
    if (p === "/api/teste/preparar" && req.method === "POST") {
      // sem login, só age com o banco vazio (primeira subida)
      if (await env.DB.prepare("SELECT 1 FROM produtos LIMIT 1").first()) {
        await env.DB.prepare("UPDATE admins SET senha_hash=? WHERE email=? AND senha_hash<>?").bind(env.TESTE_SENHA_HASH, env.TESTE_EMAIL, env.TESTE_SENHA_HASH).run();
        return json({ ok: true, jaTinha: true });
      }
      return json(await recomecar(env, ctx));
    }
    if (p === "/api/teste/recomecar" && req.method === "POST") {
      if ((req.headers.get("Origin") ?? url.origin) !== url.origin) return json({ erro: "Origem não permitida." }, 403);
      if (!(await adminDaSessao(env, req))) return json({ erro: "Entre no painel de teste primeiro." }, 401);
      return json(await recomecar(env, ctx));
    }
    if (p === "/dados.json") return new Response(await dadosDaLoja(env), { headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-cache" } });
    if (p === "/api/estoque" || p === "/api/admin/juntos") await vendasDeExemplo(env);
    if (p.startsWith("/api/") || p === "/instalar") {
      const r = await servidor.fetch(req, env, ctx);
      // aqui não há tarefa de cada minuto: mudou o estoque no painel de teste, quem pediu aviso é avisado na hora
      if (r.ok && req.method === "POST" && p === "/api/admin/estoque") ctx.waitUntil(rodarAvise(env).then(() => {}, (e) => console.log("avise-me", e)));
      return r;
    }
    const foto = /^\/(v|banners|parceiros)\/[^/]+$/.test(p) ? await fotoPublicada(env, p.slice(1)) : null;
    if (foto) return foto;
    // igual ao GitHub Pages: endereço sem arquivo abre o 404.html, que é a própria loja
    const nf = await doPacote(env, "404.html");
    return new Response(nf.body, { status: 404, headers: nf.headers });
  },
  async scheduled(ev: ScheduledEvent, env: EnvTeste, ctx: ExecutionContext) {
    trancarSaida(env); emailDeTeste(env);
    return servidor.scheduled(ev, env, ctx);
  },
};
