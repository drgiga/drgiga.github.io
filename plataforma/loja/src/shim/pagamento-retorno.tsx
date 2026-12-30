// Tela de volta do pagamento online: confere no servidor se o pagamento entrou (o aviso do Asaas/InfinitePay
// pode chegar alguns segundos depois) e dá ao cliente o caminho do WhatsApp em qualquer caso.
import { useEffect, useState } from "react";
import { CheckCircle2, Clock, MessageCircle, XCircle } from "lucide-react";
import { esquecerPagamento, pagamentoGuardado, retornoPagamento, servidorPagamento, situacaoPedido, whatsappPago } from "./pagamento-online";

const brl = (c: number) => (c / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

export function PagamentoRetorno() {
  const [ret] = useState(retornoPagamento);
  const [g] = useState(pagamentoGuardado);
  const [pago, setPago] = useState(false);
  const [desistiu, setDesistiu] = useState(false);
  const [aberto, setAberto] = useState(!!ret);
  useEffect(() => {
    if (!ret || !g || g.id !== ret.id) return;
    let vivo = true;
    let n = 0;
    // InfinitePay: confere na hora com os parâmetros que ela põe na volta (o aviso pode demorar).
    const q = new URLSearchParams(location.search);
    const base = servidorPagamento();
    if (base && q.get("order_nsu") && q.get("transaction_nsu")) {
      void fetch(base + "/api/infinitepay/conferir", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ order_nsu: q.get("order_nsu"), transaction_nsu: q.get("transaction_nsu"), slug: q.get("slug") ?? "" }) }).catch(() => {});
    }
    const olhar = async () => {
      const s = await situacaoPedido(g.id, g.c);
      if (!vivo) return;
      if (s && (s.pagamento === "pago" || ["pago", "separando", "enviado", "em_transito", "entregue", "concluido"].includes(s.situacao))) { setPago(true); esquecerPagamento(); try { localStorage.removeItem("drgiga-carrinho"); } catch { /* */ } return; }
      if (s && ["expirado", "cancelado"].includes(s.situacao)) { setDesistiu(true); esquecerPagamento(); return; } // reserva já devolvida
      if (++n < 40) setTimeout(olhar, 3000);
    };
    void olhar();
    return () => { vivo = false; };
  }, []);
  if (!aberto || !ret) return null;
  const fechar = () => { setAberto(false); history.replaceState(null, "", location.pathname); if (pago) location.reload(); };
  const naoPagou = ret.estado !== "ok" || desistiu;
  const msg = g ? `Oi! Fiz o pedido ${g.id} no site${pago ? " e já paguei" : ""}${naoPagou ? ", mas o pagamento não concluiu" : ""}.` : "Oi! Fiz um pedido no site.";
  const wa = g?.waUrl ? (pago ? whatsappPago(g.waUrl, g.id) /* sem a forma: na página da empresa o cliente pode trocar */ : g.waUrl.replace(/text=[^&]*/, "text=" + encodeURIComponent(msg))) : null; // pago: pedido montado com "JÁ PAGO" (Fernando 28/12)
  const Icone = pago ? CheckCircle2 : naoPagou ? XCircle : Clock;
  return (
    <div role="dialog" aria-modal="true" aria-label="Pagamento" style={{ zIndex: 2147483000 }} className="fixed inset-0 flex items-end justify-center bg-black/50 sm:items-center">
      <div className="w-full max-w-md rounded-t-3xl bg-white p-6 pb-8 text-center sm:rounded-3xl">
        <Icone size={56} className={`mx-auto ${pago ? "text-[#00a651]" : naoPagou ? "text-[#d90429]" : "text-[#f59e0b]"}`} aria-hidden />
        <h2 className="mt-3 font-display text-2xl font-black uppercase">
          {pago ? "Pagamento confirmado!" : naoPagou ? "Pagamento não concluído" : "Confirmando pagamento…"}
        </h2>
        <p className="mt-2 text-[15px] text-[#555]">
          {pago
            ? `Pedido ${g?.id}${g?.totalCents ? ` · ${brl(g.totalCents)}` : ""}. A loja já recebeu e vai separar.`
            : naoPagou
              ? "Nada foi cobrado. Você pode tentar de novo ou mandar o pedido pelo WhatsApp."
              : "Assim que o banco confirmar, esta tela atualiza sozinha. Leva poucos segundos."}
        </p>
        {wa && (
          <a href={wa} className="mt-5 flex min-h-[54px] w-full items-center justify-center gap-2 rounded-full bg-[#1fa855] font-display text-base font-extrabold uppercase text-white">
            <MessageCircle size={19} aria-hidden /> {pago ? "Falar com a loja sobre o pedido" : "Falar com a loja no WhatsApp"}
          </a>
        )}
        <button type="button" onClick={fechar} className="mt-3 min-h-12 w-full rounded-full border-2 border-black font-display text-sm font-extrabold uppercase">
          {naoPagou ? "Voltar e tentar de novo" : "Continuar comprando"}
        </button>
      </div>
    </div>
  );
}
