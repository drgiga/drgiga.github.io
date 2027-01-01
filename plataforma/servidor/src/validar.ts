// Validações das configurações que o painel grava (mesmas regras da prévia, agora no servidor).
import type { Raw } from "./tipos";
import { ErroUsuario } from "./util";

const int = (v: unknown) => Number.isInteger(v);

/** Desconto próprio por SKU: só dos produtos que estão no cupom e só quando é diferente do geral. */
export function limparPcts(pcts: Raw, skus: string[], geral: number, onde: string) {
  const r: Record<string, number> = {};
  for (const [sku, v] of Object.entries(pcts ?? {})) {
    if (!skus.includes(sku)) continue;
    if (!(typeof v === "number" && v > 0 && v <= 90)) throw new ErroUsuario(`${onde}: o desconto de cada produto precisa ser maior que 0 e até 90.`, 400, "pcts");
    if (v !== geral) r[sku] = v;
  }
  return r;
}
export function validarCupons(lista: Raw[]) {
  if (!Array.isArray(lista)) throw new ErroUsuario("Lista de cupons inválida.");
  const vistos = new Set<string>();
  return lista.map((c, i) => {
    const codigo = String(c.codigo ?? "").trim().toUpperCase();
    const onde = `Cupom ${codigo || i + 1}`;
    if (!/^[A-Z0-9]{3,20}$/.test(codigo)) throw new ErroUsuario(`${onde}: código de 3 a 20 letras ou números, sem espaço nem acento.`, 400, "codigo");
    if (vistos.has(codigo)) throw new ErroUsuario(`Cupom repetido: ${codigo}.`, 400, "codigo");
    vistos.add(codigo);
    if (!["percent", "fixed", "frete"].includes(c.tipo)) throw new ErroUsuario(`${onde}: tipo inválido.`);
    if (c.tipo === "percent" && !(typeof c.valor === "number" && c.valor > 0 && c.valor <= 90)) throw new ErroUsuario(`${onde}: porcentagem entre 0,01 e 90.`, 400, "valor");
    if (c.tipo === "fixed" && !(int(c.valor) && c.valor > 0)) throw new ErroUsuario(`${onde}: valor em centavos maior que zero.`, 400, "valor");
    if (c.min != null && !(int(c.min) && c.min > 0)) throw new ErroUsuario(`${onde}: pedido mínimo inválido.`, 400, "min");
    if (c.tipo === "fixed" && c.min != null && c.valor >= c.min) throw new ErroUsuario(`${onde}: o desconto precisa ser menor que o pedido mínimo.`, 400, "valor");
    if (c.validade != null && !/^\d{4}-\d{2}-\d{2}$/.test(c.validade)) throw new ErroUsuario(`${onde}: data de validade inválida.`, 400, "validade");
    if (c.limite != null && !(int(c.limite) && c.limite >= 1)) throw new ErroUsuario(`${onde}: limite de usos precisa ser 1 ou mais.`, 400, "limite");
    if (c.somaComPix != null && typeof c.somaComPix !== "boolean") throw new ErroUsuario(`${onde}: "soma com o Pix" precisa ser sim ou não.`, 400, "somaComPix");
    // cupom só em alguns produtos (lista de SKUs) e página do parceiro (22/12)
    if (c.skus != null && !(Array.isArray(c.skus) && c.skus.length && c.skus.length <= 500 && c.skus.every((s: unknown) => typeof s === "string" && !!s))) throw new ErroUsuario(`${onde}: escolha pelo menos um produto para o cupom.`, 400, "skus");
    if (c.pagina != null && !(typeof c.pagina === "object" && String(c.pagina.nome ?? "").trim() && String(c.pagina.marca ?? "").trim())) throw new ErroUsuario(`${onde}: a página do parceiro precisa de nome e marca.`, 400, "pagina");
    if (c.pagina?.foto != null && !/^parceiros\/[0-9a-f]{12}\.(webp|jpg|png)$/.test(c.pagina.foto)) throw new ErroUsuario(`${onde}: envie a foto do parceiro de novo.`, 400, "foto");
    if (c.pagina != null && (c.tipo !== "percent" || c.skus == null)) throw new ErroUsuario(`${onde}: a página do parceiro precisa de desconto em % e da lista de produtos.`, 400, "pagina");
    if (c.pagina != null && (c.somaComPix === false || c.min != null)) throw new ErroUsuario(`${onde}: na página do parceiro o preço já aparece com o cupom e o Pix, então ele precisa somar com o Pix e não ter valor mínimo.`, 400, "pagina");
    if (c.pcts != null) {
      if (c.tipo !== "percent" || c.skus == null || typeof c.pcts !== "object" || Array.isArray(c.pcts)) throw new ErroUsuario(`${onde}: desconto por produto só funciona em cupom de % com lista de produtos.`, 400, "pcts");
      c.pcts = limparPcts(c.pcts, c.skus, c.valor, onde);
      if (!Object.keys(c.pcts).length) delete c.pcts;
    }
    // mantém campos extras que já existem (ex.: "nota", "parceiro"); somaComPix só fica gravado quando é false (sem o campo = soma)
    const { somaComPix, ...resto } = c;
    return { ...resto, codigo, primeira: !!c.primeira, ativo: c.ativo !== false, ...(somaComPix === false ? { somaComPix: false } : {}) };
  });
}

