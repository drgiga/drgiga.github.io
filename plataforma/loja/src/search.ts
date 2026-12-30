// Busca inteligente do catálogo: entende o cliente mesmo quando ele não
// digita a palavra 100% exata.
//
// - Ignora acentos, maiúsculas, espaços extras e pontuação
//   ("sache", "sachê" e "SACHÊ" são a mesma busca).
// - Tolera erro de digitação de 1–2 letras, letra trocada/faltando e
//   transposição ("whei", "lactosi", "byobif", "baiopure", "izulado"),
//   com distância de edição (Damerau–Levenshtein) + chave fonética
//   simples do português ("uei"/"wei" soam como "whey").
// - Entende sinônimos e o jeito que o cliente fala: "proteina da carne /
//   beef / bife", "sem lactose / intolerante", "dose / dose única /
//   sachê", "pote", marcas aproximadas ("atletica", "niu milen").
// - Procura em nome, marca, categoria/subcategoria, sabores e
//   palavras-chave; vários termos em qualquer ordem
//   ("chocolate whey", "carne limao").
// - Ordena por relevância (exato primeiro, aproximado depois) e sugere
//   "Você quis dizer…?" quando a palavra digitada não existe no catálogo
//   mas uma parecida existe.

export type SearchableProduct = {
  name: string;
  brand?: string;
  flavor: string;
  category: string;
  /** Também está em: o grupo (Whey Protein) e as marcas (zero lactose). */
  categoryKeys?: string[];
  categoryLabel: string;
  sku: string;
};

type IndexedToken = {
  token: string;
  weight: number;
  /** Forma de exibição pro "Você quis dizer…?" (ausente = apelido interno). */
  display?: string;
};

export type SearchIndexEntry<T extends SearchableProduct> = {
  product: T;
  tokens: IndexedToken[];
  /** Nome + sabores + categoria normalizados, pra bônus de frase exata. */
  phrase: string;
  order: number;
};

export type SearchResult<T extends SearchableProduct> = {
  product: T;
  score: number;
  /** true quando todos os termos casaram de forma exata (sem aproximação). */
  exact: boolean;
};

export type SearchOutcome<T extends SearchableProduct> = {
  results: SearchResult<T>[];
  /** Correção sugerida ("Você quis dizer…?"), ou null se já está certo. */
  suggestion: string | null;
  /** true quando há resultado, mas só por aproximação/sinônimo. */
  approximate: boolean;
  /** Busca por necessidade ("insônia", "dor nas juntas"): o assunto dos produtos mostrados. */
  need?: string;
};

/** Minúsculas, sem acentos, pontuação vira espaço. */
export function normalizeSearchText(text: string): string {
  return text
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim()
    .replace(/\s+/g, " ");
}

// Singular simples: "proteinas"→"proteina", "saches"→"sache",
// "vitaminas"→"vitamina". Aplicado dos dois lados (busca e catálogo).
function singular(token: string): string {
  if (token.length > 3 && token.endsWith("s") && !token.endsWith("ss")) {
    return token.slice(0, -1);
  }
  return token;
}

function tokenize(text: string): string[] {
  const normalized = normalizeSearchText(text);
  if (!normalized) return [];
  const tokens: string[] = [];
  for (const raw of normalized.split(" ")) {
    tokens.push(singular(raw));
    // "900g" também responde por "900"; "2w" por "2w" mesmo.
    const split = raw.match(/^(\d+)([a-z]+)$/);
    if (split?.[1]) tokens.push(split[1]);
    const split2 = raw.match(/^([a-z]+)(\d+)$/);
    if (split2?.[1] && split2[1].length > 1) tokens.push(singular(split2[1]));
  }
  return tokens;
}

// Palavras que não decidem a busca ("proteina DA carne", "whey COM
// chocolate"). "sem" sai porque "sem lactose" é o conceito lactose;
// "zero" fica, porque "zero lactose" é a subcategoria.
const STOPWORDS = new Set([
  "a", "o", "as", "os", "um", "uma", "uns", "umas", "de", "da", "do",
  "das", "dos", "e", "em", "no", "na", "nos", "nas", "com", "para",
  "pra", "pro", "sem", "que", "tem", "quero", "queria",
]);

