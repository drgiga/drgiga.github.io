// Monta o pacote do ambiente de teste em .montado/: loja + painel + páginas do servidor, com os endereços de verdade trocados pelos de teste.
// Uso: node montar.mjs [endereço]   (padrão: o de wrangler.toml). Não grava nada fora desta pasta, a não ser as compilações de sempre.
import { execFileSync } from "node:child_process";
import { cpSync, existsSync, mkdirSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync, appendFileSync } from "node:fs";
import { join } from "node:path";
import { DatabaseSync } from "node:sqlite";
import { FORA_DO_SITE, GERADAS } from "../loja/publicar/regras.mjs";

const AQUI = import.meta.dirname, REPO = join(AQUI, "../.."), SAI = join(AQUI, ".montado"), PAGES = "claude/project-thread-3nnckl";
const URL_TESTE = (process.argv[2] ?? readFileSync(join(AQUI, "wrangler.toml"), "utf8").match(/^SITE_URL = "([^"]+)"/m)[1]).replace(/\/+$/, "");
const roda = (c, a, o = {}) => execFileSync(c, a, { cwd: REPO, maxBuffer: 256e6, ...o });
const git = (...a) => roda("git", a, { encoding: "utf8" }).trim();

// 1. compila a loja e o painel desta branch
roda("bash", ["plataforma/loja/build.sh"], { stdio: ["ignore", "ignore", "inherit"] });
roda("bash", ["plataforma/servidor/montar-painel.sh"], { stdio: ["ignore", "ignore", "inherit"] });

// 2. arquivos da loja (sem as páginas que gravam no GitHub ou no servidor de verdade)
rmSync(SAI, { recursive: true, force: true });
mkdirSync(join(SAI, "_teste"), { recursive: true });
const FORA = /^(ajustes|teste-entrega|teste-leitor|teste-pagamento|_ferramentas)\/|^(README\.md|_oficial\.json)$/;
for (const f of git("ls-files", "-z").split("\0").filter(Boolean)) {
  if (FORA_DO_SITE.test(f) || GERADAS.test(f) || FORA.test(f) || !existsSync(join(REPO, f))) continue;
  cpSync(join(REPO, f), join(SAI, f), { recursive: true });
}
for (const f of ["app.js", "app.css"]) cpSync(join(AQUI, "../loja/dist", f), join(SAI, f));

// 3. fotografia do que o painel pôs no ar: catálogo e fotos (o repositório é público; nenhum dado de cliente)
let dadosDe = "arquivo do repositório";
try {
  git("fetch", "-q", "--depth", "1", "origin", PAGES);
  const ref = git("rev-parse", "FETCH_HEAD");
  const tar = roda("git", ["archive", ref, "dados.json", ...["v", "banners", "parceiros"].filter((d) => git("ls-tree", ref, d))]);
  roda("tar", ["-x", "-C", SAI], { input: tar });
  dadosDe = new Date(git("log", "-1", "--format=%cI", ref)).toLocaleString("pt-BR", { timeZone: "America/Recife", dateStyle: "short", timeStyle: "short" });
} catch (e) { console.warn("aviso: sem acesso ao catálogo do ar, usei o do repositório (" + String(e.message).split("\n")[0] + ")"); }
const dados = JSON.parse(readFileSync(join(SAI, "dados.json"), "utf8"));
dados.config.cupons = (dados.config.cupons ?? []).filter((c) => !c.selo); // cupom de parceiro é cifrado: o teste não tem como abrir
writeFileSync(join(SAI, "dados.json"), JSON.stringify(dados));
roda("node", ["_ferramentas/gerar-paginas.mjs"], { env: { ...process.env, RAIZ_SITE: SAI }, stdio: ["ignore", "ignore", "inherit"] });

// 4. painel, página do parceiro, acompanhar e entregador
for (const d of ["painel", "parceiro"]) cpSync(join(REPO, "plataforma/servidor/publico", d), join(SAI, d), { recursive: true });
cpSync(join(REPO, "plataforma/paginas"), SAI, { recursive: true });

