// Mescla de três vias do dados.json, para o painel publicar sem atropelar quem mais escreve no arquivo
// (o projeto de estoque do Olist e a página /ajustes). base = o que o painel viu da última vez;
// atual = o que está no GitHub agora; nosso = o que o banco quer publicar.
// Regra: o que só o outro mudou, vale o outro; o que só o painel mudou, vale o painel;
// os dois mudaram a mesma coisa de jeitos diferentes = CONFLITO (não publica, mostra no painel).
// Estoque (st do produto e dos sabores) vem sempre de "atual" enquanto o dono do estoque for o outro projeto.
import type { Raw } from "./tipos";

// a ordem das chaves não conta: o mesmo cupom gravado por outro caminho não pode virar "mudança"
const ordenado = (_: string, v: unknown) => (v && typeof v === "object" && !Array.isArray(v) ? Object.fromEntries(Object.entries(v).sort(([a], [b]) => (a < b ? -1 : 1))) : v);
const igual = (a: unknown, b: unknown) => { const x = JSON.stringify(a), y = JSON.stringify(b); return x === y || JSON.stringify(a, ordenado) === JSON.stringify(b, ordenado); };
const semEstoque = (p: Raw) => p && { ...p, st: undefined, v: Array.isArray(p.v) ? p.v.map((v: Raw) => ({ ...v, st: undefined })) : p.v };

function escolher(caminho: string, base: unknown, atual: unknown, nosso: unknown, conflitos: string[]) {
  if (igual(atual, nosso)) return atual;
  if (igual(base, atual)) return nosso;       // só o painel mudou
  if (igual(base, nosso)) return atual;       // só o outro mudou
  conflitos.push(caminho);
  return atual;
}

const obj = (x: unknown): x is Raw => !!x && typeof x === "object" && !Array.isArray(x);
const unir = (...l: string[][]) => [...new Set(l.flat())];

/** Produto campo a campo (22/12): o site mudou o preço por fora e o banco ganhou o SKU dos sabores; antes isso travava o
 *  produto inteiro como conflito. Agora só é conflito o MESMO campo mudado dos dois lados de jeitos diferentes. */
function mesclarProduto(cam: string, base: unknown, atual: unknown, nosso: unknown, conflitos: string[]): unknown {
  if (igual(atual, nosso) || igual(base, atual) || igual(base, nosso) || !obj(atual) || !obj(nosso)) return escolher(cam, base, atual, nosso, conflitos);
  const B: Raw = obj(base) ? base : {}, out: Raw = {};
  for (const k of unir(Object.keys(atual), Object.keys(nosso))) {
    const v = k === "v" && Array.isArray(atual.v) && Array.isArray(nosso.v)
      ? mesclarSabores(`${cam} sabores`, B.v, atual.v, nosso.v, conflitos)
      : escolher(`${cam} (${k})`, B[k], atual[k], nosso[k], conflitos);
    if (v !== undefined || k in atual) out[k] = v; // chave sem valor fica no lugar (o estoque entra depois na mesma posição)
  }
  return out;
}
/** Sabores pelo nome (l), cada um campo a campo; a ordem é a do site, com os novos do painel no fim. */
function mesclarSabores(cam: string, base: unknown, atual: Raw[], nosso: Raw[], conflitos: string[]) {
  if (igual(atual, nosso) || igual(base, atual) || igual(base, nosso)) return escolher(cam, base, atual, nosso, conflitos);
  const m = (l: unknown) => new Map((Array.isArray(l) ? l : []).map((v: Raw) => [String(v?.l), v] as [string, Raw]));
  const B = m(base), A = m(atual), N = m(nosso), out: Raw[] = [];
  for (const k of unir([...A.keys()], [...N.keys()])) {
    const b = B.get(k), a = A.get(k), n = N.get(k);
    if (!a && b && igual(b, n)) continue; // tirado no site, o painel não mexeu
    if (!n && b && igual(b, a)) continue; // tirado no painel, o site não mexeu
    if ((!a || !n) && b) { conflitos.push(`${cam} (${k})`); if (a) out.push(a); continue; }
    const v = a && n ? mesclarProduto(`${cam} (${k})`, b, a, n, conflitos) : (a ?? n);
    if (v) out.push(v as Raw);
  }
  return out;
}

