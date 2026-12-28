// Janela de desconto (28/12): configuração (dados.json) e conversa com o servidor. A tela é o JanelaDesconto.tsx.
type Raw = any;
/** Cupom que a janela deixou guardado. O carrinho lê quando não há outro cupom; sai depois do pedido ou se o cliente tirar. */
export const CUPOM_JANELA_KEY = "drgiga-janela-cupom";
const PREVIA = /[?&]janela=ver\b/;
let ehPrevia: boolean | null = null; // o endereço muda ao navegar: vale o da chegada
/** Link do painel "Ver a janela": abre na hora, mesmo desligada (aí nada é enviado). */
export const previaJanela = () => (ehPrevia ??= typeof location !== "undefined" && PREVIA.test(location.search ?? ""));

export function janelaDaConfig(c: Raw, hoje: string) {
  const j = c.janelaDesconto, politica = !!String(c.rodape?.privacidade ?? "").trim(), ligada = j?.ativo === true && politica; // o texto mora no rodapé; sem ele, não pede o WhatsApp de ninguém
  if (!ligada && !previaJanela()) return null;
  const vale = (x: Raw) => x && x.ativo !== false && (x.tipo === "percent" || x.tipo === "fixed") && !Array.isArray(x.skus) && !(x.validade && hoje > x.validade);
  const cupons = (c.cupons ?? []) as Raw[], codigo = String(j?.cupom ?? "").toUpperCase();
  const cp = codigo ? cupons.find((x) => String(x.codigo).toUpperCase() === codigo) : cupons.find((x) => x.primeira && vale(x));
  if (!vale(cp)) return null; // cupom desligado, vencido ou excluído: a janela não promete o que não vale
  const reais = (n: number) => (n / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
  const pct = cp.tipo === "percent" ? Number(cp.valor) : null, pix = Number(c.pagamento?.condicoes?.descontoPixPercentual ?? 0), q = c.descontoQuantidade;
  const email = j?.email !== false, br = (n: number) => String(n).replace(".", ",");
  return {
    active: ligada,
    seconds: Number(j?.segundos) || 30,
    againDays: Number(j?.voltaDias) || 30,
    code: String(cp.codigo).toUpperCase(),
    percent: pct,
    cents: pct === null ? Number(cp.valor) : 0,
    label: `${pct !== null ? br(pct) + "%" : reais(cp.valor).replace(/,00$/, "")} OFF`,
    phrase: String(j?.frase || "na sua primeira compra pelo site"),
    marquee: String(j?.letreiro || "Primeira compra? Ganhe {desconto}"),
    photo: "/" + String(j?.foto || "banners/janela-desconto.webp"),
    askEmail: email,
    consent: `Quero receber ofertas da ${c.loja?.nome || "loja"} por WhatsApp${email ? " e e-mail" : ""}. Posso sair quando quiser.`, // igual a textoAceite (servidor/src/janela.ts)
    policy: politica,
    facts: [
      ...(pix > 0 && cp.somaComPix !== false ? [`Soma com os ${br(pix)}% do Pix.`] : []),
      ...(cp.min ? [`Para compras a partir de ${reais(cp.min)}.`] : []),
      ...(cp.primeira ? ["Vale uma vez, na primeira compra pelo site."] : []),
      ...(cp.validade ? [`Vale até ${String(cp.validade).slice(8, 10)}/${String(cp.validade).slice(5, 7)}.`] : []),
    ],
    notWithQty: q?.ativo === true && Array.isArray(q.skus) && q.skus.length > 0,
  };
}

export async function chamarJanela(rota: "viu" | "contato", corpo: Raw = {}) {
  const base = document.querySelector('meta[name="painel-servidor"]')?.getAttribute("content")?.trim();
  if (!base) return;
  // text/plain: pedido simples, sem pré-consulta. keepalive: o aviso não se perde se a página for fechada
  const r = await fetch(base.replace(/\/+$/, "") + "/api/janela/" + rota, { method: "POST", mode: "cors", credentials: "omit", keepalive: true, headers: { "Content-Type": "text/plain" }, body: JSON.stringify(corpo), ...(typeof AbortSignal.timeout === "function" ? { signal: AbortSignal.timeout(8000) } : {}) });
  if (r.ok) return;
  const j = await r.json().catch(() => ({}));
  throw Object.assign(new Error(j.erro || "Não deu certo agora."), { campo: j.campo as string | undefined });
}
