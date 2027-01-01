// Gera as páginas com endereço próprio (sem #) para o Google achar cada produto e categoria.
// Fernando aprovou em 20/12/2026. O visual NÃO muda: cada página é o mesmo index.html,
// só com título, descrição e endereço certos no <head>. O app lê o caminho e abre a tela.
// Rodar depois de mudar index.html ou dados.json (produto novo):  node _ferramentas/gerar-paginas.mjs
// Produto novo sem página ainda abre pelo 404.html (mesmo app), então nada quebra.
import { existsSync, readFileSync, writeFileSync, mkdirSync, rmSync } from "node:fs";
import { join } from "node:path";

// RAIZ_SITE=<pasta>: gera na cópia montada para publicar (com o dados.json do ar), em vez de na raiz deste repositório.
const CODIGO = new URL("..", import.meta.url).pathname;
const RAIZ = process.env.RAIZ_SITE ?? CODIGO;
const SITE = "https://drgigasuplementos.com.br";
const LOJA = "Dr. Giga Suplementos";
const base = readFileSync(join(RAIZ, "index.html"), "utf8");
if (!base.includes('<base href="/">')) throw new Error('index.html precisa ter <base href="/"> (senão fotos e app não carregam fora da raiz)');
const dados = JSON.parse(readFileSync(join(RAIZ, "dados.json"), "utf8"));
const desc = JSON.parse(readFileSync(join(RAIZ, "descricoes.json"), "utf8"));

// igual ao slugify/productSlug do cartao.tsx (não mudar um sem o outro)
const slugify = (t) => String(t).normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 80).replace(/-+$/g, "");
const productSlug = (p) => `${slugify(p.n) || "produto"}-${slugify(p.sku) || p.id}`;
const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const texto = (html) => String(html).replace(/<[^>]+>/g, " ").replace(/&nbsp;/g, " ").replace(/&amp;/g, "&").replace(/\s+/g, " ").trim();
const corta = (s, n = 155) => (s.length <= n ? s : s.slice(0, n - 1).replace(/\s+\S*$/, "") + "…");
const PADRAO = "5% OFF no Pix, 3x sem juros e entrega rápida em Jaboatão e Recife.";

