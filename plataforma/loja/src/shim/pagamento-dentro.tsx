// Pagamento sem sair da loja (Mercado Pago, 26/12; imagem aprovada pelo Fernando).
// Pix: QR Code e copia e cola na própria tela; a tela confere sozinha e muda para "Pagamento confirmado!".
// Cartão: campos do próprio Mercado Pago (Card Payment Brick). O número do cartão vai direto para eles; a loja só recebe
// um token de uso único e manda ao servidor, que cobra o valor DO SERVIDOR.
import { useEffect, useRef, useState } from "react";
import { CheckCircle2, Lock, MessageCircle, X } from "lucide-react";
import { RESERVA_MS, esquecerPagamento, pagamentoAberto, pagamentoGuardado, whatsappPago, retornoPagamento, servidorPagamento, situacaoPedido, type PagamentoDentro } from "./pagamento-online";
import { enviarPedidoAoPainel } from "./painel-pedido";

const brl = (c: number) => (c / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
const EVENTO = "drgiga-pagar-dentro";
const PAGO = ["pago", "separando", "enviado", "em_transito", "entregue", "concluido"];

export function abrirPagamentoDentro(p: PagamentoDentro) {
  window.dispatchEvent(new CustomEvent(EVENTO, { detail: p }));
}

/** Pago: tira do carrinho só o que foi neste pedido (o cliente pode ter posto outras coisas depois). Sem a lista, esvazia. */
function tirarDoCarrinho(itens?: { productId: number; flavor: string; qty: number }[]) {
  try {
    if (!itens?.length) { localStorage.removeItem("drgiga-carrinho"); return; }
    const cart: { productId: number; flavor?: string; qty: number }[] = JSON.parse(localStorage.getItem("drgiga-carrinho") ?? "[]");
    const falta = new Map(itens.map((i) => [`${i.productId}|${i.flavor ?? ""}`, i.qty]));
    const resto = (Array.isArray(cart) ? cart : []).map((l) => {
      const k = `${l.productId}|${l.flavor ?? ""}`, f = falta.get(k) ?? 0, tira = Math.min(f, l.qty);
      if (tira) falta.set(k, f - tira);
      return { ...l, qty: l.qty - tira };
    }).filter((l) => l.qty > 0);
    localStorage.setItem("drgiga-carrinho", JSON.stringify(resto));
  } catch { /* */ }
}

let sdk: Promise<void> | null = null;
function carregarSdk(): Promise<void> {
  if ((window as any).MercadoPago) return Promise.resolve();
  sdk ??= new Promise<void>((ok, erro) => {
    const s = document.createElement("script");
    s.src = "https://sdk.mercadopago.com/js/v2";
    s.onload = () => ok();
    s.onerror = () => { sdk = null; erro(new Error("sdk")); };
    document.head.appendChild(s);
  });
  return sdk;
}

export function PagamentoDentroDaLoja() {
  const [p, setP] = useState<PagamentoDentro | null>(null);
  const [aberto, setAberto] = useState(false); // fechar no X só esconde: o Pix continua sendo conferido e reabre quando cair
  const [pago, setPago] = useState(false);
  const [erro, setErro] = useState("");
  const [copiado, setCopiado] = useState(false);
  const [agora, setAgora] = useState(Date.now());
  const [cartaoPronto, setCartaoPronto] = useState(false);
  const brick = useRef<any>(null);
  const caixa = useRef<HTMLDivElement>(null);
  useEffect(() => { if (erro) caixa.current?.scrollTo({ top: 0, behavior: "smooth" }); }, [erro]);

  useEffect(() => {
    const abrir = (e: Event) => {
      const d = (e as CustomEvent<PagamentoDentro>).detail;
      setPago(false); setErro(""); setCopiado(false); setCartaoPronto(false); setP(d); setAberto(true);
      if (d.jaPago) confirmar();
    };
    window.addEventListener(EVENTO, abrir);
    // Página recarregou (o iPhone pode recarregar na volta do app do banco): retoma o pagamento guardado deste aparelho.
    // Pago: mostra "confirmado" e esvazia o carrinho. Aguardando: mostra o QR ou os campos do cartão de novo.
    const g = pagamentoGuardado();
    // até 1 dia depois: se já foi pago, mostra a confirmação e esvazia o carrinho; o QR só volta dentro do prazo da reserva
    if (g?.mp && g.c && Date.now() - g.em < 24 * 60 * 60_000 && !retornoPagamento()) {
      void situacaoPedido(g.id, g.c).then((s) => {
        if (!s) return;
        const dentro: PagamentoDentro = { id: g.id, c: g.c, totalCents: g.totalCents, waUrl: g.waUrl, mp: g.mp!, painel: g.painel };
        if (s.pagamento === "pago" || PAGO.includes(s.situacao)) { setP(dentro); setAberto(true); confirmar(); }
        else if (s.situacao === "aguardando_pagamento" && Date.now() - g.em < RESERVA_MS) { setP(dentro); setAberto(true); }
        else if (s.situacao !== "aguardando_pagamento") esquecerPagamento();
      });
    }
    return () => window.removeEventListener(EVENTO, abrir);
  }, []);

  const confirmar = () => {
    setPago(true);
    tirarDoCarrinho(pagamentoGuardado()?.itens);
    esquecerPagamento();
  };

  // Pix: relógio e conferência (a cada 3 s na situação do pedido; a cada 15 s pergunta direto ao Mercado Pago)
  useEffect(() => {
    if (!p || p.mp.forma !== "pix" || pago) return;
    let vivo = true, n = 0;
    const relogio = setInterval(() => setAgora(Date.now()), 1000);
    const base = servidorPagamento();
    const olhar = async () => {
      if (!vivo) return;
      if (base && n % 5 === 4) await fetch(base + "/api/mercadopago/conferir", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id: p.id, c: p.c }) }).catch(() => {});
      const s = await situacaoPedido(p.id, p.c);
      if (!vivo) return;
      if (s && (s.pagamento === "pago" || PAGO.includes(s.situacao))) { confirmar(); setAberto(true); return; }
      if (s && ["expirado", "cancelado"].includes(s.situacao)) { esquecerPagamento(); setErro("O tempo para pagar acabou e nada foi cobrado. Faça o pedido de novo ou chame a loja no WhatsApp."); return; }
      n++;
      if (Date.now() < (p.mp.forma === "pix" ? p.mp.expiraEm : 0) + 120_000) setTimeout(olhar, 3000);
    };
    const t = setTimeout(olhar, 3000);
    return () => { vivo = false; clearInterval(relogio); clearTimeout(t); };
  }, [p, pago]);

  // Cartão: monta os campos do Mercado Pago
  useEffect(() => {
    if (!p || !aberto || p.mp.forma !== "cartao" || pago) return;
    const mp = p.mp;
    let vivo = true;
    carregarSdk()
      .then(async () => {
        if (!vivo) return;
        const MP = (window as any).MercadoPago;
        const bricks = new MP(mp.chavePublica, { locale: "pt-BR" }).bricks();
        brick.current = await bricks.create("cardPayment", "drgiga-mp-cartao", {
          // e-mail e CPF que o cliente já pôs no checkout chegam prontos (Fernando: não digitar de novo)
          initialization: { amount: mp.totalCents / 100, ...(mp.email || mp.cpf ? { payer: { ...(mp.email ? { email: mp.email } : {}), ...(mp.cpf ? { identification: { type: "CPF", number: mp.cpf } } : {}) } } : {}) },
          customization: {
            paymentMethods: { maxInstallments: mp.parcelasMax, minInstallments: 1, types: { excluded: ["debit_card"] } },
            visual: { hideFormTitle: true, style: { theme: "default", customVariables: { baseColor: "#00a651", borderRadiusLarge: "14px", borderRadiusMedium: "12px", fontWeightSemiBold: "800" } } },
          },
          callbacks: {
            onReady: () => vivo && setCartaoPronto(true),
            onError: (e: any) => { console.log("mercadopago", e); },
            onSubmit: async (dados: any) => {
              setErro("");
              const base = servidorPagamento();
              try {
                const r = await fetch(base + "/api/mercadopago/cartao", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id: p.id, c: p.c, cartao: dados }) });
                const j: any = await r.json().catch(() => ({}));
                if (r.ok && j.status === "aprovado") { confirmar(); return; }
                setErro(j.motivo || j.erro || "O cartão foi recusado. Tente outro cartão ou pague no Pix.");
              } catch {
                setErro("Sem conexão agora. Confira a internet e tente de novo.");
              }
            },
          },
        });
      })
      .catch(() => vivo && setErro("Não deu para abrir os campos do cartão. Confira a internet ou mande o pedido pelo WhatsApp."));
    return () => { vivo = false; try { brick.current?.unmount(); } catch { /* */ } brick.current = null; };
  }, [p, pago, aberto]);

  // "enviar pelo WhatsApp e pagar depois": o pedido entra no painel como os outros do WhatsApp, e este pagamento é encerrado
  const pagarDepois = () => {
    if (p?.aoWhatsapp) p.aoWhatsapp();
    else if (p?.painel) { enviarPedidoAoPainel({ ...p.painel, ...pagamentoAberto() }); tirarDoCarrinho(pagamentoGuardado()?.itens); esquecerPagamento(); }
    else return;
    setP(null);
  };

  if (!p || !aberto) return null;
  // pago: o X leva para a página inicial, que mostra que a compra terminou (Fernando 29/12); antes de pagar, só esconde
  const fechar = () => { if (pago) { setP(null); location.assign(location.pathname.startsWith("/teste-pagamento/") ? "/teste-pagamento/" : "/"); return; } setAberto(false); setCartaoPronto(false); };
  const resta = p.mp.forma === "pix" ? Math.max(0, Math.floor((p.mp.expiraEm - agora) / 1000)) : 0;
  // pago: o pedido montado com "JÁ PAGO" no começo; ainda não pago (só aparece se der erro, Fernando 28/12): manda o pedido inteiro (a mensagem do checkout), não só o número
  const wa = p.waUrl ? (pago ? whatsappPago(p.waUrl, p.id, p.formaPaga === undefined ? p.mp.forma : p.formaPaga ?? undefined) : p.waUrl) : null;
  const copiar = async () => {
    if (p.mp.forma !== "pix") return;
    try { await navigator.clipboard.writeText(p.mp.qr); } catch {
      const t = document.getElementById("drgiga-pix-codigo") as HTMLInputElement | null; t?.select(); document.execCommand?.("copy");
    }
    setCopiado(true); setTimeout(() => setCopiado(false), 2500);
  };

  return (
    <div role="dialog" aria-modal="true" aria-label="Pagamento" style={{ zIndex: 2147483000 }} className="fixed inset-0 flex items-end justify-center bg-black/50 sm:items-center">
      <div ref={caixa} className="max-h-[94vh] w-full max-w-md overflow-y-auto rounded-t-3xl bg-white p-5 pb-7 sm:rounded-3xl">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-2xl font-black">{pago ? "Pedido " + p.id : p.mp.forma === "pix" ? "Pague com Pix" : "Pague no cartão"}</h2>
          <button type="button" onClick={fechar} aria-label="Fechar" className="grid h-10 w-10 place-items-center rounded-full bg-[#f1efeb]"><X size={20} aria-hidden /></button>
        </div>

        {pago ? (
          <div className="pt-4 text-center">
            <CheckCircle2 size={56} className="mx-auto text-[#00a651]" aria-hidden />
            <h3 className="mt-3 font-display text-2xl font-black uppercase">Pagamento confirmado!</h3>
            <p className="mt-2 text-[15px] text-[#555]">Pedido {p.id} · {brl(p.totalCents)}. A loja já recebeu e vai separar.</p>
            {wa && (
              <a href={wa} className="mt-5 flex min-h-[54px] w-full items-center justify-center gap-2 rounded-full bg-[#1fa855] font-display text-base font-extrabold uppercase text-white">
                <MessageCircle size={19} aria-hidden /> Falar com a loja sobre o pedido
              </a>
            )}
            <button type="button" onClick={fechar} className="mt-3 min-h-12 w-full rounded-full border-2 border-black font-display text-sm font-extrabold uppercase">Continuar comprando</button>
          </div>
        ) : (
          <>
            <div className="mt-3 flex items-baseline justify-between">
              <span className="text-[15px] text-[#444]">{p.mp.forma === "pix" ? "Total no Pix" : "Total no cartão"}</span>
              <strong className="font-display text-[26px] font-black">{brl(p.totalCents)}</strong>
            </div>
            {p.mp.forma === "pix" ? (
              <div className="mt-3 rounded-[18px] border-2 border-black p-4 text-center">
                <b className="text-[17px]">Pague com Pix sem sair da loja</b>
                {p.mp.qrImagem && <img src={p.mp.qrImagem} alt="QR Code do Pix" width={210} height={210} className="mx-auto my-1.5 h-[210px] w-[210px]" />}
                <div className="text-[13px] text-[#555]">Abra o app do seu banco e leia o QR Code<br />ou copie o código abaixo</div>
                <div className="mt-2.5 flex gap-2">
                  <input id="drgiga-pix-codigo" value={p.mp.qr} readOnly aria-label="Código Pix copia e cola" className="min-w-0 flex-1 rounded-[10px] border border-[#ddd] bg-[#fafafa] p-3 text-[13px] text-[#555]" />
                  <button type="button" onClick={() => void copiar()} className="whitespace-nowrap rounded-full bg-[#00a651] px-4 py-3 text-[15px] font-extrabold text-white">{copiado ? "Copiado!" : "Copiar"}</button>
                </div>
                {!erro && (
                  <div className="mt-3 flex items-center justify-center gap-2 text-sm font-bold text-[#a16207]">
                    <i className="h-2.5 w-2.5 rounded-full bg-[#f59e0b]" aria-hidden /> Esperando o pagamento · {String(Math.floor(resta / 60)).padStart(2, "0")}:{String(resta % 60).padStart(2, "0")}
                  </div>
                )}
              </div>
            ) : (
              <div className="mt-3">
                {erro && <p role="alert" className="mb-3 rounded-xl bg-[#fde8eb] p-3 text-center text-sm font-bold text-[#d90429]">{erro}</p>}
                {!cartaoPronto && !erro && <p className="py-6 text-center text-sm text-[#666]">Abrindo os campos do cartão…</p>}
                <div id="drgiga-mp-cartao" />
                <p className="mt-1 text-center text-[13px] text-[#555]">O número do cartão vai direto para o Mercado Pago; a loja não vê nem guarda.</p>
              </div>
            )}
            {p.mp.forma === "pix" && erro && <p role="alert" className="mt-3 rounded-xl bg-[#fde8eb] p-3 text-center text-sm font-bold text-[#d90429]">{erro}</p>}
            {p.mp.forma === "pix" && !erro && (
              <p className="mt-3 text-left text-[13px] leading-normal text-[#555]">Assim que o Pix cair, esta tela muda sozinha para <b>“Pagamento confirmado!”</b> e o pedido chega na loja. Não precisa mandar comprovante.</p>
            )}
            <div className="mt-3.5 flex items-center justify-center gap-1 text-xs text-[#666]"><Lock size={12} aria-hidden /> Pagamento processado pelo <b className="text-[#009ee3]">Mercado Pago</b></div>
            {wa && erro && <a href={wa} onClick={pagarDepois} className="mt-3 block text-center text-[15px] font-bold text-[#14934a] underline">Enviar o pedido pelo WhatsApp</a>}
          </>
        )}
      </div>
    </div>
  );
}
