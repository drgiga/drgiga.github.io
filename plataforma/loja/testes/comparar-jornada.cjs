// "O código mudou por dentro; o cliente percebe alguma coisa?" Faz a mesma navegação com o app.js antigo e com o novo e compara, passo a passo:
// a página inteira (HTML), a imagem da tela, a mensagem do WhatsApp e a cópia do pedido que vai ao painel. Usado para dividir a loja em partes (24/12).
// Uso: node plataforma/loja/testes/comparar-jornada.cjs <app.js antigo> [app.js novo]
//   antigo: git show origin/oficial:app.js > /tmp/antigo.js . Sem o segundo, usa plataforma/loja/dist/app.js (rode o build.sh antes).
//   CSS=<app.css novo> CSS_ANTIGO=<app.css antigo> (sem ele, o da raiz): cada passagem usa o seu, e o teste compara também o estilo calculado de cada elemento da página, inclusive fora da tela.
//     (os nomes das classes podem mudar; o que elas desenham, não)
//   VP=cel,tablet,pc escolhe os tamanhos (padrão: cel,pc). SO=home,entrega roda só essas jornadas. Sai com 1 se algo mudar; o que mudou fica em /tmp/comparar-jornada/.
// O relógio da página é controlado e o acaso é fixo, para carrossel e número do pedido saírem iguais nos dois. Nada sai daqui.
const { chromium, devices } = require("playwright");
const http = require("node:http"), fs = require("node:fs"), path = require("node:path");
const RAIZ = path.resolve(__dirname, "../../.."), OUT = process.env.SAIDA || "/tmp/comparar-jornada";
const APPS = [path.resolve(process.argv[2]), path.resolve(process.argv[3] || path.join(__dirname, "../dist/app.js"))].map((f) => fs.readFileSync(f));
fs.rmSync(OUT, { recursive: true, force: true }); fs.mkdirSync(OUT, { recursive: true });
const CSS = process.env.CSS ? { novo: fs.readFileSync(process.env.CSS), antigo: fs.readFileSync(process.env.CSS_ANTIGO || path.join(RAIZ, "app.css")) } : null, TELAS = (process.env.VP || "cel,pc").split(",");
const dados = JSON.parse(fs.readFileSync(process.env.DADOS_JSON || path.join(RAIZ, "plataforma/servidor/testes/amostra/dados.json"), "utf8"));
const TIPOS = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".json": "application/json", ".webp": "image/webp", ".jpg": "image/jpeg", ".png": "image/png", ".svg": "image/svg+xml" };
const servidor = http.createServer((q, r) => {
  let f = path.join(RAIZ, decodeURIComponent(q.url.split("?")[0])); if (fs.existsSync(f) && fs.statSync(f).isDirectory()) f = path.join(f, "index.html");
  fs.readFile(f, (e, d) => { r.writeHead(e ? 404 : 200, { "content-type": TIPOS[path.extname(f)] || "text/plain" }); r.end(e ? "" : d); });
});
const WHEY = "whey-2w-concentrado-e-isolado-907g-zero-lactose-byopure-byo10", CREAT = "creatina-100-210g-byopure-byo025", CAFE = "caffeine-200mg-60-capsulas-byopure-byo42";
const PARCEIRO = { codigo: "NUTRITESTE", tipo: "percent", valor: 15, ativo: true, skus: ["BYO10", "BYO025"], pagina: { nome: "Parceiro de Teste", marca: "Byopure" } };

