// Como chamar a variação de um produto no painel (24/12, Fernando: camisa tem tamanho, garrafa tem cor, nem tudo é sabor).
// Ordem: o que a loja escolheu na ficha (no painel) > os próprios valores, quando não deixam dúvida > o nome no Olist > palpite.
// Funciona sem ERP: sem Olist, valem os valores e o palpite.
import type { Raw } from "./tipos";

const limpo = (t: unknown) => String(t ?? "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();
const CONHECIDOS: Record<string, string> = { sabor: "Sabor", sabores: "Sabor", tamanho: "Tamanho", tamanhos: "Tamanho", tam: "Tamanho", cor: "Cor", cores: "Cor", volume: "Volume", peso: "Peso", modelo: "Modelo", modelos: "Modelo", voltagem: "Voltagem" };
const VAGOS = new Set(["", "variacao", "variacoes", "opcao", "opcoes", "grade", "tipo", "unico", "unica"]);
const CORES = new Set("preto preta branco branca azul verde vermelho vermelha amarelo amarela laranja rosa rose rosea roxo roxa lilas cinza prata dourado dourada marrom bege inox grafite vinho transparente fume chumbo nude".split(" "));

/** Nome da grade como o Olist manda ({ "Tamanho": "G" }); null se não vier ou se não disser nada. */
export function nomeDaGrade(variacoes: Raw[] | undefined): string | null {
  for (const x of variacoes ?? []) {
    const g = x?.variacao?.grade;
    if (!g || typeof g !== "object" || Array.isArray(g)) continue;
    const nomes = Object.keys(g).filter((k) => !VAGOS.has(limpo(k)) && !/^\d+$/.test(k.trim())).map((k) => CONHECIDOS[limpo(k)] ?? k.trim().charAt(0).toUpperCase() + k.trim().slice(1).toLowerCase());
    if (nomes.length) return nomes.join(" / ").slice(0, 30);
  }
  return null;
}

export function tipoVariacao(rotulos: string[], doOlist?: string | null, acessorio = false): string {
  const r = rotulos.map(limpo).filter(Boolean), todos = (x: RegExp) => r.length > 0 && r.every((v) => x.test(v));
  if (todos(/^(pp|p|m|g|gg|eg|xg|xgg|xxg|xl|xxl|s|l|u|tamanho .+|\d{2})$/)) return "Tamanho";
  if (todos(/^\d+([.,]\d+)? ?(ml|l|litros?)$/)) return "Volume";
  if (todos(/^\d+([.,]\d+)? ?(g|kg|gramas?|quilos?)$/)) return "Peso";
  // "Laranja" também é sabor: sozinha, só vale como cor em acessório
  if (r.length && r.every((v) => CORES.has(v.split(/\s+/)[0])) && (acessorio || r.some((v) => !/^(laranja|rosa)/.test(v)))) return "Cor";
  if (doOlist && !(acessorio && doOlist === "Sabor")) return doOlist;
  return acessorio ? "Opção" : "Sabor";
}