export function validarFrete(f: Raw) {
  const faixas = f?.faixasKm;
  if (!Array.isArray(faixas) || !faixas.length) throw new ErroUsuario("Cadastre pelo menos uma faixa de frete.");
  let ant = 0;
  for (const [i, b] of faixas.entries()) {
    const nome = `Faixa ${i + 1}`;
    if (!(typeof b.ateKm === "number" && b.ateKm > ant && b.ateKm <= 200)) throw new ErroUsuario(`${nome}: a distância precisa ser maior que a da faixa anterior (${ant} km) e no máximo 200 km.`, 400, "ateKm");
    if (b.taxaCentavos != null && !(int(b.taxaCentavos) && b.taxaCentavos >= 0)) throw new ErroUsuario(`${nome}: taxa inválida.`, 400, "taxaCentavos");
    if (b.freteGratisAPartirDeCentavos != null && !(int(b.freteGratisAPartirDeCentavos) && b.freteGratisAPartirDeCentavos > 0)) throw new ErroUsuario(`${nome}: valor do frete grátis inválido.`, 400, "freteGratisAPartirDeCentavos");
    ant = b.ateKm;
  }
  if (!(typeof f.origemLat === "number" && typeof f.origemLng === "number")) throw new ErroUsuario("Falta o ponto da loja (latitude e longitude) para medir a distância.");
  return f;
}