// Cada jornada recebe { p, D (janela aberta), ir, toca, passo }. "passo" fotografa e guarda o estado.
const compra = (itens, entrega, pag, extra = {}) => async (t) => {
  for (const [slug, sabor, vezes] of itens) {
    await t.ir(`/produto/${slug}/${extra.busca || ""}`);
    if (sabor) await t.toca(t.p.locator("main button").filter({ hasText: new RegExp(`^${sabor}$`) }).first());
    for (let i = 1; i < vezes; i++) await t.toca(t.p.locator("[role=group][aria-label^=Quantidade] button").last());
    await t.toca(t.p.locator("button:visible").filter({ hasText: /^\s*comprar(\s*[•·].*)?\s*$/i }).last());
    await t.passo("carrinho " + slug.slice(0, 12));
  }
  const seguir = () => t.toca(t.D.locator("button:visible", { hasText: /^\s*(?:continuar|finalizar compra|ir para o pagamento)/i }).last());
  await seguir(); await seguir(); await t.passo("dados vazios");
  await t.D.locator("input[name=customerName]").fill("Teste da Loja"); await t.D.locator("input[name=customerPhone]").pressSequentially("81999998888");
  await t.passo("dados"); await seguir();
  if (entrega === "retirada") await t.toca(t.D.locator("button:visible", { hasText: /Retirada/ }).first());
  else {
    await t.toca(t.D.locator("button:visible", { hasText: /^\s*Entrega/ }).first());
    const cep = t.D.locator("input[name=cep]"); await cep.fill(""); await cep.pressSequentially(entrega); await t.espera(2500);
    for (const [n, v] of [["street", "Rua Teste"], ["neighborhood", "Bairro Teste"], ["city", "Cidade Teste"], ["state", "PE"], ["addressNumber", "100"]]) { const i = t.D.locator(`input[name=${n}]:visible`); if ((await i.count()) && !(await i.inputValue())) await i.fill(v); }
  }
  await t.espera(500); await t.passo("entrega"); await seguir();
  if (extra.cupom) {
    const campo = t.D.locator('#coupon-pagamento');
    if (!(await campo.count())) await t.toca(t.D.locator("button:visible", { hasText: /cupom/i }).first());
    await campo.fill(extra.cupom); await t.toca(t.D.locator('button[aria-label="Aplicar cupom de desconto"]')); await t.passo("cupom");
  }
  await t.toca(t.D.locator("label:visible,button:visible", { hasText: { pix: /^\s*Pix/i, dinheiro: /Dinheiro/i, cartao: /^\s*Cart/i }[pag] }).first());
  if (extra.credito) await t.toca(t.D.locator("button[role=switch]", { hasText: /Usar meu crédito/ }));
  await t.passo("pagamento"); if (extra.antes) return extra.antes(t);
  await t.toca(t.D.locator("a:visible,button:visible", { hasText: /enviar pedido/i }).last()); await t.espera(2000);
  await t.passo("enviado", { pedido: true });
};
// Regras diferentes das de hoje, só para estas jornadas: cupons, outro Pix, estoque ao vivo e clube.
const cupom = (codigo, valor, extra) => (d) => d.config.cupons.push({ codigo, tipo: "percent", valor, ativo: true, ...extra });
const pix = (n) => (d) => { d.config.pagamento.condicoes.descontoPixPercentual = n; };
const CLUBE = { regras: { ativo: true, nome: "Clube de Teste", meta: 200, valor: 1000, validade: 180, maxPct: 20, carencia: 7, extras: null, dobro: { skus: ["BYO42"], dias: [] } }, conta: { nome: "Teste", final: "8888", estado: "ativo", codigo: "TESTE", aniversario: false, saldo: 650, credito: 3000, aCaminho: 0, falta: 0, vence: null, comemora: null, extrato: [] } };
const com = (f, op) => Object.assign(f, op);
const abreCarrinho = (t) => t.toca(t.p.locator("header button:has(svg.lucide-shopping-cart)").first());
// Com cupom e frete já calculados: recarrega a loja, muda a quantidade e tira um produto.
const mexeNoCarrinho = async (t) => {
  await t.ir("/"); await t.passo("início com carrinho salvo"); await abreCarrinho(t); await t.passo("carrinho reaberto");
  await t.toca(t.D.locator('button[aria-label^="Aumentar quantidade de Creatina"]').first()); await t.passo("mais uma creatina");
  await t.toca(t.D.locator('button[aria-label^="Diminuir quantidade de Creatina"]').first()); await t.toca(t.D.locator('button[aria-label^="Diminuir quantidade de Creatina"]').first()); await t.passo("menos duas creatinas");
  await t.toca(t.D.locator('button[aria-label^="Remover Whey"]').first()); await t.espera(4000); await t.passo("sem o whey");
};
const JORNADAS = {
  home: async (t) => { await t.ir("/"); await t.passo("topo"); for (let i = 1; i <= 8; i++) { await t.p.evaluate((y) => scrollTo(0, y), i * 900); await t.espera(400); } await t.passo("rolada"); await t.ir("/"); await t.toca(t.p.locator('button[aria-label^="Favoritar"]').first()); await t.passo("favoritou"); await t.ir("/favoritos/"); await t.passo("favoritos"); },
  menu: async (t) => { await t.ir("/"); await t.toca(t.p.locator('button[aria-label="Abrir menu de categorias"]').first()); await t.passo("menu"); await t.toca(t.p.locator("[role=dialog] button:visible,[role=dialog] a:visible", { hasText: /^Proteínas/ }).first()); await t.passo("menu aberto"); await t.toca(t.p.locator("[role=dialog] button:visible,[role=dialog] a:visible", { hasText: /Ver tud|Todos|Whey/ }).first()); await t.passo("categoria"); await t.toca(t.p.locator("#filtros-categoria button").nth(1)); await t.passo("tipo"); await t.p.goBack(); await t.espera(800); await t.passo("voltar"); },
  paginas: async (t) => { for (const r of ["/ofertas/", "/mais-vendidos/", "/categoria/creatinas-aminoacidos/", "/#objetivos", `/produto/${CREAT}/`, "/produto/nao-existe/"]) { await t.ir(r); await t.passo(r); } },
  // página do produto de cima a baixo: fotos, sabores, tabela do leve mais, "Compre junto", avaliação, esgotado e "me avise"
  produto: async (t) => {
    const desce = async (n) => { for (let i = 1; i <= 5; i++) { await t.p.evaluate((y) => scrollTo(0, y), i * 700); await t.espera(500); await t.passo(`${n} ${i}`); } };
    await t.ir(`/produto/${WHEY}/`); await t.passo("whey"); for (const s of ["Chocolate", "Baunilha"]) { const b = t.p.locator("main button").filter({ hasText: new RegExp(`^${s}`) }).first(); if (await b.count()) await t.toca(b); await t.passo("sabor " + s); } await desce("whey");
    await t.ir(`/produto/${CREAT}/`); const linha = t.p.locator('section[aria-label="Desconto por quantidade"] button').last(); await t.toca(linha); await t.passo("leve 3"); await desce("creatina");
    const junto = t.p.locator("main button:visible", { hasText: /adicionar|avaliar/i }); for (let i = 0; i < Math.min(2, await junto.count()); i++) { await t.toca(junto.nth(i)); await t.passo("botão " + i); }
  },
  esgotado: com(async (t) => { for (const s of [WHEY, CREAT]) { await t.ir(`/produto/${s}/`); await t.passo("esgotado " + s.slice(0, 8)); const b = t.p.locator("main button:visible", { hasText: /avis/i }).first(); if (await b.count()) { await t.toca(b); await t.passo("me avise"); } } }, { dados: (d) => { for (const p of d.produtos) { p.st = 0; for (const v of p.v ?? []) v.st = 0; } } }),
  // a página inicial seção por seção, com uma imagem em cada altura; "Vistos recentemente" e "Para você" só aparecem para quem já olhou produtos
  secoes: async (t) => {
    await t.ir(`/produto/${WHEY}/`); await t.ir(`/produto/${CREAT}/`); await t.ir("/");
    for (let y = 0; y <= 8400; y += 700) { await t.p.evaluate((v) => scrollTo(0, v), y); await t.espera(500); await t.passo("altura " + y); }
  },
  filtros: async (t) => {
    await t.ir("/categoria/proteinas/"); const ordem = t.p.locator('select[aria-label="Ordenar"]:visible').first(); if (!(await ordem.count())) throw Error("sem ordenar");
    for (const v of await ordem.locator("option").evaluateAll((o) => o.map((x) => x.value))) { await ordem.selectOption(v); await t.espera(400); await t.passo("ordem " + v); }
    await t.toca(t.p.locator('[aria-label^="Abrir filtros"]:visible').first()); await t.passo("janela"); const j = t.p.locator('[role=dialog][aria-label="Filtrar produtos"]'), op = j.locator(".lf-opts button,.lf-opts label");
    const n = await op.count(); for (const i of [0, Math.floor(n / 2)]) { await t.toca(op.nth(i)); await t.passo("opção " + i); }
    await t.toca(j.locator('[aria-label="Fechar filtros"]')); await t.passo("filtrado"); await t.toca(t.p.locator(".lf-chip.lf-on:visible").first()); await t.passo("tirou um filtro");
  },
  parceria: async (t) => {
    await t.ir("/"); const b = t.p.locator('section[aria-label="Parcerias com a Dr. Giga"] [aria-label*="preencher cadastro"]'), n = await b.count(); if (!n) throw Error("sem banner de parceria");
    for (let i = 0; i < n; i++) { await b.nth(i).scrollIntoViewIfNeeded(); await t.toca(b.nth(i)); await t.espera(1200); await t.passo("cadastro " + i); const cs = t.p.locator(".pf-box input:visible"); for (let k = 0; k < await cs.count(); k++) await cs.nth(k).fill("81999998888").catch(() => {}); await t.toca(t.p.locator(".pf-box button:visible").last()); await t.passo("seguinte " + i); await t.toca(t.p.locator(".pf-x")); await t.espera(500); }
  },
  // cada objetivo do início e o combo com itens escolhidos
  objetivos: async (t) => {
    await t.ir("/"); const b = () => t.p.locator('main button[aria-label^="Objetivo "]:visible'), n = await b().count(); if (n < 2) throw Error("sem objetivos");
    await t.toca(b().first()); await t.passo("objetivo 0"); for (let i = 1; i < n; i++) { await t.toca(b().nth(i)); await t.passo("objetivo " + i); }
    await t.toca(t.p.locator('[aria-label="Voltar aos objetivos"]')); await t.passo("voltou");
  },
  comboEscolhe: async (t) => { await t.ir("/"); const s = t.p.locator('section:has-text("Monte seu combo") button:visible').first(); if (!(await s.count())) return t.passo("sem combo"); await t.toca(s); for (let i = 0; i < 4; i++) { const b = t.p.locator("[role=dialog] button:visible:not([aria-label^=Fechar])").nth(i); if (await b.count()) await t.toca(b); await t.passo("toque " + i); } },
  busca: async (t) => { await t.ir("/"); const i = t.p.locator("input[type=search],header input").first(); await i.click(); await i.fill("creatina"); await t.espera(900); await t.passo("sugestões"); await i.press("Enter"); await t.espera(900); await t.passo("resultado"); await i.fill("xyzabc"); await i.press("Enter"); await t.espera(900); await t.passo("nada"); },
  logo: async (t) => { await t.ir(`/produto/${CAFE}/`); await t.p.evaluate(() => scrollTo(0, 1200)); await t.espera(500); await t.passo("produto rolado"); await t.toca(t.p.locator('header button:has(img)').first()); await t.passo("logo volta ao início"); },
  combo: async (t) => { await t.ir("/"); const s = t.p.locator('section:has-text("Monte seu combo") button:visible').first(); if (await s.count()) await t.toca(s); await t.passo("combo"); },
  lista: async (t) => { await t.ir("/#lista-" + Buffer.from("BYO025*2|BYO42*1").toString("base64url")); await t.passo("lista recebida"); },
  retirada: compra([[WHEY, "Chocolate", 1]], "retirada", "pix", { cupom: "PRIMEIRA10" }),
  entrega: compra([[CAFE, "", 1]], "54430050", "cartao"),
  longe: compra([[CREAT, "", 3], [WHEY, "Chocolate", 1]], "50740000", "dinheiro"),
  cupomErrado: compra([[CREAT, "", 3]], "55190000", "pix", { cupom: "NAOEXISTE" }),
  leve2: compra([[CREAT, "", 2]], "retirada", "pix"),
  leveComCupomMaior: compra([[CREAT, "", 3]], "54430050", "pix", { cupom: "PRIMEIRA10" }),
  leveComCupomMenor: com(compra([[CREAT, "", 2], [CAFE, "", 1]], "retirada", "cartao", { cupom: "TESTE4" }), { dados: cupom("TESTE4", 4) }),
  semPix: com(compra([[CREAT, "", 2], [WHEY, "Chocolate", 1]], "retirada", "pix", { cupom: "PRIMEIRA10" }), { dados: pix(0) }),
  pix7: com(compra([[CREAT, "", 3], [CAFE, "", 1]], "54430050", "dinheiro"), { dados: pix(7) }),
  naoSoma: com(compra([[WHEY, "Chocolate", 1]], "retirada", "pix", { cupom: "SOZINHO12" }), { dados: cupom("SOZINHO12", 12, { somaComPix: false }) }),
  listaDeProdutos: com(compra([[CREAT, "", 2], [WHEY, "Chocolate", 1], [CAFE, "", 1]], "54430050", "pix", { cupom: "LISTA" }), { dados: cupom("LISTA", 9, { skus: ["BYO10", "BYO025"], pcts: { BYO10: 13 } }) }),
  mexe: compra([[CREAT, "", 2], [WHEY, "Chocolate", 1]], "54430050", "pix", { cupom: "PRIMEIRA10", antes: mexeNoCarrinho }),
  voltaDoZap: async (t) => { await compra([[CREAT, "", 2]], "retirada", "pix")(t); await t.p.goBack().catch(() => {}); await t.espera(3000); await t.ir("/"); await t.passo("voltou do WhatsApp"); await abreCarrinho(t); await t.passo("carrinho depois do pedido"); },
  aoVivo: com(compra([[CREAT, "", 2], [WHEY, "Chocolate", 1]], "54430050", "pix"), { vivo: (d) => ({ ativo: true, p: Object.fromEntries(d.produtos.map((p) => [p.id, p.v?.length ? { st: 90, v: Object.fromEntries(p.v.map((v, i) => [v.l, i % 3 ? 90 : 60])) } : { st: 2 }])) }) }),
  clube: com(compra([[WHEY, "Chocolate", 1], [CAFE, "", 1]], "retirada", "pix", { credito: true }), { vivo: () => ({ ativo: false, clube: CLUBE.regras }), clube: true }),
  parceiro: async (t) => { await t.ir("/?nutri=NUTRITESTE"); await t.passo("página do parceiro"); await compra([[WHEY, "Chocolate", 1]], "retirada", "pix")(t); },
};