// Sinônimos do lado de quem busca: o termo digitado também procura pelos
// termos canônicos do catálogo.
const QUERY_SYNONYMS: Record<string, string[]> = {
  uei: ["whey"],
  wei: ["whey"],
  protein: ["proteina"],
  beef: ["carne"],
  bife: ["carne"],
  bovina: ["carne"],
  bovino: ["carne"],
  intolerante: ["lactose"],
  intolerancia: ["lactose"],
  dose: ["sache"],
  amostra: ["sache"],
  creatine: ["creatina"],
  pretreino: ["pre", "treino"],
  barrinha: ["snack", "barrinha"],
  snack: ["barrinha"],
  // Grafia da Olist e jeito de falar das categorias novas.
  snacs: ["snack"],
  lanche: ["snack", "barrinha"],
  salgadinho: ["snack", "salgadinho"],
  clinica: ["saude", "vitamina"],
  clinical: ["saude", "vitamina"],
  saude: ["vitamina", "saude"],
  emagrecer: ["termogenico", "peso"],
  emagrecimento: ["termogenico", "peso"],
  // Ganho de massa é o hipercalórico (em Proteínas desde 15/12/2026).
  engordar: ["hipercalorico"],
  hipercalorica: ["hipercalorico"],
  queimar: ["termogenico"],
  gordura: ["termogenico"],
  energia: ["energetico", "pre", "treino", "energia"],
  energetico: ["energia"],
  dormir: ["sono"],
  multivitaminico: ["vitamina", "multivitaminico"],
  cromo: ["picolinato"],
  coqueteleira: ["acessorio"],
  camisa: ["acessorio"],
  caneca: ["acessorio"],
  testo: ["hormonal", "tribulus"],
  vitamina: ["vitamina"],
  isolada: ["isolado"],
  hidrolisada: ["hidrolisado"],
  concentrada: ["concentrado"],
  blend: ["blend"],
  niu: ["new"],
};

const VALID_SYNONYM_WORDS = new Set([
  "dose", "bife", "beef", "intolerante", "intolerancia", "protein",
  "amostra", "bovina", "bovino", "creatine", "barrinha", "snack",
  "isolada", "hidrolisada", "concentrada", "blend",
  "lanche", "emagrecer", "emagrecimento", "queimar", "gordura", "engordar",
  "dormir", "coqueteleira", "camisa", "caneca", "clinica", "saude",
  "energia", "salgadinho",
]);

// Chave fonética grosseira do português: junta o que soa igual.
// whey→uei, wei→uei, byobeef→biobif, byobif→biobif, izulado→isulado,
// atlhetica→atletica, millen→milen.
function phonetic(token: string): string {
  return token
    .replace(/ph/g, "f")
    .replace(/ch/g, "x")
    .replace(/lh/g, "l")
    .replace(/nh/g, "n")
    .replace(/w/g, "u")
    .replace(/y/g, "i")
    .replace(/k/g, "c")
    .replace(/z/g, "s")
    .replace(/h/g, "")
    .replace(/ee/g, "i")
    .replace(/([a-z])\1+/g, "$1");
}

// Distância de edição com transposição de letras vizinhas custando 1
// ("wyeh"→"whey"). Retorna > max quando já passou do limite.
function editDistance(a: string, b: string, max: number): number {
  const la = a.length;
  const lb = b.length;
  if (Math.abs(la - lb) > max) return max + 1;
  let prev2: number[] = [];
  let prev: number[] = Array.from({ length: lb + 1 }, (_, j) => j);
  for (let i = 1; i <= la; i++) {
    const cur: number[] = [i];
    let rowMin = i;
    for (let j = 1; j <= lb; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      let value = Math.min(prev[j]! + 1, cur[j - 1]! + 1, prev[j - 1]! + cost);
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) {
        value = Math.min(value, prev2[j - 2]! + 1);
      }
      cur.push(value);
      if (value < rowMin) rowMin = value;
    }
    if (rowMin > max) return max + 1;
    prev2 = prev;
    prev = cur;
  }
  return prev[lb]!;
}

