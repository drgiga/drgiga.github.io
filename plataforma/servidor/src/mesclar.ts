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
    const escolhido = escolher(`produto ${id}`, semEstoque(b), semEstoque(a), semEstoque(n), conflitos);
    const p: Raw = structuredClone(a && igual(escolhido, semEstoque(a)) ? a : n);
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