// o número do pedido sai do relógio e muda a cada passagem: vira #NUMERO nos dois lados
const semNumero = (s) => s.replace(/(Pedido (?:#|%20)?|Pedido%20%23|\\?"ref\\?":\\?")\d{6}/g, "$1NUMERO");
// diferença de verdade na imagem: suavização de borda varia de uma passagem para outra (poucos pontos, até 64 de 255) e não conta
const mudou = (pg, a, b) => a.equals(b) ? false : pg.evaluate(async (l) => {
  const [x, y] = await Promise.all(l.map(async (s) => { const i = new Image(); i.src = "data:image/png;base64," + s; await i.decode(); const c = document.createElement("canvas"); c.width = i.width; c.height = i.height; const g = c.getContext("2d"); g.drawImage(i, 0, 0); return g.getImageData(0, 0, c.width, c.height); }));
  if (x.width !== y.width || x.height !== y.height) return true;
  let leves = 0; for (let k = 0; k < x.data.length; k++) { const d = Math.abs(x.data[k] - y.data[k]); if (d > 64) return true; if (d > 8) leves++; }
  return leves > x.data.length * 0.0005;
}, [a.toString("base64"), b.toString("base64")]);
const semClasse = (h) => (CSS ? h.replace(/ class="[^"]*"/g, "") : h);
// uma linha por elemento (e pelo que o CSS desenha antes e depois dele) com todas as propriedades calculadas
const ESTILOS = () => {
  // nomes repetidos (margin-inline = margin-left e margin-right etc.) ficam de fora: só deixam o teste lento
  const props = [...getComputedStyle(document.body)].filter((k) => !/^--|^-webkit-(?!line-clamp|box-orient)|(^|-)(inline|block)(-|$)|^(transform|perspective)-origin$/.test(k)), linhas = [];
  // a mesma cor escrita de dois jeitos (rgba e oklab), sombra vazia e coluna de grade em quem não é grade não mudam a tela
  const g = Object.assign(document.createElement("canvas"), { width: 1, height: 1 }).getContext("2d", { willReadFrequently: true }), cores = {};
  const cor = (t) => (cores[t] ??= (g.clearRect(0, 0, 1, 1), (g.fillStyle = t), g.fillRect(0, 0, 1, 1), `cor(${[...g.getImageData(0, 0, 1, 1).data]})`));
  const val = (c, k) => { let v = c.getPropertyValue(k); if (k === "box-shadow") v = v.replaceAll("rgba(0, 0, 0, 0) 0px 0px 0px 0px, ", ""); if (/^grid-template/.test(k) && !/grid/.test(c.display)) return ""; return /(rgba|oklab)\(/.test(v) ? v.replace(/(rgba|oklab)\([^)]*\)/g, cor) : v; };
  const todos = [...document.body.querySelectorAll("*")].filter((e) => !/^(SCRIPT|STYLE)$/.test(e.tagName)).flatMap((e) => [null, "::before", "::after"].flatMap((ps) => { const c = getComputedStyle(e, ps); return ps && c.content === "none" ? [] : [[e, ps, c]]; }));
  // efeitos: primeiro as regras deles; depois, com tudo parado, o resto (senão a posição do letreiro depende do instante)
  const efeito = props.filter((k) => /^(animation|transition)/.test(k)), resto = props.filter((k) => !/^(animation|transition)/.test(k));
  // foto que aparece aos poucos e brilho do selo: dependem de a foto já ter carregado, e o CSS deles vem do app.js, não do app.css
  const regras = todos.map(([e, , c]) => efeito.map((k) => (e.matches("img,.dl-shine") ? "" : c.getPropertyValue(k))));
  const s = document.createElement("style"); s.textContent = "*,*::before,*::after{transition:none!important;animation:none!important}"; document.head.append(s);
  todos.forEach(([e, ps, c], i) => linhas.push([`${e.tagName.toLowerCase()}${ps || ""}.${String(e.getAttribute("class") || "").slice(0, 160)}`, [...regras[i], ...resto.map((k) => val(c, k))].join("\u0001")]));
  s.remove(); return { props: [...efeito, ...resto], linhas };
};
const difEstilo = (a, b) => {
  const l = []; if (a.linhas.length !== b.linhas.length) l.push(`${a.linhas.length} x ${b.linhas.length} elementos`);
  a.linhas.forEach(([n, v], i) => {
    if (!b.linhas[i] || v === b.linhas[i][1]) return; const x = v.split("\u0001"), y = b.linhas[i][1].split("\u0001");
    l.push(n + "\n    " + a.props.flatMap((k, j) => (x[j] !== y[j] ? [`${k}: ${x[j]} -> ${y[j]}`] : [])).join("; "));
  });
  return l;
};
async function rodar(b, app, qual, nome, vp) {
  const { defaultBrowserType, ...o } = vp === "cel" ? devices["iPhone 13"] : vp === "tablet" ? { viewport: { width: 820, height: 1180 }, isMobile: true, hasTouch: true } : { viewport: { width: 1366, height: 768 } };
  const ctx = await b.newContext({ ...o, deviceScaleFactor: 1 }); const d = structuredClone(dados); d.config.cupons = [...(d.config.cupons ?? []), PARCEIRO]; JORNADAS[nome].dados?.(d); const passos = []; let zap = [], painel = [];
  await ctx.route((u) => u.hostname !== "localhost", (r) => {
    const u = new URL(r.request().url());
    if (/^(wa\.me|api\.whatsapp\.com)$/.test(u.hostname)) { zap.push(decodeURIComponent(u.href)); return r.fulfill({ body: "ok" }); }
    if (/\/api\/clube\/conta$/.test(u.pathname) && JORNADAS[nome].clube) return r.fulfill({ json: { ...CLUBE.conta, regras: CLUBE.regras }, headers: { "Access-Control-Allow-Origin": "*" } });
    if (/\/api\/estoque$/.test(u.pathname) && JORNADAS[nome].vivo) return r.fulfill({ json: JORNADAS[nome].vivo(d), headers: { "Access-Control-Allow-Origin": "*" } });
    if (/workers\.dev$/.test(u.hostname)) { const post = r.request().method() === "POST"; if (post) painel.push(u.pathname + " " + r.request().postData()); return r.fulfill({ status: 200, body: post ? "{}" : '{"ativo":false}', headers: { "Access-Control-Allow-Origin": "*", "Content-Type": "application/json" } }); }
    return r.abort();
  });
  await ctx.route(/\/app\.js/, (r) => r.fulfill({ body: app, contentType: "text/javascript" }));
  if (CSS) await ctx.route(/\/app\.css/, (r) => r.fulfill({ body: CSS[qual], contentType: "text/css" }));
  await ctx.route(/\/dados\.json/, (r) => r.fulfill({ json: d }));
  await ctx.addInitScript(() => { let s = 7; Math.random = () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646;
    // rolagem suave anda no relógio de verdade: aqui é imediata
    for (const [o, f] of [[Element.prototype, "scrollIntoView"], [Element.prototype, "scrollTo"], [Element.prototype, "scrollBy"], [window, "scrollTo"], [window, "scrollBy"]]) { const de = o[f]; o[f] = function (...a) { return de.apply(this, a[0] && typeof a[0] === "object" ? [{ ...a[0], behavior: "instant" }] : a); }; }
  });
  if (JORNADAS[nome].clube) await ctx.addInitScript(() => { try { localStorage.setItem("drgiga-clube", "teste"); } catch { /* página em branco */ } });
  const p = await ctx.newPage(); p.setDefaultTimeout(8000); let agora = Date.parse("2026-12-24T12:00:00-03:00"); await p.clock.install({ time: agora }); await p.clock.pauseAt(agora += 60_000);
  const erros = []; p.on("pageerror", (e) => erros.push(e.message));
  // o tempo da página só anda aqui: deixa a rede responder e adianta o relógio em fatias
  const espera = async (ms = 1200) => { for (let i = 0; i < 6; i++) { await p.waitForLoadState("networkidle").catch(() => {}); await p.clock.runFor(Math.ceil(ms / 6)); } };
  const t = {
    p, D: p.locator("[role=dialog]"), espera,
    ir: async (r) => { await p.goto("about:blank"); await p.goto(`http://localhost:${servidor.address().port}${r}`); await espera(3000); },
    toca: async (l) => { await l.evaluate((e) => { e.scrollIntoView({ block: "center" }); e.click(); }); await espera(); },
    passo: async (n, { pedido } = {}) => {
      if (pedido) { passos.push({ n, html: semNumero(JSON.stringify({ zap, painel }, null, 1)), pedido: true }); zap = []; painel = []; return; }
      await espera(2400); // números que sobem e janelas que deslizam terminam
      await p.screenshot(); await new Promise((ok) => setTimeout(ok, 150)); // o aviso de "botão apareceu na tela" vem no relógio de verdade, depois de desenhar
      const html = semNumero(await p.evaluate(() => { const emOrdem = () => { const c = document.body.cloneNode(true); c.querySelectorAll(".cfly").forEach((e) => e.remove()); for (const e of c.querySelectorAll("*")) { const l = [...e.attributes].sort((x, y) => (x.name < y.name ? -1 : 1)); l.forEach((x) => e.removeAttributeNode(x)); l.forEach((x) => e.setAttributeNode(x)); } return c.innerHTML; }; /* a ordem dos atributos não muda a tela */ return location.pathname + location.search + location.hash + "\n" + emOrdem().replace(/<script[\s\S]*?<\/script>/g, "").replace(/ data-(dl-seen|nx-fade|cfly-bump)="[^"]*"/g, ""); })); // essas marcas só dizem que um efeito já passou
      // só as fotos que estão na tela: as de baixo têm loading="lazy" e não carregam enquanto ninguém rola
      for (let i = 0; i < 40 && (await p.evaluate(() => [...document.images].some((i) => { const c = i.getBoundingClientRect(); return !i.complete && c.bottom > 0 && c.top < innerHeight && c.right > 0 && c.left < innerWidth; }))); i++) await new Promise((ok) => setTimeout(ok, 50));
      // efeito que ainda está andando no relógio de verdade: espera a tela parar (duas fotos seguidas iguais)
      const foto = () => p.screenshot({ animations: "disabled", caret: "hide", style: "*,*::before,*::after{transition:none!important;scroll-behavior:auto!important}" }); let img = await foto();
      for (let i = 0; i < 10; i++) { await new Promise((ok) => setTimeout(ok, 150)); const outra = await foto(), parou = outra.equals(img); img = outra; if (parou) break; }
      passos.push({ n, html, img, estilo: CSS && (await p.evaluate(ESTILOS)) });
    },
  };
  let falha = ""; try { await JORNADAS[nome](t); } catch (e) { falha = e.message.split("\n")[0].slice(0, 200); await p.screenshot({ path: `${OUT}/${vp}-${nome}-parou-${qual}.png` }).catch(() => {}); }
  await ctx.close(); return { passos, erros, falha };
}
(async () => {
  await new Promise((ok) => servidor.listen(0, ok)); const b = await chromium.launch(), lupa = await b.newPage(); let ruim = 0, total = 0;
  const nomes = process.env.SO ? process.env.SO.split(",") : Object.keys(JORNADAS);
  for (const vp of TELAS) for (const nome of nomes) {
    const par = () => Promise.all(APPS.map((app, i) => rodar(b, app, ["antigo", "novo"][i], nome, vp)));
    const [a, n] = await par();
    // imagem: uma janela às vezes para 1 ponto acima ou abaixo. Diferença de verdade se repete; só conta a que aparece nas 3 passagens.
    // o mesmo vale para o estilo: um efeito de comemoração pode terminar um instante antes ou depois.
    const imagem = new Set(), estilo = new Map(); const olha = async (l, m) => { for (const [i, x] of l.passos.entries()) { const y = m.passos[i]; if (!y?.img) continue; if (imagem.has(i) && !(await mudou(lupa, x.img, y.img))) imagem.delete(i); if (estilo.has(i)) { const d = difEstilo(x.estilo, y.estilo); d.length ? estilo.set(i, d) : estilo.delete(i); } } };
    a.passos.forEach((x, i) => { if (x.img) imagem.add(i); if (x.estilo) estilo.set(i, []); }); await olha(a, n);
    for (let vez = 0; vez < 2 && imagem.size + estilo.size; vez++) { console.log(`(${vp} ${nome}: refazendo por causa da imagem ou do estilo de "${[...new Set([...imagem, ...estilo.keys()])].map((i) => a.passos[i].n).join('", "')}")`); await olha(...(await par())); }
    // jornada que para no meio não provou nada: reprova mesmo se parar igual nos dois
    for (const [q, r] of [["antigo", a], ["novo", n]]) if (r.falha || r.erros.length) { ruim++; console.log(`FALHA ${vp} ${nome} (${q}): ${r.falha} ${r.erros.join(" | ")}`); }
    if (a.passos.length !== n.passos.length) ruim++;
    for (const [i, x] of a.passos.entries()) {
      const y = n.passos[i]; if (!y) continue; total++;
      const muda = [semClasse(x.html) !== semClasse(y.html) && (x.pedido ? "pedido" : "página"), imagem.has(i) && "imagem"].filter(Boolean);
      const est = estilo.get(i) ?? []; if (est.length) { muda.push(`estilo de ${est.length}`); fs.writeFileSync(`${OUT}/${vp}-${nome}-${i}-estilo.txt`, est.join("\n")); }
      if (x.pedido && !/TOTAL/i.test(x.html)) muda.push("sem mensagem de pedido");
      console.log(`${muda.length ? "MUDOU " + muda.join("+") : "igual"} | ${vp} | ${nome} | ${x.n}`);
      if (muda.length) { ruim++; const f = `${OUT}/${vp}-${nome}-${i}`; for (const [q, z] of [["antigo", x], ["novo", y]]) { fs.writeFileSync(`${f}-${q}.html`, z.html.replace(/></g, ">\n<")); if (z.img) fs.writeFileSync(`${f}-${q}.png`, z.img); } }
    }
  }
  await b.close(); servidor.close(); console.log(ruim ? `${ruim} diferença(s) ou falha(s) em ${total} passos` : `tudo igual em ${total} passos`); process.exit(ruim ? 1 : 0);
})();