function allowedDistance(length: number): number {
  if (length <= 3) return 0;
  if (length <= 5) return 1;
  return 2;
}

/**
 * Nota de casamento entre um termo buscado e um termo do catálogo:
 * 100 = exato; 0 = não casa. Prefixo (ainda digitando) e fonética
 * contam alto; erro de 1–2 letras conta um pouco menos.
 */
function tokenScore(query: string, candidate: string): number {
  if (!query || !candidate) return 0;
  if (query === candidate) return 100;
  const phonQuery = phonetic(query);
  const phonCandidate = phonetic(candidate);
  if (phonQuery === phonCandidate && phonQuery.length >= 3) return 92;
  // Ainda digitando: "choco" já mostra chocolate.
  if (query.length >= 2 && candidate.startsWith(query)) {
    return 78 + Math.round((query.length / candidate.length) * 14);
  }
  if (candidate.length >= 4 && query.startsWith(candidate)) return 74;
  if (query.length >= 4 && candidate.includes(query)) return 70;

  const max =
    Math.min(query.length, candidate.length) <= 3
      ? 0
      : allowedDistance(Math.max(query.length, candidate.length));
  if (max > 0) {
    const distance = Math.min(
      editDistance(query, candidate, max),
      editDistance(phonQuery, phonCandidate, max),
    );
    if (distance <= max) {
      // Primeira letra igual dá mais confiança (erro típico é no meio/fim).
      const firstLetterBonus = query[0] === candidate[0] ? 4 : 0;
      return 84 - distance * 12 + firstLetterBonus;
    }
  }
  return 0;
}

// Palavras-chave geradas a partir do produto: o jeito que o cliente fala
// mesmo quando a palavra não está no nome ("pote" pro pote de 907g,
// "intolerante" pra subcategoria zero lactose, "bife" pra proteína da
// carne). `display` só nas formas que fazem sentido sugerir de volta.
function keywordTokens(product: SearchableProduct): IndexedToken[] {
  const has = (key: string) => product.category === key || (product.categoryKeys ?? []).includes(key);
  const name = normalizeSearchText(product.name);
  const keywords: IndexedToken[] = [];
  const add = (token: string, display?: string) =>
    keywords.push({ token: singular(token), weight: 6, display });

  if (product.category.startsWith("proteinas-")) add("proteina", "Proteína");
  if (has("proteinas-zero-lactose")) {
    add("zero", "Zero");
    add("lactose", "Lactose");
    add("intolerante");
    add("intolerancia");
  }
  if (has("proteinas-carne") || /(carne|beef)/.test(name)) {
    add("carne", "Carne");
    add("beef", "Beef");
    add("bife");
  }
  if (/\bwhey\b/.test(name) || has("proteinas-whey")) {
    add("whey", "Whey");
    add("proteina", "Proteína");
  }
  if (/\b(isolado|isolate|iso)\b/.test(name) || has("proteinas-isolado-hidrolisado")) {
    add("isolado", "Isolado");
  }
  if (/\bhidrolisado\b/.test(name) || has("proteinas-isolado-hidrolisado")) {
    add("hidrolisado", "Hidrolisado");
  }
  if (/\bconcentrado\b/.test(name) || has("proteinas-concentrado")) {
    add("concentrado", "Concentrado");
  }
  if (/\bblend/.test(name) || has("proteinas-blends")) {
    add("blend", "Blend");
  }
  if (has("proteinas-hipercalorico") || /hipercalorico/.test(name)) {
    // Jeito que o cliente procura ganho de massa, mesmo sem a palavra
    // "hipercalórico" no nome do produto.
    add("hipercalorico", "Hipercalórico");
    add("massa", "Massa");
    add("ganho");
    add("ganhar");
    add("peso");
    add("engordar");
    add("caloria");
  }
  const isSache = /\b(sache|dose unica)\b/.test(name);
  if (isSache) {
    add("sache", "Sachê");
    add("dose", "Dose");
    add("unica");
  } else if (/\bpote\b/.test(name) || /\b\d{3,4}\s?g\b/.test(name) || /\b1\s?kg\b/.test(name)) {
    // Pote grande (900g, 907g, 1kg…) responde por "pote" mesmo sem a
    // palavra no nome; sachê de 30g não.
    add("pote", "Pote");
  }
  if (product.category.startsWith("energia-")) {
    add("energia", "Energia");
    if (product.category === "energia-pre-treino") {
      add("pre");
      add("treino", "Pré-treino");
    }
    if (product.category === "energia-energetico") add("energetico", "Energético");
  }
  if (product.category.startsWith("amino-")) {
    add("aminoacido", "Aminoácidos");
    if (product.category === "amino-creatina") add("creatina", "Creatina");
  }
  if (product.category.startsWith("peso-")) {
    add("perder");
    add("peso", "Perder Peso");
    add("emagrecer");
    if (product.category === "peso-termogenico") {
      add("termogenico", "Termogênico");
      add("queimar");
      add("gordura");
    }
  }
  if (product.category.startsWith("saude-")) {
    add("saude", "Saúde");
    add("vitamina", "Vitamina");
    add("clinica");
    if (product.category === "saude-sono") add("dormir");
    if (product.category === "saude-multivitaminico") add("multivitaminico", "Multivitamínico");
  }
  if (product.category.startsWith("hormonal-")) {
    add("hormonal", "Pré-Hormonais");
    add("testo");
  }
  if (product.category.startsWith("snacks-")) {
    add("snack", "Snack");
    add("lanche");
    if (product.category === "snacks-barrinhas") add("barrinha", "Barrinha");
    if (product.category === "snacks-salgadinhos") add("salgadinho", "Salgadinhos");
  }
  if (product.category === "acessorios") add("acessorio", "Acessórios");
  return keywords;
}