export function validarPagamento(p: Raw) {
  const m = p?.metodosAceitos, c = p?.condicoes;
  if (!m || !c) throw new ErroUsuario("Formas de pagamento inválidas.");
  if (!m.pix && !m.cartao && !m.dinheiro) throw new ErroUsuario("Deixe pelo menos uma forma de pagamento ligada.");
  for (const k of ["dinheiroEntrega", "dinheiroRetirada", "dinheiroDireto"]) if (p[k] !== undefined && typeof p[k] !== "boolean") throw new ErroUsuario("Formas de pagamento inválidas.");
  if (!m.pix && !m.cartao && (p.dinheiroEntrega === false || p.dinheiroRetirada === false)) throw new ErroUsuario("Só com dinheiro ligado, ele precisa valer na entrega e na retirada.");
  if (!(typeof c.descontoPixPercentual === "number" && c.descontoPixPercentual >= 0 && c.descontoPixPercentual <= 30)) throw new ErroUsuario("Desconto no Pix entre 0% e 30%.");
  if (!(int(c.parcelasSemJurosMaximas) && c.parcelasSemJurosMaximas >= 1 && c.parcelasSemJurosMaximas <= 12)) throw new ErroUsuario("Parcelas sem juros entre 1 e 12.");
  return p;
}
export function validarLetreiro(l: Raw) {
  if (!Array.isArray(l?.mensagens) || l.mensagens.some((m: unknown) => typeof m !== "string" || !m.trim() || m.length > 160)) throw new ErroUsuario("Mensagens do letreiro: até 160 letras cada, sem mensagem vazia.");
  if (!(typeof l.velocidadePxPorSegundo === "number" && l.velocidadePxPorSegundo >= 10 && l.velocidadePxPorSegundo <= 200)) throw new ErroUsuario("Velocidade do letreiro inválida.");
  return l;
}
export function validarLoja(l: Raw) {
  if (!String(l?.nome ?? "").trim()) throw new ErroUsuario("Falta o nome da loja.");
  if (!/^\d{12,13}$/.test(String(l.whatsappNumero ?? ""))) throw new ErroUsuario("WhatsApp da loja inválido (DDD + número).");
  return l;
}
export function validarAparencia(a: Raw) {
  for (const k of Object.keys(a ?? {})) if (k.startsWith("cor") && !/^#[0-9a-fA-F]{6}$/.test(String(a[k]))) throw new ErroUsuario("Cor inválida: " + k);
  return a;
}

const texto = (v: unknown, max: number, onde: string, vazioOk = true) => {
  if (v == null) return;
  if (typeof v !== "string" || v.length > max || (!vazioOk && !v.trim())) throw new ErroUsuario(`${onde}: texto inválido (até ${max} letras).`);
};
export function validarBanners(b: Raw) {
  if (!Array.isArray(b?.banners)) throw new ErroUsuario("Banners inválidos.");
  if (!(typeof b.rotacaoSegundos === "number" && b.rotacaoSegundos >= 2 && b.rotacaoSegundos <= 30)) throw new ErroUsuario("Tempo de troca dos banners entre 2 e 30 segundos.");
  if (new Set(b.banners.map((x: Raw) => x.id)).size !== b.banners.length) throw new ErroUsuario("Dois banners com o mesmo código. Atualize a página e tente de novo.");
  for (const x of b.banners) {
    const onde = `Banner "${x.title ?? x.id}"`;
    texto(x.title, 80, onde, false); texto(x.subtitle, 160, onde); texto(x.buttonText, 40, onde);
    if (!["produto", "categoria", "ofertas", "objetivo", "objetivos"].includes(x.destinationType)) throw new ErroUsuario(`${onde}: destino inválido.`);
    if (x.destinationType === "produto" && !/^\d+$/.test(String(x.destinationValue))) throw new ErroUsuario(`${onde}: escolha o produto.`);
    if (!x.arteDesktop || !x.arteMobile) throw new ErroUsuario(`${onde}: falta a arte do banner.`);
    for (const a of [x.arteDesktop, x.arteMobile]) if (!/^(c|banners)\/[\w-]+\.(webp|jpg|png)$/.test(String(a))) throw new ErroUsuario(`${onde}: imagem inválida.`);
    texto(x.destinationFlavor, 80, onde);
  }
  return b;
}
/** Banners no meio do "Continue explorando": lista simples, até 4. */
export function validarBannersMeio(l: Raw) {
  if (!Array.isArray(l) || l.length > 4) throw new ErroUsuario("Banners do meio da página: no máximo 4.");
  return validarBanners({ rotacaoSegundos: 5, banners: l }).banners;
}
/** Marcas (24/12): carrossel da página inicial, na ordem da lista, e o botão "Marcas" do menu lateral. */
export function validarMarcas(m: Raw) {
  if (!Array.isArray(m?.itens) || m.itens.length > 30) throw new ErroUsuario("Marcas: no máximo 30 no carrossel.");
  texto(m.titulo, 40, "Marcas");
  const vel = m.velocidadePxPorSegundo ?? 45;
  if (typeof vel !== "number" || !(vel >= 10 && vel <= 120)) throw new ErroUsuario("Marcas: velocidade inválida.");
  if (m.esconder != null && (!Array.isArray(m.esconder) || m.esconder.length > 60 || m.esconder.some((x: unknown) => typeof x !== "string" || !x.trim() || x.length > 80))) throw new ErroUsuario("Marcas que não aparecem: lista inválida.");
  const vistas = new Set<string>();
  const itens = m.itens.map((x: Raw) => {
    texto(x?.marca, 80, "Marcas", false);
    const marca = String(x?.marca ?? "").trim(), onde = `Marca "${marca}"`;
    if (!marca) throw new ErroUsuario("Marcas: falta o nome de uma marca.");
    if (vistas.has(marca.toLowerCase())) throw new ErroUsuario(`${onde}: está repetida.`);
    vistas.add(marca.toLowerCase());
    if (x.logo && !/^(c|banners)\/[\w-]+\.(webp|jpg|png)$/.test(String(x.logo))) throw new ErroUsuario(`${onde}: logo inválido.`);
    if (!/^#[0-9a-fA-F]{6}$/.test(String(x.fundo))) throw new ErroUsuario(`${onde}: cor de fundo inválida.`);
    return { marca, visivel: x.visivel !== false, logo: x.logo ? String(x.logo) : "", fundo: x.fundo };
  });
  return { carrossel: m.carrossel !== false, menu: m.menu !== false, velocidadePxPorSegundo: vel, titulo: String(m.titulo ?? "").trim(), esconder: (m.esconder ?? []).map((x: string) => x.trim()), itens };
}
/** Enfeites de cada tema, os mesmos de TEMAS no painel e de /temas/<id>.js. */
const TEMAS: Record<string, string[]> = { carnaval: ["sombrinha", "mascara", "fitas", "confete"], saojoao: ["foguete", "chapeu", "bandeirinhas", "faiscas"] };
/** Temas de datas (24/12): um item por tema. modo "datas" liga e desliga sozinho, do dia `de` ao dia `ate` (inclusive). */
export function validarTemas(t: Raw) {
  if (!Array.isArray(t?.itens) || t.itens.length > 10) throw new ErroUsuario("Temas: lista inválida.");
  const dia = (v: unknown) => typeof v === "string" && /^\d{4}-\d{2}-\d{2}$/.test(v) && new Date(v + "T00:00:00Z").toJSON()?.slice(0, 10) === v;
  const vistos = new Set<string>();
  const itens = t.itens.map((x: Raw) => {
    if (!Object.hasOwn(TEMAS, String(x?.id)) || vistos.has(x.id)) throw new ErroUsuario("Tema desconhecido ou repetido.");
    vistos.add(x.id);
    if (!["desligado", "agora", "datas"].includes(x.modo)) throw new ErroUsuario("Tema: escolha Desligado, Ligar agora ou Por data.");
    if (x.modo === "datas" && !(dia(x.de) && dia(x.ate))) throw new ErroUsuario("Tema por data: preencha o começo e o fim.");
    if (x.modo === "datas" && x.de > x.ate) throw new ErroUsuario("Tema por data: o fim precisa ser depois do começo.");
    texto(x.frase, 80, "Frase do tema");
    return { id: x.id, modo: x.modo, de: dia(x.de) ? x.de : "", ate: dia(x.ate) ? x.ate : "", frase: String(x.frase ?? "").trim(),
      efeitos: Object.fromEntries(TEMAS[x.id].map((k) => [k, x.efeitos?.[k] !== false])) };
  });
  if (itens.filter((x: Raw) => x.modo === "agora").length > 1) throw new ErroUsuario("Só um tema pode ficar ligado de cada vez.");
  return { itens };
}
/** Compre junto (27/12): lista na página do produto. Kits por SKU, de 2 a 4 produtos; só dizem o que anda junto, preço e estoque saem do catálogo. */
export function validarCompreJunto(j: Raw) {
  if (!j || typeof j !== "object") throw new ErroUsuario("Compre junto: ajuste inválido.");
  for (const k of ["treino", "definicao", "saude"]) texto(j.titulos?.[k], 40, "Título do Compre junto");
  const kits = j.kits ?? [];
  if (!Array.isArray(kits) || kits.length > 60) throw new ErroUsuario("Compre junto: no máximo 60 kits.");
  return {
    ativo: j.ativo !== false,
    vendas: j.vendas === true, // sem a chave = desligado: o dono vê os pares no painel antes de ligar
    titulos: Object.fromEntries(["treino", "definicao", "saude"].map((k) => [k, String(j.titulos?.[k] ?? "").trim()])),
    kits: kits.map((k: Raw) => {
      const skus = Array.isArray(k?.skus) ? k.skus : [];
      if (skus.length < 2 || skus.length > 4 || skus.some((s: unknown) => typeof s !== "string" || !s.trim() || s.length > 60) || new Set(skus).size !== skus.length) throw new ErroUsuario("Compre junto: cada kit tem de 2 a 4 produtos diferentes.");
      return { skus, ativo: k.ativo !== false };
    }),
  };
}
/** Busca (28/12): "insônia" e parecidas mostram produtos relacionados. Sem a chave = ligada. */
export const validarBusca = (b: Raw) => ({ necessidades: b?.necessidades !== false });
// Botão flutuante do WhatsApp na loja (28/12): sem a chave = escondido
export const validarBotaoWhatsapp = (b: Raw) => ({ visivel: b?.visivel === true });
/** Janela de desconto (28/12): sem a chave = desligada. Só liga com a política de privacidade escrita (config.rodape) e um cupom que vale na loja. */
export function validarJanelaDesconto(j: Raw, cupons: Raw[], politica: boolean) {
  if (!j || typeof j !== "object" || Array.isArray(j)) throw new ErroUsuario("Janela de desconto: dados inválidos.");
  const ativo = j.ativo === true, cupom = String(j.cupom ?? "").trim().toUpperCase(), frase = String(j.frase ?? "").trim(), letreiro = String(j.letreiro ?? "").trim();
  const c = (Array.isArray(cupons) ? cupons : []).find((x) => String(x.codigo).toUpperCase() === cupom);
  if (!int(j.segundos) || j.segundos < 5 || j.segundos > 600) throw new ErroUsuario("Janela de desconto: o tempo navegando vai de 5 a 600 segundos.", 400, "segundos");
  if (!int(j.voltaDias) || j.voltaDias < 1 || j.voltaDias > 365) throw new ErroUsuario("Janela de desconto: para ver de novo, de 1 a 365 dias.", 400, "voltaDias");
  texto(frase, 60, "Janela de desconto"); texto(letreiro, 80, "Janela de desconto");
  if (j.foto && !/^(c|banners)\/[\w-]+\.(webp|jpg|png)$/.test(String(j.foto))) throw new ErroUsuario("Janela de desconto: escolha a foto de novo.", 400, "foto");
  if (ativo && !politica) throw new ErroUsuario("Para mostrar a janela de desconto, escreva a política de privacidade em Aparência > Rodapé.", 400, "politica");
  if (ativo && !frase) throw new ErroUsuario("Janela de desconto: escreva a frase.", 400, "frase");
  if (ativo && (!c || c.ativo === false || !["percent", "fixed"].includes(c.tipo) || c.selo || Array.isArray(c.skus))) throw new ErroUsuario("Janela de desconto: escolha um cupom ligado, que valha para a loja toda.", 400, "cupom");
  return { ativo, segundos: j.segundos, voltaDias: j.voltaDias, cupom, frase, letreiro, email: j.email !== false, ...(j.foto ? { foto: String(j.foto) } : {}) };
}
const cnpjValido = (v: string) => {
  const d = v.replace(/\D/g, "");
  if (d.length !== 14 || /^(\d)\1+$/.test(d)) return false;
  const digito = (n: number) => { let soma = 0, peso = n - 7; for (let i = 0; i < n; i++) { soma += +d[i] * peso--; if (peso < 2) peso = 9; } const r = soma % 11; return r < 2 ? 0 : 11 - r; };
  return digito(12) === +d[12] && digito(13) === +d[13];
};
/** Rodapé da loja (28/12): sem a chave = ligado, só com endereço, horário, WhatsApp e formas de pagamento. Campo vazio não aparece. */
export function validarRodape(r: Raw) {
  const t = (k: string, max: number, onde: string) => { texto(r?.[k], max, onde); return String(r?.[k] ?? "").trim(); };
  let cnpj = t("cnpj", 18, "CNPJ"); const instagram = t("instagram", 30, "Instagram");
  if (cnpj && !cnpjValido(cnpj)) throw new ErroUsuario("CNPJ inválido. Confira os 14 números.");
  cnpj = cnpj.replace(/\D/g, "").replace(/^(\d{2})(\d{3})(\d{3})(\d{4})(\d{2})$/, "$1.$2.$3/$4-$5");
  if (instagram && !/^[A-Za-z0-9._]+$/.test(instagram)) throw new ErroUsuario("Instagram inválido: use só o nome do perfil, como @sualoja.");
  return { visivel: r?.visivel !== false, sobre: t("sobre", 240, "Frase sobre a loja"), cnpj, razaoSocial: t("razaoSocial", 120, "Razão social"), instagram, trocas: t("trocas", 4000, "Trocas e devoluções"), privacidade: t("privacidade", 8000, "Política de privacidade"),
    mostrarEndereco: r?.mostrarEndereco !== false, mostrarHorario: r?.mostrarHorario !== false, mostrarPagamento: r?.mostrarPagamento !== false };
}
export function validarBeneficios(f: Raw) { texto(f?.textoEntrega, 200, "Faixa de benefícios"); texto(f?.textoPagamento, 200, "Faixa de benefícios"); texto(f?.textoRetirada, 200, "Faixa de benefícios"); return { ...f, visivel: f?.visivel !== false }; }
export function validarParcerias(l: Raw) {
  if (!Array.isArray(l)) throw new ErroUsuario("Parcerias inválidas.");
  for (const x of l) { const o = `Parceria "${x.titulo ?? x.id}"`; texto(x.titulo, 80, o, false); texto(x.eyebrow, 60, o); texto(x.botao, 40, o, false); texto(x.mensagemWhatsapp, 500, o); }
  return l;
}
export function validarObjetivos(l: Raw) {
  if (!Array.isArray(l)) throw new ErroUsuario("Objetivos inválidos.");
  for (const x of l) { const o = `Objetivo "${x.rotulo ?? x.chave}"`; texto(x.rotulo, 40, o, false); texto(x.descricao, 200, o); if (!x.chave) throw new ErroUsuario(`${o}: falta a chave.`); }
  return l;
}

/** Campos do produto que o painel pode mudar. Preço e estoque NÃO entram aqui (vêm do Olist). */
export function validarProdutoPatch(p: Raw, categoriasValidas: Set<string>, precoAtual: number) {
  const out: Raw = {};
  if ("ativo" in p) out.ativo = p.ativo ? 1 : 0;
  if ("categoria" in p) { if (!categoriasValidas.has(p.categoria)) throw new ErroUsuario("Categoria não existe.", 400, "categoria"); out.categoria = p.categoria; }
  if ("preco_promo" in p) {
    if (p.preco_promo != null && !(int(p.preco_promo) && p.preco_promo > 0 && p.preco_promo < precoAtual)) throw new ErroUsuario("O preço promocional precisa ser maior que zero e menor que o preço normal.", 400, "preco_promo");
    out.preco_promo = p.preco_promo ?? null;
  }
  if ("regras" in p) {
    const r = p.regras ?? {};
    const pos = (k: string, max: number) => { if (r[k] != null && !(typeof r[k] === "number" && r[k] > 0 && r[k] <= max)) throw new ErroUsuario(`Valor inválido em ${k}.`, 400, k); };
    pos("min", 999); pos("max", 999); pos("pesoKg", 30); pos("larguraCm", 100); pos("alturaCm", 100); pos("comprimentoCm", 100);
    if (r.min != null && r.max != null && r.min > r.max) throw new ErroUsuario("O mínimo não pode ser maior que o máximo.", 400, "min");
    if (r.video && !/^https:\/\/\S+\.\S+$/.test(r.video)) throw new ErroUsuario("O link do vídeo precisa começar com https://", 400, "video");
    out.regras = JSON.stringify(r);
  }
  if (!Object.keys(out).length) throw new ErroUsuario("Nada para salvar.");
  return out;
}
