// Temas de datas da loja (24/12/2026, pedido do Fernando): Carnaval e São João. Quem liga é o painel (Configurar > Temas da loja), em config.temas.
// Aqui só se decide se há tema hoje; o desenho fica em /temas/<id>.js, que a loja baixa depois de aberta e só com o tema ligado.
// Sem a chave, desligado ou fora das datas: nada é baixado e a loja fica igual.
export type Tema = { id: string; frase: string; efeitos: Record<string, boolean> };
type Item = { id?: unknown; modo?: unknown; de?: unknown; ate?: unknown; frase?: unknown; efeitos?: Record<string, boolean> };

const TEMAS = ["carnaval", "saojoao"]; // tema novo: a arte em /temas/<id>.js, o id aqui, em validar.ts e no painel

/** Dia de hoje em Pernambuco (sem horário de verão), AAAA-MM-DD, qualquer que seja o fuso do aparelho. */
const hojeNaLoja = (agora: number) => new Date(agora - 3 * 3600_000).toISOString().slice(0, 10);

/** `ver` = ?tema=carnaval no endereço: mostra o tema só para quem abriu esse link, mesmo desligado (botão "Ver na loja" do painel). */
export function temaDeHoje(config: { itens?: Item[] } | null | undefined, ver: string | null = typeof location === "undefined" ? null : new URLSearchParams(location.search).get("tema"), agora = Date.now()): Tema | null {
  const itens = (Array.isArray(config?.itens) ? config.itens : []).filter((x) => TEMAS.includes(String(x?.id)));
  const hoje = hojeNaLoja(agora);
  const x =
    (ver && TEMAS.includes(ver) ? (itens.find((i) => i.id === ver) ?? { id: ver }) : null) ??
    itens.find((i) => i.modo === "agora") ??
    itens.find((i) => i.modo === "datas" && typeof i.de === "string" && typeof i.ate === "string" && i.de <= hoje && hoje <= i.ate);
  return x ? { id: String(x.id), frase: String(x.frase ?? "").trim(), efeitos: x.efeitos ?? {} } : null;
}

/** Liga o enfeite depois que a loja abriu e o aparelho ficou livre. Devolve a função que tira. Se falhar, a loja segue sem enfeite. */
export function ligarTema(tema: Tema): () => void {
  let tirar: (() => void) | null = null, fim = false;
  const t = window.setTimeout(async () => {
    try {
      const m = await import(new URL(`temas/${tema.id}.js`, document.baseURI).href);
      if (!fim) tirar = m.ligar(tema);
    } catch {
      /* sem o enfeite, a loja é a de sempre */
    }
  }, 900);
  return () => {
    fim = true;
    window.clearTimeout(t);
    tirar?.();
  };
}
