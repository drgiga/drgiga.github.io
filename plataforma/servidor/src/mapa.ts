// Link do mapa de um pedido (Fernando, 28/12: um endereço de Candeias abriu na Várzea).
// Só com o texto, o Google escolhe entre ruas de mesmo nome em bairros diferentes (há várias na região). Quando a base de CEP
// do site conhece a rua, o link leva o ponto dela; o número da casa continua escrito no pedido e na mensagem do entregador.
import type { Env, Raw } from "./tipos";
import { linhaDoCep } from "./pedidos";

const G = "https://www.google.com/maps/search/";
const limpo = (s: unknown) => String(s ?? "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim()
  .replace(/^(rua|r|avenida|av|travessa|tv|estrada|est|rodovia|rod|alameda|al|praca|pc|beco|vila|loteamento) /, "");
/** "Jaboatão" e "Jaboatão dos Guararapes" são o mesmo lugar. */
const mesma = (a: unknown, b: unknown) => { const x = limpo(a) + " ", y = limpo(b) + " "; return x.startsWith(y) || y.startsWith(x); };

export async function linkMapa(env: Env, a: Raw): Promise<string | null> {
  const rua = a.street || a.rua, num = a.number || a.addressNumber || a.numero, bairro = a.neighborhood || a.bairro, cidade = a.city || a.cidade, uf = a.state || a.uf;
  const cep = String(a.cep || "").replace(/\D/g, "");
  if (!rua && cep.length !== 8) return null;
  const l = cep.length === 8 ? await linhaDoCep(env, cep).catch(() => null) : null;
  // cidade E bairro diferentes dos escritos: o CEP é de outro lugar (há rua de mesmo nome lá), e nem no texto ele ajuda.
  // Só a cidade diferente é comum ("Candeias, Recife"): com o bairro batendo, o CEP é que está certo.
  const outroLugar = !!l && !!cidade && !!l.cidade && !mesma(cidade, l.cidade) && !(bairro && l.bairro && mesma(bairro, l.bairro));
  const cepFmt = `${cep.slice(0, 5)}-${cep.slice(5)}`;
  const texto = [[rua, num].filter(Boolean).join(", "), bairro, [cidade, uf].filter(Boolean).join(" - "), cep.length === 8 && !outroLugar ? cepFmt : ""].filter(Boolean).join(", ");
  // CEP que não é da rua escrita (cliente corrigiu ou errou o CEP): vale o que está escrito
  if (l && !outroLugar && l.lat != null && (!rua || limpo(rua) === limpo(l.rua))) {
    // conferido no Google Maps em 28/12: o texto com o mapa já centrado no ponto (/@lat,lng) NÃO adianta, ele volta a escolher a rua
    // de mesmo nome. Quando a base só sabe o meio do bairro, o CEP sozinho cai na rua ou, no pior caso, na região certa.
    const longa = /^(rod\b|rodovia|br[ -]?\d|pe[ -]?\d)/i.test(l.rua); // um CEP só para quilômetros de estrada: o número ajuda mais
    if (!longa) return `${G}?api=1&query=${l.aproximada ? cepFmt : `${l.lat},${l.lng}`}`;
  }
  return `${G}?api=1&query=${encodeURIComponent(texto)}`;
}