function pagina({ caminho, titulo, descricao, imagem, indexar = true }) {
  const url = SITE + caminho;
  let h = base
    .replace(/<title>[^<]*<\/title>/, `<title>${esc(titulo)}</title>`)
    .replace(/(<meta name="description" content=")[^"]*(")/, `$1${esc(descricao)}$2`)
    .replace(/(<meta property="og:title" content=")[^"]*(")/, `$1${esc(titulo)}$2`)
    .replace(/(<meta property="og:description" content=")[^"]*(")/, `$1${esc(descricao)}$2`)
    .replace(/(<meta property="og:url" content=")[^"]*(")/, `$1${url}$2`)
    .replace(/<link rel="canonical"[^>]*>\n?/, "");
  if (imagem) h = h.replace(/(<meta property="og:image" content=")[^"]*(")/, `$1${SITE}/${imagem}$2`).replace(/<meta property="og:image:(width|height)"[^>]*>\n?/g, "");
  const extra = `<link rel="canonical" href="${url}">\n${indexar ? "" : '<meta name="robots" content="noindex">\n'}`;
  return h.replace("</title>\n", `</title>\n${extra}`);
}
const grava = (dir, html) => { mkdirSync(join(RAIZ, dir), { recursive: true }); writeFileSync(join(RAIZ, dir, "index.html"), html); };

rmSync(join(RAIZ, "produto"), { recursive: true, force: true });
rmSync(join(RAIZ, "categoria"), { recursive: true, force: true });
rmSync(join(RAIZ, "marca"), { recursive: true, force: true });
const urls = ["/"];
let np = 0, nc = 0;
// Mesma regra da vitrine do app (storefrontBlockReason no comum.tsx): produto sem foto, sem categoria (pc) ou de categoria
// oculta abre "Produto não encontrado". A página continua existindo (link antigo abre o app), mas fica fora do Google
// (noindex) e do sitemap — antes o Google recebia ~100 páginas "não encontrado" (auditoria 21/12, F-013).
// Fotos embutidas no app (PRODUCT_IMAGES do comum.tsx) contam como foto.
let fotosEmbutidas = new Set();
const FONTE = join(CODIGO, "plataforma/loja/src/comum.tsx");
if (existsSync(FONTE)) { // sem o fonte: só conta a foto do dados.json
  const app = readFileSync(FONTE, "utf8"), i = app.indexOf("const PRODUCT_IMAGES");
  if (i < 0) throw new Error("PRODUCT_IMAGES não está mais em comum.tsx: aponte aqui o arquivo novo, senão produto só com foto embutida sai do Google");
  fotosEmbutidas = new Set([...app.slice(i, app.indexOf("};", i)).matchAll(/^\s+([A-Za-z0-9_-]+):/gm)].map((m) => m[1]));
}
const ocultas = new Set(dados.config.categoriasOcultas ?? []);
const principal = (chave) => (dados.config.categorias ?? []).find((c) => c.chave === chave || (c.subcategorias ?? []).some((s) => s.chave === chave))?.chave;
const naVitrine = (p) => p.at !== false && !p.pc && !!(p.img || fotosEmbutidas.has(p.sku)) && !ocultas.has(p.c) && !ocultas.has(principal(p.c));
let fora = 0;
for (const p of dados.produtos) {
  if (p.at === false) continue;
  const caminho = `/produto/${productSlug(p)}/`;
  const d = desc[p.id] ? texto(desc[p.id]) : "";
  const indexar = naVitrine(p);
  grava(caminho, pagina({ caminho, titulo: `${p.n} | ${LOJA}`, descricao: corta(d || `${p.n}${p.b ? " da " + p.b : ""} na ${LOJA}. ${PADRAO}`), imagem: p.img, indexar }));
  if (indexar) urls.push(caminho); else fora++;
  np++;
}
for (const c of dados.config.categorias ?? []) {
  for (const k of [c, ...(c.subcategorias ?? [])]) {
    if (!k.chave) continue;
    const caminho = `/categoria/${k.chave}/`;
    grava(caminho, pagina({ caminho, titulo: `${k.rotulo ?? k.chave} | ${LOJA}`, descricao: corta(`${k.rotulo ?? k.chave} na ${LOJA}. ${PADRAO}`) }));
    urls.push(caminho); nc++;
  }
}
// Marcas (24/12/2026): uma página por marca com produto na vitrine. Mesma regra do storefrontBrands do Marcas.tsx.
const semAcento = (t) => String(t).normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();
const marcasFora = new Set((dados.config.marcas?.esconder ?? ["Genérica"]).map(semAcento)), marcas = new Map();
for (const p of dados.produtos) if (semAcento(p.b ?? "") && !marcasFora.has(semAcento(p.b)) && naVitrine(p) && !marcas.has(semAcento(p.b))) marcas.set(semAcento(p.b), p.b.trim());
for (const nome of marcas.values()) {
  const caminho = `/marca/${slugify(nome)}/`;
  grava(caminho, pagina({ caminho, titulo: `${nome} | ${LOJA}`, descricao: corta(`Produtos ${nome} na ${LOJA}. ${PADRAO}`) }));
  urls.push(caminho);
}
for (const [chave, nome, indexar] of [["marcas", "Marcas", true], ["ofertas", "Ofertas", true], ["mais-vendidos", "Mais vendidos", true], ["favoritos", "Favoritos", false], ["avaliar", "Avaliar minha compra", false]]) {
  const caminho = `/${chave}/`;
  grava(caminho, pagina({ caminho, titulo: `${nome} | ${LOJA}`, descricao: `${nome} na ${LOJA}. ${PADRAO}`, indexar }));
  if (indexar) urls.push(caminho);
}
// raiz com endereço canônico; 404 = mesmo app (produto novo ainda sem página abre normal), fora do Google
writeFileSync(join(RAIZ, "index.html"), base.replace(/<link rel="canonical"[^>]*>\n?/, "").replace("</title>\n", `</title>\n<link rel="canonical" href="${SITE}/">\n`));
writeFileSync(join(RAIZ, "404.html"), base.replace(/<link rel="canonical"[^>]*>\n?/, "").replace("</title>\n", `</title>\n<meta name="robots" content="noindex">\n`));
const hoje = new Date().toISOString().slice(0, 10);
writeFileSync(join(RAIZ, "sitemap.xml"), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.map((u) => `<url><loc>${SITE}${u}</loc><lastmod>${hoje}</lastmod></url>`).join("\n")}\n</urlset>\n`);
writeFileSync(join(RAIZ, "robots.txt"), `User-agent: *\nAllow: /\nDisallow: /ajustes/\nDisallow: /teste-leitor/\nDisallow: /_ferramentas/\nSitemap: ${SITE}/sitemap.xml\n`);
console.log(`${np} produtos (${fora} fora da vitrine: noindex e fora do sitemap), ${nc} categorias, ${marcas.size} marcas, 5 seções, sitemap com ${urls.length} endereços`);
