// Link do mapa de um pedido (Fernando, 28/12: um endereço de Candeias abriu na Várzea).
// Só com o texto, o Google escolhe entre ruas de mesmo nome em bairros diferentes (há várias na região). Quando a base de CEP
// do site conhece a rua, o link leva o ponto dela; o número da casa continua escrito no pedido e na mensagem do entregador.
import type { Env, Raw } from "./tipos";
import { linhaDoCep } from "./pedidos";

const G = "https://www.google.com/maps/search/";
const limpo = (s: unknown) => String(s ?? "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim()
  .replace(/^(rua|r|avenida|av|travessa|tv|estrada|est|rodovia|rod|alameda|al|praca|pc|beco|vila|loteamento) /, "");

export async function linkMapa(env: Env, a: Raw): Promise<string | null> {
  const rua = a.street || a.rua, num = a.number || a.addressNumber || a.numero, bairro = a.neighborhood || a.bairro, cidade = a.city || a.cidade, uf = a.state || a.uf;
  const cep = String(a.cep || "").replace(/\D/g, "");
  if (!rua && cep.length !== 8) return null;
  const texto = [[rua, num].filter(Boolean).join(", "), bairro, [cidade, uf].filter(Boolean).join(" - "), cep.length === 8 ? `${cep.slice(0, 5)}-${cep.slice(5)}` : ""].filter(Boolean).join(", ");
  const l = cep.length === 8 ? await linhaDoCep(env, cep).catch(() => null) : null;
  // CEP que não é da rua escrita (cliente corrigiu ou errou o CEP): vale o que está escrito
  if (l && l.lat != null && (!rua || limpo(rua) === limpo(l.rua))) {
    const longa = /^(rod\b|rodovia|br[ -]?\d|pe[ -]?\d)/i.test(l.rua); // um CEP só para quilômetros de estrada
    if (!l.aproximada && !longa) return `${G}?api=1&query=${l.lat},${l.lng}`;
    return `${G}${encodeURIComponent(texto)}/@${l.lat},${l.lng},16z`; // só sabemos a região: procura o texto a partir dali
  }
  return `${G}?api=1&query=${encodeURIComponent(texto)}`;
}
