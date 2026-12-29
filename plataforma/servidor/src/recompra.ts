// Aviso de recompra (25/12): quantas porções tem cada embalagem, lido da descrição que a loja já publica.
// O painel usa isto para calcular quando o produto do cliente deve acabar. Só leitura; sem a descrição, o painel estima pelo nome.
import type { Env, Raw } from "./tipos";
import { siteArquivos } from "./util";

const NUM: Record<string, number> = { uma: 1, um: 1, duas: 2, dois: 2, tres: 3, quatro: 4, cinco: 5, seis: 6 };
const n = (s: string | undefined) => (s ? NUM[s] ?? (Number(s) || 0) : 0);
const QTD = "(\\d{1,2}|uma|um|duas|dois|tres|quatro|cinco|seis)";
const UNID = "(?:capsulas?|caps|tabletes?|comprimidos?|pastilhas?|softgels?|gomas?)";

/** { por: porções da embalagem, dia: porções por dia, cd: cápsulas por dia }. Só entra o que a descrição diz com clareza. */
export function porcoesDe(html: string): { por?: number; dia?: number; cd?: number } {
  const t = html.replace(/<[^>]+>/g, " ").replace(/&nbsp;|\u00a0/g, " ").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/\s+/g, " ");
  const out: { por?: number; dia?: number; cd?: number } = {};
  const p = t.match(/(?:porcoes|doses) por (?:embalagem|pote|frasco)\s*:?\s*(?:cerca de |aproximadamente )?(\d{1,3})\b/) ?? t.match(/\b(\d{1,3}) (?:porcoes|doses)\b(?! de \d+ ?g por dia)/);
  const por = Number(p?.[1]);
  if (por >= 5 && por <= 400) out.por = por;
  const cd = n(t.match(new RegExp(`\\b${QTD} ${UNID}(?: \\([^)]*\\))? (?:ao|por) dia\\b`))?.[1]);
  if (cd) out.cd = cd;
  // "duas ou três vezes ao dia" = 2 (o menor); "uma ou duas vezes" = 1
  const v = n(t.match(new RegExp(`\\b${QTD}(?: (?:ou|a) ${QTD})? vezes ao dia\\b`))?.[1]);
  if (v > 1) out.dia = v;
  return out;
}

const CHAVE = "recompra:porcoes:1";
/** id do produto -> porções. Guarda por um dia; se a loja não responder, devolve vazio (o painel estima pelo nome). */
export async function porcoesDaLoja(env: Env) {
  const g = await env.KV.get(CHAVE);
  if (g) return { itens: JSON.parse(g) };
  try {
    const r = await fetch(`${siteArquivos(env)}/descricoes.json`, { headers: { "User-Agent": "drgiga-plataforma" }, signal: AbortSignal.timeout(5000) });
    if (!r.ok) return { itens: {} };
    const itens: Raw = {};
    for (const [id, h] of Object.entries((await r.json()) as Raw)) { const x = porcoesDe(String(h ?? "")); if (Object.keys(x).length) itens[id] = x; }
    await env.KV.put(CHAVE, JSON.stringify(itens), { expirationTtl: 86400 });
    return { itens };
  } catch { return { itens: {} }; }
}