export function buildSearchIndex<T extends SearchableProduct>(
  products: T[],
): SearchIndexEntry<T>[] {
  return products.map((product, order) => {
    const tokens: IndexedToken[] = [];
    const seen = new Set<string>();
    const push = (token: string, weight: number, display?: string) => {
      const key = `${token}|${weight}`;
      if (!token || seen.has(key)) return;
      seen.add(key);
      tokens.push({ token, weight, display });
    };

    // Nome (a marca costuma vir depois da barra: "… / Byopure").
    for (const word of product.name.split(/\s+/)) {
      const display = word.replace(/[^A-Za-zÀ-ÿ0-9]/g, "");
      for (const token of tokenize(word)) {
        push(token, 10, display && singular(normalizeSearchText(display)) === token ? display : undefined);
      }
    }
    for (const token of tokenize(product.sku)) push(token, 5);
    for (const token of tokenize(product.brand ?? "")) push(token, 5);
    // Sabores: "carne limao" acha o ByoBeef de limão.
    for (const flavor of product.flavor.split(/[;•]/)) {
      for (const word of flavor.split(/\s+/)) {
        const display = word.replace(/[^A-Za-zÀ-ÿ0-9]/g, "");
        for (const token of tokenize(word)) {
          push(token, 7, display && singular(normalizeSearchText(display)) === token ? display : undefined);
        }
      }
    }
    for (const token of tokenize(product.categoryLabel)) push(token, 6);
    for (const keyword of keywordTokens(product)) {
      push(keyword.token, keyword.weight, keyword.display);
    }

    return {
      product,
      tokens,
      phrase: normalizeSearchText(`${product.name} ${product.brand ?? ""} ${product.flavor} ${product.categoryLabel}`),
      order,
    };
  });
}

type QueryTerm = {
  raw: string;
  /** Termo digitado + sinônimos canônicos. */
  variants: string[];
};

function queryTerms(query: string): QueryTerm[] {
  const tokens = tokenize(query).filter((t) => !STOPWORDS.has(t));
  const terms: QueryTerm[] = [];
  for (const token of tokens) {
    const synonyms = QUERY_SYNONYMS[token] ?? [];
    // "pretreino" vira dois termos de verdade (pre + treino).
    if (token === "pretreino") {
      terms.push({ raw: "pre", variants: ["pre"] });
      terms.push({ raw: "treino", variants: ["treino"] });
      continue;
    }
    terms.push({ raw: token, variants: [token, ...synonyms.map(singular)] });
  }
  return terms;
}

