// Endereço próprio da loja. A loja continua publicada no GitHub Pages (ORIGEM); aqui ela só é mostrada no domínio da loja, com o cadeado da Cloudflare.
// Não tem banco, segredo nem regra da loja: pega o arquivo publicado e devolve. Só leitura.
export interface Env {
  ORIGEM: string;    // onde a loja está publicada, sem barra no fim
  DOMINIO: string;   // endereço oficial, sem https://
  ABERTO: string;    // "sim" = o Google pode registrar este endereço; antes da mudança fica "nao"
}

const TEXTO = /^(text\/html|text\/plain|text\/xml|application\/xml)\b/i;
const PASSA = ["content-type", "cache-control", "etag", "last-modified", "expires", "content-range", "accept-ranges"];

export async function atender(req: Request, env: Env, buscar: typeof fetch = fetch): Promise<Response> {
  const url = new URL(req.url), oficial = url.hostname === env.DOMINIO;
  // www e http vão para o endereço oficial, com o caminho e tudo o que vem depois do "?" (links de parceiro, clube e pagamento)
  if (url.hostname === `www.${env.DOMINIO}` || (oficial && url.protocol === "http:")) {
    return new Response(null, { status: 301, headers: { Location: `https://${env.DOMINIO}${url.pathname}${url.search}` } });
  }
  if (req.method !== "GET" && req.method !== "HEAD") return new Response("Método não aceito.", { status: 405, headers: { Allow: "GET, HEAD" } });

  // só o que muda a resposta do arquivo: cookies e cabeçalhos do cliente não saem daqui
  const pedido = new Headers();
  const arquivo = /\.(?!html$|xml$|txt$)[a-z0-9]+$/i.test(url.pathname); // página é reescrita inteira: pedaço dela não vale
  for (const h of ["accept", "if-none-match", "if-modified-since", ...(arquivo ? ["range"] : [])]) { const v = req.headers.get(h); if (v) pedido.set(h, v); }
  let r: Response;
  try { r = await buscar(env.ORIGEM + url.pathname + url.search, { method: req.method, headers: pedido, redirect: "manual" }); }
  catch { return new Response("A loja não respondeu. Atualize a página em um minuto.", { status: 502, headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "no-store" } }); }

  const saida = new Headers();
  for (const h of PASSA) { const v = r.headers.get(h); if (v) saida.set(h, v); }
  saida.set("X-Content-Type-Options", "nosniff");
  if (!oficial || env.ABERTO !== "sim") saida.set("X-Robots-Tag", "noindex");
  // pasta sem a barra no fim: a origem manda para o endereço dela; aqui o cliente fica no domínio da loja
  const para = r.headers.get("location");
  if (para) { const u = new URL(para, env.ORIGEM); saida.set("Location", u.hostname === new URL(env.ORIGEM).hostname ? u.pathname + u.search + u.hash : para); }

  // páginas, sitemap e robots citam o endereço da origem (link oficial, imagem do WhatsApp): aqui citam o da loja
  if (req.method === "GET" && r.status !== 304 && r.body && TEXTO.test(r.headers.get("content-type") ?? "")) {
    saida.delete("content-range"); saida.delete("accept-ranges");
    return new Response((await r.text()).replaceAll(env.ORIGEM, `https://${env.DOMINIO}`), { status: r.status, headers: saida });
  }
  return new Response(r.body, { status: r.status, headers: saida });
}

export default { fetch: (req: Request, env: Env) => atender(req, env) };
