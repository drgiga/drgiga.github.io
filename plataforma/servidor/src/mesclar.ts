// Mescla de três vias do dados.json, para o painel publicar sem atropelar quem mais escreve no arquivo
// (o projeto de estoque do Olist e a página /ajustes). base = o que o painel viu da última vez;
// atual = o que está no GitHub agora; nosso = o que o banco quer publicar.
// Regra: o que só o outro mudou, vale o outro; o que só o painel mudou, vale o painel;
// os dois mudaram a mesma coisa de jeitos diferentes = CONFLITO (não publica, mostra no painel).
// Estoque (st do produto e dos sabores) vem sempre de "atual" enquanto o dono do estoque for o outro projeto.
import type { Raw } from "./tipos";

const igual = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);
const semEstoque = (p: Raw) => p && { ...p, st: undefined, v: Array.isArray(p.v) ? p.v.map((v: Raw) => ({ ...v, st: undefined })) : p.v };

function escolher(caminho: string, base: unknown, atual: unknown, nosso: unknown, conflitos: string[]) {
  if (igual(atual, nosso)) return atual;
  if (igual(base, atual)) return nosso;       // só o painel mudou
  if (igual(base, nosso)) return atual;       // só o outro mudou
  conflitos.push(caminho);
  return atual;
}

export function mesclar(base: Raw, atual: Raw, nosso: Raw, opcoes: { estoqueDoOutro: boolean }) {
  const conflitos: string[] = [];
  const config: Raw = {};
  const chaves = [...new Set([...Object.keys(atual.config ?? {}), ...Object.keys(nosso.config ?? {})])];
  for (const k of chaves) {
    const v = escolher(`config.${k}`, base.config?.[k], atual.config?.[k], nosso.config?.[k], conflitos);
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