// Busca por necessidade (28/12/2026): quem digita o que sente ou quer ("insônia", "dor nas juntas", "cansaço"), e não o
// nome do produto. Só entra quando a busca comum não acha nada exato; o que já funcionava continua igual.
// `frases`: todas as palavras da frase precisam estar na busca. `produtos`: categoria (começo da chave) ou nome sem acento,
// do mais direto ao menos direto; produto novo entra sozinho. Suplemento não trata doença: nada de "diabetes", "pressão",
// "ansiedade" ou "depressão" aqui, e o texto da tela só diz o assunto, sem prometer efeito.
const NEEDS: { label: string; frases: string[]; produtos: (string | RegExp)[] }[] = [
  { label: "sono e descanso", frases: ["insonia", "dormir", "sono", "relaxar", "relaxamento", "descansar", "descanso"], produtos: ["saude-sono", "saude-magnesio", "hormonal-zma"] },
  { label: "articulações", frases: ["junta", "articulacao", "articulacoes", "articular", "joelho", "cartilagem", "tendao"], produtos: [/colageno tipo (ii|2)\b/, /curcuma/, "saude-omega-3"] },
  { label: "cabelo, pele e unhas", frases: ["cabelo", "pele", "unha"], produtos: [/biotina|verisol/, /colageno(?! tipo)/] },
  { label: "digestão", frases: ["digestao", "digestivo", "digestiva", "intestino", "intestinal", "estomago"], produtos: ["saude-probioticos", /enzimas? digestiva/] },
  { label: "imunidade", frases: ["imunidade", "imune", "imunologico"], produtos: [/vitamina c\b/, /vitamina d3?\b/, /zinco/, "saude-multivitaminico"] },
  { label: "disposição e energia", frases: ["cansaco", "cansado", "cansada", "fadiga", "disposicao", "animo", "desanimo"], produtos: ["peso-cafeina", "energia-pre-treino", "energia-energetico", /\bb 12\b|\bb12\b|complexo b\b/, "saude-multivitaminico"] },
  { label: "foco e concentração", frases: ["foco", "concentracao", "concentrar", "memoria", "estudar"], produtos: [/\bfocus\b/, "peso-cafeina", "saude-omega-3", /treonina/] },
  { label: "cãibras e hidratação", frases: ["caibra", "caimbra", "hidratacao", "hidratar"], produtos: [/salt caps|hidrat/, "saude-magnesio"] },
  { label: "libido e vigor", frases: ["libido", "vigor", "desejo sexual"], produtos: ["hormonal-maca-peruana", "hormonal-tribulus", "hormonal-long-jack"] },
  { label: "retenção de líquido", frases: ["inchaco", "inchado", "inchada", "retencao"], produtos: ["peso-diuretico"] },
  { label: "recuperação muscular", frases: ["recuperacao", "recuperar", "dor muscular", "dor musculo", "dor corpo"], produtos: [/glutamina|bcaa/, "amino-aminoacidos", "amino-creatina", "proteinas-"] },
  { label: "ganho de massa", frases: ["massa", "musculo", "hipertrofia", "crescer", "ficar forte", "musculacao"], produtos: ["amino-creatina", "proteinas-"] },
  { label: "perder peso", frases: ["barriga", "secar", "dieta", "definir", "definicao", "metabolismo"], produtos: ["peso-"] },
];
// Só enchem a frase: "remédio para insônia", "algo bom para dormir melhor".
const NEED_FILLER = new Set(["remedio", "suplemento", "produto", "algo", "bom", "boa", "melhor", "melhorar", "dor", "dore", "mal", "muito", "muita", "falta", "ajuda", "ajudar", "nao", "consigo", "ter", "mais", "minha", "meu", "tomar", "queda", "preso", "ganhar", "perder", "ficar", "aumentar"]);