/** Cupons: compara um por um (pelo código, ou pelo selo do que vai cifrado). Excluir um cupom por fora e criar outro no painel não é conflito. */
export function mesclarCupons(base: unknown, atual: unknown, nosso: unknown, conflitos: string[]) {
  const lista = (l: unknown): Raw[] => (Array.isArray(l) ? l : []);
  if (igual(atual, nosso) || igual(base, atual) || igual(base, nosso) || !Array.isArray(nosso)) return escolher("config.cupons", base, atual, nosso, conflitos);
  const id = (c: Raw) => String(c?.codigo ?? c?.selo), mapa = (l: unknown) => new Map(lista(l).map((c) => [id(c), c] as [string, Raw]));
  const B = mapa(base), A = mapa(atual), N = mapa(nosso);
  return [...new Set([...A.keys(), ...N.keys()])].map((k) => escolher(`cupom ${N.get(k)?.codigo ?? A.get(k)?.codigo ?? "de parceiro"}`, B.get(k), A.get(k), N.get(k), conflitos)).filter(Boolean);
}

export function mesclar(base: Raw, atual: Raw, nosso: Raw, opcoes: { estoqueDoOutro: boolean }) {
  const conflitos: string[] = [];
  const config: Raw = {};
  const chaves = [...new Set([...Object.keys(atual.config ?? {}), ...Object.keys(nosso.config ?? {})])];
  for (const k of chaves) {
    const v = k === "cupons" ? mesclarCupons(base.config?.[k], atual.config?.[k], nosso.config?.[k], conflitos) : escolher(`config.${k}`, base.config?.[k], atual.config?.[k], nosso.config?.[k], conflitos);
    if (v !== undefined) config[k] = v;
  }
  const mapa = (l: Raw[]) => new Map((l ?? []).map((p: Raw) => [p.id, p]));
  const B = mapa(base.produtos), A = mapa(atual.produtos), N = mapa(nosso.produtos);
  const ids = [...new Set([...A.keys(), ...N.keys()])];
  const produtos: Raw[] = [];
  for (const id of ids) {
    const b = B.get(id), a = A.get(id), n = N.get(id);
    if (!a && !n) continue;
    if (!a && b) { if (!igual(semEstoque(b), semEstoque(n))) conflitos.push(`produto ${id} (removido fora do painel e alterado no painel)`); continue; } // removido lá fora
    if (!n && b) { if (!igual(semEstoque(b), semEstoque(a))) conflitos.push(`produto ${id} (removido no painel e alterado fora)`); continue; } // removido no painel
    const escolhido = mesclarProduto(`produto ${id}`, semEstoque(b), semEstoque(a), semEstoque(n), conflitos);
    const p: Raw = structuredClone(a && igual(escolhido, semEstoque(a)) ? a : n && igual(escolhido, semEstoque(n)) ? n : escolhido);
    const fonte = (opcoes.estoqueDoOutro ? a : n) ?? a ?? n; // de onde vem o estoque
    p.st = fonte.st;
    if (Array.isArray(p.v)) p.v = p.v.map((v: Raw) => ({ ...v, st: (fonte.v ?? []).find((x: Raw) => x.l === v.l)?.st ?? v.st }));
    produtos.push(p);
  }
  // mantém a ordem do arquivo atual; produtos novos no fim
  const pos = new Map<unknown, number>((atual.produtos ?? []).map((p: Raw, i: number) => [p.id, i] as [unknown, number]));
  produtos.sort((x, y) => (pos.get(x.id) ?? 1e9) - (pos.get(y.id) ?? 1e9));
  return { dados: { ...atual, produtos, config }, conflitos };
}