// 5. troca os endereços de verdade e marca as páginas
const TROCAS = [["https://drgiga-plataforma.drgiga.workers.dev", URL_TESTE], ["https://drgigasuplementos.com.br", URL_TESTE], ["drgigasuplementos.com.br", new URL(URL_TESTE).host], ["https://drgiga.github.io", URL_TESTE], ["drgiga.github.io", new URL(URL_TESTE).host], ["https://wa.me/", URL_TESTE + "/teste/zap/"], ["https://api.whatsapp.com/send?", URL_TESTE + "/teste/zap/?"]];
const PROIBIDO = /drgiga\.github\.io|drgigasuplementos\.com\.br|loja-endereco" content|drgiga-plataforma\.|wa\.me\/|api\.whatsapp\.com|whatsapp:\/\/|api\.github\.com|raw\.githubusercontent|api\.tiny\.com|api\.asaas/;
const SELO = '<div aria-hidden="true" style="position:fixed;left:0;top:50%;z-index:2147483647;transform:translateY(-50%);writing-mode:vertical-rl;background:#d90429;color:#fff;font:700 11px/1 system-ui,sans-serif;letter-spacing:.12em;padding:10px 4px;border-radius:0 6px 6px 0;pointer-events:none">TESTE</div>';
const arquivos = (d) => readdirSync(d).flatMap((n) => { const f = join(d, n); return statSync(f).isDirectory() ? arquivos(f) : [f]; });
const ruins = [];
for (const f of arquivos(SAI)) {
  if (!/\.(html|js|css|json|xml|txt|webmanifest)$/.test(f)) continue;
  const antes = readFileSync(f, "utf8");
  let t = antes;
  // a mudança de endereço não vale aqui: com os endereços trocados, a loja de teste mandaria para ela mesma sem parar
  if (f.endsWith(".html")) t = t.replace(/<meta name="loja-endereco"[^>]*>\n?/g, "");
  if (f === join(SAI, "endereco.js")) t = "/* sem efeito no ambiente de teste */\n";
  for (const [de, para] of TROCAS) t = t.replaceAll(de, para);
  if (f.endsWith(".html")) {
    if (t.split("</body>").length !== 2) throw new Error("página sem </body> único: " + f);
    t = t.replace("</body>", () => SELO + "</body>").replace(/<title>/, "<title>TESTE · ");
  }
  if (PROIBIDO.test(t)) ruins.push(`${f.slice(SAI.length + 1)}: ${t.match(new RegExp(".{0,40}(" + PROIBIDO.source + ").{0,20}"))?.[0]}`);
  if (t !== antes) writeFileSync(f, t);
}
if (ruins.length) { console.error("Sobrou endereço de verdade no pacote de teste:\n" + ruins.join("\n")); process.exit(1); }
writeFileSync(join(SAI, "robots.txt"), "User-agent: *\nDisallow: /\n");
rmSync(join(SAI, "sitemap.xml"), { force: true });
// trava também no navegador: a página de teste só conversa com o próprio servidor de teste e com a busca de CEP
writeFileSync(join(SAI, "_headers"), `/*
  X-Robots-Tag: noindex, nofollow
  Content-Security-Policy: connect-src 'self' data: blob: https://viacep.com.br https://brasilapi.com.br; form-action 'self'
`);
appendFileSync(join(SAI, "_headers"), readFileSync(join(REPO, "plataforma/servidor/publico/_headers"), "utf8"));

// 6. o que o servidor de teste usa para começar: catálogo, banco vazio (com o que as migrações põem) e pedidos de exemplo
cpSync(join(SAI, "dados.json"), join(SAI, "_teste/dados-inicial.json"));
rmSync(join(SAI, "dados.json")); // quem responde /dados.json é o servidor, com o que o painel de teste publicou
const db = new DatabaseSync(":memory:"), MIG = join(REPO, "plataforma/servidor/migrations");
for (const f of readdirSync(MIG).sort()) db.exec(readFileSync(join(MIG, f), "utf8"));
const banco = {};
for (const { name } of db.prepare("SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%'").all()) banco[name] = db.prepare(`SELECT * FROM "${name}"`).all();
writeFileSync(join(SAI, "_teste/banco-inicial.json"), JSON.stringify(banco));
const COPIAS = join(REPO, "plataforma/servidor/testes/copias-do-site");
writeFileSync(join(SAI, "_teste/pedidos.json"), JSON.stringify(readdirSync(COPIAS).sort().map((f, i) => ({ ...JSON.parse(readFileSync(join(COPIAS, f), "utf8")), name: `Cliente Exemplo ${i + 1}`, phone: `(81) 90000-00${String(i + 1).padStart(2, "0")}`, email: undefined }))));
writeFileSync(join(SAI, "_teste/versao.json"), JSON.stringify({ commit: git("rev-parse", "--short=8", "HEAD"), branch: process.env.GITHUB_REF_NAME ?? git("rev-parse", "--abbrev-ref", "HEAD"), titulo: git("log", "-1", "--format=%s").replace(/\s*\[teste\]/g, ""), dados: dadosDe }));
console.log(`pacote de teste pronto para ${URL_TESTE} (catálogo: ${dadosDe})`);