// Doença, remédio, gravidez ou criança na frase desligam a necessidade: "pressão alta e cansaço" não pode mostrar cafeína.
// Aí o cliente vê o convite para falar com a loja. Começo de palavra, sem acento.
const NEED_STOP = new RegExp(
  "\\b(" +
    "pressao|hipertens|hipotens|tensao|diabet|glicemi|glicose|insulin|colesterol|triglicer|ansie|ansio|depress|depriv|panico|bipolar|esquizo|tdah|autis|epilep|convuls|" +
    "gravid|gestant|gestac|amament|lactant|lactac|bebe|crianca|infantil|filh|adolescent|menor de|idos|" +
    "corac|cardi|infart|arritm|avc|derrame|trombo|varize|circulac|sangu|anemi|hemorrag|cancer|tumor|quimio|radioter|" +
    "rim|rins|rena[li]|figad|hepat|esteatos|pedra|vesicul|tireoid|tiroid|hormonio|ovario|menopaus|menstru|colica|endometri|prostat|impoten|eret|" +
    "gastrit|ulcer|reflux|azia|diarr|vomit|nause|enjo|constipac|hemorroid|crohn|colite|celiac|" +
    "artrit|artros|reumat|gota|fibromialg|osteopor|hernia|bursit|tendinit|lesao|lesoe|fratur|cirurg|operad|operac|inflam|infec|febre|gripe|covid|virus|asma|bronqu|alerg|" +
    "alzheimer|parkinson|demenc|enxaquec|tontur|labirint|doenc|sindrom|cronic|tratament|tratar|curar|medic|antidepress|anticoagul|antibiot|rivotril|ozempic|mounjaro|wegovy|viagra|bariatric|anorex|bulimi|hiv|aids|alcool|ressaca|droga" +
    ")",
);
// "Dor" só vale para junta e músculo: "dor de barriga" e "dor no estômago" não são emagrecer nem digestão.
const PAIN_OK = ["articulações", "recuperação muscular"];

function findNeed(terms: QueryTerm[]) {
  // Uma letra errada só em palavra comprida ("insonea"); em curta, "tensão" virava "tendão".
  const same = (typed: string, word: string) =>
    typed === word || (typed.length >= 4 && word.startsWith(typed)) || (typed.length >= 7 && word.length >= 7 && editDistance(typed, word, 1) <= 1);
  const pain = terms.some((t) => t.raw === "dor" || t.raw === "dore" || t.raw === "dolorido" || t.raw === "dolorida");
  for (const need of NEEDS) {
    if (pain && !PAIN_OK.includes(need.label)) continue;
    for (const frase of need.frases) {
      const words = frase.split(" ").map(singular);
      if (!words.every((w) => terms.some((t) => same(t.raw, w)))) continue;
      return { need, rest: terms.filter((t) => !NEED_FILLER.has(t.raw) && !words.some((w) => same(t.raw, w))).map((t) => t.raw) };
    }
  }
  return null;
}

function searchByNeed<T extends SearchableProduct>(index: SearchIndexEntry<T>[], terms: QueryTerm[]): SearchOutcome<T> | null {
  const found = findNeed(terms);
  if (!found) return null;
  const { need, rest } = found;
  let results = index
    .map((entry) => {
      const name = normalizeSearchText(entry.product.name);
      const rank = need.produtos.findIndex((p) => (typeof p === "string" ? entry.product.category.startsWith(p) : p.test(name)));
      return { product: entry.product, score: rank < 0 ? 0 : 100 - rank, exact: true, order: entry.order };
    })
    .filter((r) => r.score > 0)
    .sort((a, b) => b.score - a.score || a.order - b.order)
    .map(({ product, score, exact }) => ({ product, score, exact }));
  if (rest.length > 0) {
    // "magnésio para insônia": fica com o magnésio, se houver.
    const named = new Set(searchCatalog(index, rest.join(" "), false).results.map((r) => r.product));
    const both = results.filter((r) => named.has(r.product));
    if (both.length > 0) results = both;
  }
  return results.length > 0 ? { results, suggestion: null, approximate: false, need: need.label } : null;
}

