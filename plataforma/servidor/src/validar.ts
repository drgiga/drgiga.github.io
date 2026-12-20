// Validações das configurações que o painel grava (mesmas regras da prévia, agora no servidor).
import type { Raw } from "./tipos";
import { ErroUsuario } from "./util";

const int = (v: unknown) => Number.isInteger(v);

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
    // mantém campos extras que já existem (ex.: "nota")
    return { ...c, codigo, primeira: !!c.primeira, ativo: c.ativo !== false };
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
