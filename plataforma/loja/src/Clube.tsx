// Telas do clube de pontos (imagem aprovada em 23/12): "Meus pontos", comemoração e os blocos do checkout.
// O app.css publicado não é gerado de novo a cada versão, por isso o estilo vai junto daqui.
import { useEffect, useState, type ReactNode } from "react";
import { ArrowRight, Check, ChevronLeft, Gift, ShoppingBag, Star, UserPlus, X, Zap } from "lucide-react";
import { abrirClube, esquecerClube, guardarAniversario, sairDoClube, tokenClube, useClube, vistoClube, type RegrasClube } from "./shim/clube";

const CSS = `
.clb{position:fixed;inset:0;z-index:70;display:flex;justify-content:center;align-items:flex-end;background:rgba(0,0,0,.55)}
.clb-cx{background:#fff;color:#111;width:100%;max-width:480px;height:min(94vh,860px);height:min(94dvh,860px);border-radius:24px 24px 0 0;overflow:hidden;display:flex;flex-direction:column}
@media(min-width:640px){.clb{align-items:center}.clb-cx{border-radius:24px}}
.clb-top{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:14px 16px 14px 20px;font-weight:900;font-size:19px;border-bottom:1px solid #e8e5df;flex:none}
.clb-x{width:44px;height:44px;border-radius:50%;background:#f3f1ec;display:grid;place-items:center;flex:none}
.clb-rola{overflow-y:auto;flex:1;overscroll-behavior:contain;padding-bottom:28px}
.clb-hero{background:#111;color:#fff;padding:24px 20px}
.clb-n{font-size:58px;font-weight:900;line-height:1;font-stretch:88%;font-variant-numeric:tabular-nums}
.clb-bar{height:14px;border-radius:99px;background:#3a3a3a;overflow:hidden}.clb-bar i{display:block;height:100%;background:#d90429;border-radius:99px;transition:width .9s cubic-bezier(.2,.8,.2,1)}
.clb-in{padding:20px 20px 0}.clb-h{font-size:18px;font-weight:800;margin-bottom:4px}
.clb-it{display:flex;align-items:center;gap:12px;padding:13px 0;border-bottom:1px solid #eeebe5;width:100%;text-align:left}.clb-it:last-child{border:0}
.clb-it b{display:block;font-size:15.5px;line-height:1.3}.clb-it .p{margin-left:auto;font-weight:900;white-space:nowrap;font-size:15.5px;font-variant-numeric:tabular-nums}
.clb-ic{width:40px;height:40px;border-radius:12px;background:#fdecef;color:#d90429;display:grid;place-items:center;flex:none}
.clb-d{color:#5f5b54;font-size:14px;line-height:1.45}.clb-lk{min-height:44px;font-size:14px;font-weight:700;text-decoration:underline;text-align:left}
.clb-bt{background:#00a651;color:#fff;border-radius:99px;min-height:54px;width:100%;display:flex;align-items:center;justify-content:center;gap:8px;font-weight:900;font-size:15.5px;text-transform:uppercase;padding:8px 18px;text-align:center}
.clb-er{background:#fff1f2;color:#9f1239;border-radius:14px;padding:12px 14px;font-weight:700;font-size:14.5px;line-height:1.4}
.clb-cr{display:flex;gap:14px;align-items:center;width:100%;text-align:left;border:1.5px solid #e3dfd6;border-radius:16px;padding:15px;background:#fff}.clb-cr[aria-checked=true]{border-color:#00a651;background:#f2faf5}
.clb-sw{width:50px;height:30px;border-radius:99px;background:#c9c4ba;position:relative;flex:none;transition:background .2s}.clb-sw:after{content:"";position:absolute;left:3px;top:3px;width:24px;height:24px;border-radius:50%;background:#fff;transition:transform .2s}
[aria-checked=true]>.clb-sw{background:#00a651}[aria-checked=true]>.clb-sw:after{transform:translateX(20px)}
.clb-re{background:#111;color:#fff;border-radius:16px;padding:15px;display:flex;gap:13px;align-items:center}.clb-re .clb-ic{background:#d90429;color:#fff}
.clb-qp{display:flex;gap:12px;align-items:flex-start;border:1.5px solid #e3dfd6;border-radius:16px;padding:14px}.clb-qp input{width:24px;height:24px;flex:none;accent-color:#00a651;margin-top:1px}
.clb-fs{background:#111;color:#fff;position:relative;flex:1;display:flex;flex-direction:column;justify-content:center;text-align:center;padding:28px 26px;overflow:hidden}
.clb-ok{width:104px;height:104px;border-radius:50%;background:#d90429;margin:0 auto 26px;display:grid;place-items:center;animation:clb-pop .5s cubic-bezier(.2,1.5,.4,1) both}
.clb-cf{position:absolute;top:-20px;width:9px;height:15px;border-radius:2px;animation:clb-cai 2.6s linear both}
.clb-anv{display:flex;gap:8px;margin-top:10px}.clb-anv select{flex:1;min-width:0;min-height:48px;border:1.5px solid #e3dfd6;border-radius:12px;padding:0 10px;font-size:16px;background:#fff}
.clb-anv button{min-height:48px;border-radius:12px;background:#111;color:#fff;font-weight:800;padding:0 16px}
@keyframes clb-pop{from{transform:scale(0)}}@keyframes clb-cai{to{transform:translateY(105vh) rotate(700deg)}}
@media(prefers-reduced-motion:reduce){.clb-cf{display:none}.clb-ok{animation:none}.clb-bar i{transition:none}}
`;
export const ClubeCss = () => <style>{CSS}</style>;
const brl = (c: number) => (c / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
const num = (n: number) => n.toLocaleString("pt-BR");
const dia = (iso: string) => iso.split("-").reverse().slice(0, 2).join("/");
const NOMES: Record<string, string> = { compra: "Compra", dobro: "Pontos em dobro", entrada: "Boas-vindas", aniversario: "Presente de aniversário", indicacao: "Amigo indicado", uso: "Crédito usado", estorno: "Pedido cancelado", expira: "Pontos vencidos", ajuste: "Ajuste da loja" };
const MESES = ["janeiro", "fevereiro", "março", "abril", "maio", "junho", "julho", "agosto", "setembro", "outubro", "novembro", "dezembro"];

/** Regulamento montado com os números do painel: mudou lá, muda aqui. */
function Regulamento({ r }: { r: RegrasClube }) {
  const e = r.extras, itens: ReactNode[] = [
    <>Cada R$ 1,00 pago em produtos vale 1 ponto, no site ou na loja (com o seu CPF). O frete não conta.</>,
    <>A cada {num(r.meta)} pontos você tem {brl(r.valor)} de crédito para usar em produtos.</>,
    <>Os pontos liberam {r.carencia} dias depois da entrega ou da retirada. Se a compra for cancelada ou devolvida, os pontos dela saem.</>,
    <>O crédito paga até {r.maxPct}% do valor dos produtos do pedido e soma com o desconto do Pix. Por enquanto, vale nas compras pelo site.</>,
    <>Compra com cupom não ganha pontos nem usa crédito. Crédito não soma com o desconto "leve mais, pague menos".</>,
    <>Os pontos valem {r.validade} dias. Cada compra nova renova o prazo de todo o saldo.</>,
    ...(e?.entrada ? [<>Ao entrar no clube você ganha {num(e.entrada)} pontos, uma vez só, liberados junto com os da primeira compra.</>] : []),
    ...(e?.aniversario ? [<>No aniversário são {num(e.aniversario)} pontos, uma vez por ano, para quem comprou nos últimos 12 meses e informou a data pelo menos 30 dias antes.</>] : []),
    ...(e?.indicacao ? [<>Por amigo indicado são {num(e.indicacao)} pontos, na primeira compra dele a partir de {brl(e.indicacaoMin)} em produtos, até {e.indicacaoMes} amigos por mês. Não vale se o amigo usar cupom de parceiro.</>] : []),
    <>Pontos não são dinheiro: não podem ser trocados por troco nem passados para outra pessoa.</>,
    <>A participação é grátis. O CPF e o celular servem para reconhecer você e somar os pontos; só a loja vê. Você pode sair quando quiser, e os pontos são apagados.</>,
    <>A loja pode mudar estas regras ou encerrar o clube. O crédito que já estiver liberado continua valendo pelo prazo dele.</>,
  ];
  return <ul className="clb-in" style={{ display: "grid", gap: 12, fontSize: 15, lineHeight: 1.5 }}>{itens.map((x, i) => <li key={i} style={{ display: "flex", gap: 10 }}><Check size={18} style={{ flex: "none", marginTop: 3, color: "#128c4b" }} aria-hidden /><span>{x}</span></li>)}</ul>;
}

function Comemora({ nome, centavos, saldo, r, onFim }: { nome: string; centavos: number; saldo: number; r: RegrasClube; onFim: () => void }) {
  const resto = saldo % r.meta;
  return (
    <div className="clb-fs">
      {Array.from({ length: 36 }, (_, i) => <i key={i} aria-hidden className="clb-cf" style={{ left: `${(i * 37) % 100}%`, background: ["#d90429", "#fff", "#00a651", "#ffe14d"][i % 4], animationDelay: `${(i % 9) * 0.13}s` }} />)}
      <div style={{ position: "relative" }}>
        <div className="clb-ok"><Check size={56} strokeWidth={2.8} aria-hidden /></div>
        <p style={{ fontSize: 19, fontWeight: 700 }}>Meta batida, {nome}!</p>
        <p style={{ fontSize: 60, fontWeight: 900, lineHeight: 1.1, margin: "8px 0" }}>{brl(centavos)}</p>
        <p style={{ fontSize: 18, lineHeight: 1.4 }}>de crédito liberado para a sua próxima compra</p>
        <div style={{ background: "#1f1f1f", borderRadius: 18, padding: 18, margin: "28px 0", textAlign: "left" }}>
          <p style={{ display: "flex", justifyContent: "space-between", gap: 10, marginBottom: 12 }}><b>{num(saldo)} pontos</b><span>Faltam <b>{num(r.meta - resto)}</b> para + {brl(r.valor)}</span></p>
          <div className="clb-bar"><i style={{ width: `${(resto / r.meta) * 100}%` }} /></div>
        </div>
        <button type="button" className="clb-bt" onClick={onFim}>Usar meu crédito</button>
      </div>
    </div>
  );
}

function Aniversario({ pontos }: { pontos: number }) {
  const [d, setD] = useState(""), [m, setM] = useState(""), [erro, setErro] = useState(""), [indo, setIndo] = useState(false);
  const salvar = async () => {
    if (!d || !m) return setErro("Escolha o dia e o mês.");
    setIndo(true); setErro("");
    try { await guardarAniversario(Number(d), Number(m)); } catch (e: any) { setErro(e.message); }
    setIndo(false);
  };
  return (
    <div className="clb-it" style={{ display: "block" }}>
      <div style={{ display: "flex", alignItems: "center", gap: 12 }}><span className="clb-ic"><Gift size={21} aria-hidden /></span><div><b>Seu aniversário</b><span className="clb-d">Conte o dia e ganhe todo ano</span></div><span className="p">+ {num(pontos)}</span></div>
      <div className="clb-anv">
        <select aria-label="Dia do aniversário" value={d} onChange={(e) => setD(e.target.value)}><option value="">Dia</option>{Array.from({ length: 31 }, (_, i) => <option key={i} value={i + 1}>{i + 1}</option>)}</select>
        <select aria-label="Mês do aniversário" value={m} onChange={(e) => setM(e.target.value)}><option value="">Mês</option>{MESES.map((x, i) => <option key={x} value={i + 1}>{x}</option>)}</select>
        <button type="button" onClick={() => void salvar()} disabled={indo}>{indo ? "…" : "Salvar"}</button>
      </div>
      {erro && <p role="alert" className="clb-er" style={{ marginTop: 8 }}>{erro}</p>}
    </div>
  );
}

/** `whats` monta o link do WhatsApp da loja (mesma aba, como no resto do site). */
export function ClubeSheet({ whats, nomeDoSku, onComprar, onDobro }: { whats: (texto: string) => string | null; nomeDoSku: (sku: string) => string | null; onComprar: () => void; onDobro: (sku: string) => void }) {
  const { regras: r, conta: c, erro } = useClube();
  const [tela, setTela] = useState<"inicio" | "regras" | "dobro">("inicio");
  const [copiado, setCopiado] = useState(false), [sair, setSair] = useState(false), [falha, setFalha] = useState("");
  const fechar = () => abrirClube(false);
  useEffect(() => { const f = (e: KeyboardEvent) => { if (e.key === "Escape") fechar(); }; addEventListener("keydown", f); return () => removeEventListener("keydown", f); }, []);
  const dobro = r ? r.dobro.skus.map((s) => ({ s, n: nomeDoSku(s) })).filter((x, i, l) => x.n && l.findIndex((y) => y.n === x.n) === i) : [];
  const link = c ? `${location.origin}${location.pathname}?amigo=${c.codigo}` : "";
  const convidar = async () => {
    const texto = `Compre na loja pelo meu link: ${link}`;
    try { if (navigator.share) { await navigator.share({ text: texto }); return; } await navigator.clipboard.writeText(link); setCopiado(true); } catch { /* fechou a janela de compartilhar */ }
  };
  const pedir = r ? whats(`Oi! Quero o meu link do ${r.nome} para ver meus pontos.`) : null;
  const titulo = tela === "regras" ? "Regras do clube" : tela === "dobro" ? "Pontos em dobro" : c ? "Meus pontos" : r?.nome ?? "Clube";
  return (
    <div className="clb" role="dialog" aria-modal="true" aria-label={titulo} onClick={(e) => { if (e.target === e.currentTarget) fechar(); }}>
      <ClubeCss />
      <div className="clb-cx">
        <div className="clb-top">
          {tela !== "inicio" && <button type="button" className="clb-x" aria-label="Voltar" onClick={() => setTela("inicio")}><ChevronLeft size={22} aria-hidden /></button>}
          <span style={{ flex: 1 }}>{titulo}</span>
          <button type="button" className="clb-x" aria-label="Fechar" onClick={fechar}><X size={21} aria-hidden /></button>
        </div>
        {!r ? (
          <div className="clb-in"><p className="clb-er">{erro || "O clube não está aberto agora."}</p></div>
        ) : tela === "regras" ? <div className="clb-rola"><Regulamento r={r} /></div>
        : tela === "dobro" ? (
          <div className="clb-rola"><div className="clb-in">{dobro.map((x) => <button key={x.s} type="button" className="clb-it" onClick={() => onDobro(x.s)}><span className="clb-ic"><Zap size={21} aria-hidden /></span><b>{x.n}</b><span className="p">2x</span></button>)}</div></div>
        ) : c?.comemora ? (
          <Comemora nome={c.nome} centavos={c.comemora.centavos} saldo={c.saldo} r={r} onFim={() => { void vistoClube(c.comemora!.ate); onComprar(); }} />
        ) : (
          <div className="clb-rola">
            {c ? (
              <div className="clb-hero">
                <p style={{ fontSize: 15, color: "#cfcac0", marginBottom: 6 }}>{c.nome}, você tem</p>
                <p style={{ display: "flex", alignItems: "flex-end", gap: 10 }}><span className="clb-n">{num(c.saldo)}</span><span style={{ fontSize: 20, fontWeight: 700, paddingBottom: 6 }}>{c.saldo === 1 ? "ponto" : "pontos"}</span></p>
                <p style={{ margin: "12px 0 18px", fontSize: 19, fontWeight: 800 }}>{c.credito > 0 ? `${brl(c.credito)} de crédito para usar` : `Junte ${num(r.meta)} e ganhe ${brl(r.valor)}`}</p>
                <div className="clb-bar" role="progressbar" aria-valuemin={0} aria-valuemax={r.meta} aria-valuenow={r.meta - c.falta} aria-label="Quanto falta para o próximo crédito"><i style={{ width: `${((r.meta - c.falta) / r.meta) * 100}%` }} /></div>
                <p style={{ display: "flex", justifyContent: "space-between", gap: 10, marginTop: 10, fontSize: 15 }}><span>Faltam <b>{num(c.falta)} pontos</b></span><b>+ {brl(r.valor)}</b></p>
                {(c.aCaminho > 0 || c.vence) && <p style={{ marginTop: 14, fontSize: 14, color: "#cfcac0", lineHeight: 1.5 }}>{c.aCaminho > 0 && <>Mais {num(c.aCaminho)} a caminho, esperando a entrega e o prazo de {r.carencia} dias. </>}{c.vence && <>Seus pontos valem até {dia(c.vence)}; uma compra nova renova tudo.</>}</p>}
              </div>
            ) : (
              <div className="clb-hero">
                <p style={{ fontSize: 26, fontWeight: 900, lineHeight: 1.2 }}>Suas compras viram crédito</p>
                <p style={{ marginTop: 10, fontSize: 16, lineHeight: 1.5, color: "#e6e2da" }}>R$ 1,00 vale 1 ponto. A cada {num(r.meta)} pontos, você ganha {brl(r.valor)}. Para entrar, marque a opção do clube quando for fechar o pedido.</p>
              </div>
            )}
            {!c && (
              <div className="clb-in">
                {erro && <p role="alert" className="clb-er" style={{ marginBottom: 12 }}>{erro}</p>}
                <button type="button" className="clb-bt" onClick={onComprar}>Ver produtos <ArrowRight size={18} aria-hidden /></button>
                {pedir && <a className="clb-lk" style={{ display: "flex", alignItems: "center", justifyContent: "center", marginTop: 8 }} href={pedir}>Já participo: pedir meu link</a>}
              </div>
            )}
            <div className="clb-in">
              <h3 className="clb-h">Ganhe mais pontos</h3>
              <div className="clb-it"><span className="clb-ic"><ShoppingBag size={21} aria-hidden /></span><div><b>Comprar na loja ou no site</b><span className="clb-d">R$ 1,00 vale 1 ponto</span></div></div>
              {r.dobro.dias.length > 0 && <div className="clb-it"><span className="clb-ic"><Zap size={21} aria-hidden /></span><div><b>Dia de pontos em dobro</b><span className="clb-d">{r.dobro.dias.map((d) => ["Domingo", "Segunda", "Terça", "Quarta", "Quinta", "Sexta", "Sábado"][d]).join(", ")}</span></div><span className="p">2x</span></div>}
              {dobro.length > 0 && <button type="button" className="clb-it" onClick={() => setTela("dobro")}><span className="clb-ic"><Zap size={21} aria-hidden /></span><div><b>Produtos com pontos em dobro</b><span className="clb-d">Toque para ver quais são</span></div><span className="p">2x</span></button>}
              {!!r.extras?.entrada && !c && <div className="clb-it"><span className="clb-ic"><Star size={21} aria-hidden /></span><div><b>Entrar no clube</b><span className="clb-d">Junto com a primeira compra</span></div><span className="p">+ {num(r.extras.entrada)}</span></div>}
              {!!r.extras?.indicacao && (c ? <button type="button" className="clb-it" onClick={() => void convidar()}><span className="clb-ic"><UserPlus size={21} aria-hidden /></span><div><b>Indicar um amigo</b><span className="clb-d">{copiado ? "Link copiado. Agora é só mandar" : "Toque para mandar seu link"}</span></div><span className="p">+ {num(r.extras.indicacao)}</span></button>
                : <div className="clb-it"><span className="clb-ic"><UserPlus size={21} aria-hidden /></span><div><b>Indicar um amigo</b><span className="clb-d">Na primeira compra dele</span></div><span className="p">+ {num(r.extras.indicacao)}</span></div>)}
              {!!r.extras?.aniversario && (c && !c.aniversario ? <Aniversario pontos={r.extras.aniversario} /> : <div className="clb-it"><span className="clb-ic"><Gift size={21} aria-hidden /></span><div><b>Seu aniversário</b><span className="clb-d">Uma vez por ano</span></div><span className="p">+ {num(r.extras.aniversario)}</span></div>)}
            </div>
            {c && c.extrato.length > 0 && (
              <div className="clb-in"><h3 className="clb-h">Seus pontos até aqui</h3>
                {c.extrato.map((x, i) => <div key={i} className="clb-it"><div><b>{x.nota || NOMES[x.tipo] || "Pontos"}</b><span className="clb-d">{dia(x.dia)}{x.libera ? ` · libera em ${dia(x.libera)}` : ""}</span></div><span className="p" style={{ color: x.pontos > 0 ? "#0b7f42" : "#5f5b54" }}>{x.pontos > 0 ? "+ " : "- "}{num(Math.abs(x.pontos))}</span></div>)}
              </div>
            )}
            <div className="clb-in" style={{ display: "grid" }}>
              <button type="button" className="clb-lk" onClick={() => setTela("regras")}>Ver as regras do clube</button>
              {tokenClube() && <button type="button" className="clb-lk" onClick={esquecerClube}>Esquecer meus pontos neste aparelho</button>}
              {c && !sair && <button type="button" className="clb-lk" style={{ color: "#5f5b54" }} onClick={() => setSair(true)}>Sair do clube</button>}
              {sair && c && <div className="clb-er" role="alert">Ao sair, seus {num(Math.max(0, c.saldo) + c.aCaminho)} pontos são apagados e não voltam. {falha}<div style={{ display: "flex", gap: 18 }}><button type="button" className="clb-lk" onClick={() => void sairDoClube().catch((e) => setFalha(e.message))}>Apagar e sair</button><button type="button" className="clb-lk" onClick={() => setSair(false)}>Continuar no clube</button></div></div>}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

// ---------- checkout ----------
export function QueroParticipar({ r, marcado, onChange }: { r: RegrasClube; marcado: boolean; onChange: (v: boolean) => void }) {
  return (
    <div className="clb-qp"><ClubeCss />
      <input id="co-clube" type="checkbox" checked={marcado} onChange={(e) => onChange(e.target.checked)} />
      <div><label htmlFor="co-clube" style={{ fontWeight: 800, fontSize: 16, lineHeight: 1.35, display: "block" }}>Quero participar do {r.nome}</label>
        <span className="clb-d">A cada {num(r.meta)} pontos, {brl(r.valor)} de crédito.</span>
        <button type="button" className="clb-lk" style={{ display: "block" }} onClick={() => abrirClube()}>Ver como funciona e as regras</button></div>
    </div>
  );
}
export function UsarCredito({ r, usa, onChange, pontos, centavos, saldo, motivo }: { r: RegrasClube; usa: boolean; onChange: (v: boolean) => void; pontos: number; centavos: number; saldo: number; motivo: string }) {
  return (
    <div><ClubeCss /><p className="text-base font-bold" style={{ marginBottom: 8 }}>{r.nome}</p>
      {motivo ? <div className="clb-cr" style={{ display: "block" }}><b>Você tem {brl(Math.floor(saldo / r.meta) * r.valor)} de crédito</b><p className="clb-d">{motivo}</p></div> : (
        <button type="button" role="switch" aria-checked={usa} className="clb-cr" onClick={() => onChange(!usa)}>
          <span style={{ flex: 1 }}><b style={{ fontSize: 17 }}>Usar meu crédito de {brl(centavos)}</b><span className="clb-d" style={{ display: "block", marginTop: 3 }}>Você tem {num(saldo)} pontos. Usa {num(pontos)} agora.</span></span><span className="clb-sw" aria-hidden />
        </button>)}
    </div>
  );
}
export function RendePontos({ pontos, carencia, retirada }: { pontos: number; carencia: number; retirada: boolean }) {
  return <div className="clb-re"><ClubeCss /><span className="clb-ic"><Star size={21} aria-hidden /></span><div><b style={{ fontSize: 17 }}>Esta compra rende {num(pontos)} pontos</b><p style={{ fontSize: 14, color: "#cfcac0", marginTop: 3 }}>Liberam {carencia} dias depois da {retirada ? "retirada" : "entrega"}.</p></div></div>;
}