const MATCH_THRESHOLD = 58;

export function searchCatalog<T extends SearchableProduct>(
  index: SearchIndexEntry<T>[],
  query: string,
  needs = true,
): SearchOutcome<T> {
  const terms = queryTerms(query);
  if (terms.length === 0) return { results: [], suggestion: null, approximate: false };
  const normalizedQuery = normalizeSearchText(query);

  const scored: (SearchResult<T> & { order: number })[] = [];
  for (const entry of index) {
    let total = 0;
    let matched = 0;
    let allExact = true;
    for (const term of terms) {
      let best = 0;
      let bestExact = false;
      for (const variant of term.variants) {
        for (const indexed of entry.tokens) {
          const score = tokenScore(variant, indexed.token);
          if (score === 0) continue;
          const weighted = score + indexed.weight;
          if (weighted > best) {
            best = weighted;
            bestExact = score === 100;
          }
        }
      }
      if (best >= MATCH_THRESHOLD) {
        matched += 1;
        total += best;
        if (!bestExact) allExact = false;
      }
    }
    // Todos os termos precisam casar, em qualquer ordem.
    if (matched < terms.length) continue;
    if (normalizedQuery.length >= 4 && entry.phrase.includes(normalizedQuery)) total += 40;
    scored.push({ product: entry.product, score: total, exact: allExact && matched === terms.length, order: entry.order });
  }

  scored.sort((a, b) => b.score - a.score || a.order - b.order);
  const results = scored.map(({ product, score, exact }) => ({ product, score, exact }));
  // Doença na frase também não aceita produto por letra parecida ("tensão alta" achava testosterona) nem "Você quis dizer".
  if (needs && !results[0]?.exact && NEED_STOP.test(normalizedQuery)) return { results: [], suggestion: null, approximate: false };
  const byNeed = !needs || results[0]?.exact ? null : searchByNeed(index, terms);
  if (byNeed) return byNeed;
  return {
    results,
    suggestion: suggestQuery(index, terms),
    approximate: results.length > 0 && !results[0]!.exact,
  };
}

// "Você quis dizer…?": troca cada termo que não existe no catálogo pela
// palavra conhecida mais parecida ("whei"→"Whey", "baiopure"→"Byopure",
// "niu milen"→"New Millen"). Termo que já existe não gera sugestão.
function suggestQuery<T extends SearchableProduct>(
  index: SearchIndexEntry<T>[],
  terms: QueryTerm[],
): string | null {
  const vocabulary = new Map<string, string>();
  const knownTokens = new Set<string>();
  for (const entry of index) {
    for (const indexed of entry.tokens) {
      knownTokens.add(indexed.token);
      if (indexed.display && !vocabulary.has(indexed.token)) {
        vocabulary.set(indexed.token, indexed.display);
      }
    }
  }
  let changed = false;
  const parts = terms.map((term) => {
    if (vocabulary.has(term.raw)) return vocabulary.get(term.raw)!;
    if (knownTokens.has(term.raw)) return term.raw;
    // Sinônimo que é palavra de verdade ("dose", "bife", "intolerante")
    // já é entendido: não precisa corrigir o cliente. Grafia pelo som
    // ("uei", "niu") sugere a forma certa.
    const canonical = term.variants[1];
    if (canonical && vocabulary.has(canonical)) {
      if (VALID_SYNONYM_WORDS.has(term.raw)) return term.raw;
      changed = true;
      return vocabulary.get(canonical)!;
    }
    let bestToken: string | null = null;
    let bestScore = 0;
    for (const token of vocabulary.keys()) {
      const score = tokenScore(term.raw, token);
      if (score > bestScore) {
        bestScore = score;
        bestToken = token;
      }
    }
    if (bestToken && bestScore >= 62) {
      changed = true;
      return vocabulary.get(bestToken)!;
    }
    return term.raw;
  });
  if (!changed) return null;
  const suggestion = parts.join(" ");
  return suggestion.toLowerCase() === terms.map((t) => t.raw).join(" ") ? null : suggestion;
}
