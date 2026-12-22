// Cópia do pedido para o painel da loja (22/12). O WhatsApp continua sendo o caminho do pedido: isto só registra
// no painel, por trás, sem esperar resposta e sem nunca atrapalhar a abertura do WhatsApp.
// O endereço do servidor vem do index.html (<meta name="painel-servidor">); sem ele, nada é enviado.
export function enviarPedidoAoPainel(dados: Record<string, unknown>): void {
  try {
    const base = document.querySelector('meta[name="painel-servidor"]')?.getAttribute("content")?.trim();
    if (!base || typeof fetch !== "function") return;
    // text/plain = pedido "simples" (sem pré-consulta CORS); keepalive = termina mesmo com a página indo para o WhatsApp
    void fetch(base.replace(/\/+$/, "") + "/api/pedido/site", { method: "POST", body: JSON.stringify(dados), keepalive: true, mode: "cors", headers: { "Content-Type": "text/plain" } }).catch(() => {});
  } catch {
    /* nunca quebra o checkout */
  }
}
