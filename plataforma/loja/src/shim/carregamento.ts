// G da logo no centro da página enquanto o catálogo carrega (aprovado pelo
// Fernando em 22/12/2026, no estilo da Growth). O desenho e a animação moram
// no index.html (#g-carrega), para aparecerem antes do app.js chegar; aqui só
// se liga e desliga. Sem o elemento (artifact antigo) ou com o ajuste
// desligado, a loja mostra o texto "Carregando o catálogo…" de antes.
// Ajuste: config.carregamentoG {ativo} no dados.json (sem a chave = ligado).
// Como ele só chega junto com o catálogo, fica guardado no aparelho e vale a
// partir da visita seguinte (o index.html lê a mesma chave).
const CHAVE = "drgiga-carregamento-g";
const elemento = () => document.getElementById("g-carrega");

export function temCarregamentoG(): boolean {
  const el = elemento();
  return !!el && !el.hidden;
}

export function mostrarCarregamentoG(carregando: boolean) {
  elemento()?.classList.toggle("g-fim", !carregando);
}

export function guardarAjusteCarregamentoG(ajuste: { ativo?: boolean } | null | undefined) {
  try {
    if (ajuste?.ativo === false) localStorage.setItem(CHAVE, "0");
    else localStorage.removeItem(CHAVE);
  } catch {
    /* aparelho sem armazenamento: fica ligado */
  }
}
