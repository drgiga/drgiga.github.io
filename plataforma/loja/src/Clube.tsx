// Telas do clube de pontos (imagem aprovada em 23/12): "Meus pontos", comemoração e os blocos do checkout.
// O app.css publicado não é gerado de novo a cada versão, por isso o estilo vai junto daqui.
import { useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import { ArrowRight, Check, ChevronLeft, Gift, Wallet, ShoppingBag, UserPlus, X, Zap } from "lucide-react";
import { abrirClube, cadastrarNoClube, esquecerClube, guardarAniversario, sairDoClube, tokenClube, vistoClube, type RegrasClube } from "./shim/clube";
import { useClube } from "./shim/clube-react";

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
.clb-re{background:#111;color:#fff;border-radius:16px;padding:15px;display:flex;gap:13px;align-items:center}.clb-re .clb-ic{background:#fff;color:#111}
.clb-qp{display:flex;gap:12px;align-items:flex-start;border:1.5px solid #e3dfd6;border-radius:16px;padding:14px}.clb-qp input{width:24px;height:24px;flex:none;accent-color:#00a651;margin-top:1px}
.clb-fs{background:#111;color:#fff;position:relative;flex:1;display:flex;flex-direction:column;justify-content:center;text-align:center;padding:28px 26px;overflow:hidden}
.clb-ok{width:104px;height:104px;border-radius:50%;background:#d90429;margin:0 auto 26px;display:grid;place-items:center;animation:clb-pop .5s cubic-bezier(.2,1.5,.4,1) both}
.clb-cf{position:absolute;top:-20px;width:9px;height:15px;border-radius:2px;animation:clb-cai 2.6s linear both}
.clb-anv{display:flex;gap:8px;margin-top:10px}.clb-anv select{flex:1;min-width:0;min-height:48px;border:1.5px solid #e3dfd6;border-radius:12px;padding:0 10px;font-size:16px;background:#fff}
.clb-anv button{min-height:48px;border-radius:12px;background:#111;color:#fff;font-weight:800;padding:0 16px}
@media(min-width:900px){.clb-cx.g{max-width:980px;height:auto;max-height:94dvh}.g .clb-2{display:grid;grid-template-columns:1fr 1.1fr}.g .clb-h1{padding:36px 34px;display:flex;flex-direction:column;justify-content:center}.g .clb-h1 h2{font-size:42px;margin-bottom:26px}.g .clb-l{font-size:17px;gap:16px}.g .clb-l>*{padding-top:16px}.g .clb-rola{padding-bottom:0}.g .clb-f{padding:20px 26px 22px}}
.clb-h1{background:#111;color:#fff;padding:22px 20px 24px}.clb-h1 h2{font-size:29px;line-height:1.08;font-weight:900;font-stretch:90%;margin:0 0 16px;text-wrap:balance}
.clb-l{display:grid;gap:11px;font-size:15.5px;line-height:1.35}.clb-l>*{display:flex;justify-content:space-between;gap:14px;border-top:1px solid #333;padding-top:11px;text-align:left}.clb-l b{white-space:nowrap}
.clb-f{padding:20px}.clb-f h3{font-size:20px;font-weight:900;margin:0 0 14px}.clb-c{display:block;font-weight:700;font-size:15px;margin-bottom:13px}.clb-c em{font-style:normal;font-weight:500;color:#5f5b54}
.clb-c input{display:block;width:100%;height:50px;margin-top:6px;border:1.5px solid #cfcac0;border-radius:12px;padding:0 14px;font-size:16.5px;font-weight:500;background:#fff;color:#111}.clb-c input:focus{outline:2px solid #111;outline-offset:0;border-color:#111}.clb-c input[aria-invalid=true]{border-color:#d90429}
.clb-k{display:flex;gap:12px;font-size:15px;line-height:1.4;margin:4px 0 13px}.clb-k input{width:24px;height:24px;flex:none;accent-color:#00a651}.clb-k a,.clb-k button{font-weight:700;text-decoration:underline}
@keyframes clb-pop{from{transform:scale(0)}}@keyframes clb-cai{to{transform:translateY(105vh) rotate(700deg)}}
@media(prefers-reduced-motion:reduce){.clb-cf{display:none}.clb-ok{animation:none}.clb-bar i{transition:none}}
`;
const CSS_BANNER = `
.bcl{position:relative;display:block;width:100%;overflow:hidden;border-radius:20px;background:#d90429;color:#fff;text-align:left;isolation:isolate;container-type:inline-size;transition:transform .15s}.bcl:active{transform:scale(.985)}
.bcl:before,.bcl:after{content:"";position:absolute;z-index:-1;inset:0}.bcl:before{background:#111;clip-path:polygon(74% 0,100% 0,100% 100%,52% 100%)}.bcl:after{background:#8f0019;clip-path:polygon(74% 0,79% 0,60% 100%,52% 100%)}
.bcl-t{padding:22px 0 22px 20px;width:60%}.bcl-t h2{font-size:26px;line-height:1.02;font-weight:900;font-stretch:88%;letter-spacing:-.01em;margin:0;text-wrap:balance;overflow-wrap:break-word}.bcl-t p{font-size:15px;line-height:1.35;margin:9px 0 15px;font-weight:600}
.bcl-b{display:inline-flex;align-items:center;min-height:44px;padding:0 18px;border-radius:99px;background:#fff;color:#111;font-weight:900;font-size:14.5px;white-space:nowrap}
.bcl-c{position:absolute;right:-14px;top:50%;width:44%;transform:translateY(-50%) rotate(7deg);background:#fff;color:#111;border-radius:16px;padding:14px 14px 15px;box-shadow:0 14px 30px rgba(0,0,0,.4)}
.bcl-c small{display:block;font-size:12.5px;font-weight:700;color:#5f5b54}.bcl-c b{display:block;font-size:35px;font-weight:900;line-height:1.05;font-stretch:88%;margin:1px 0 9px;white-space:nowrap}.bcl-c b.l{font-size:25px;line-height:1.45}.bcl-c b.c{font-size:29px;line-height:1.25}
.bcl-c i{display:block;height:9px;border-radius:9px;background:#00a651;margin-bottom:7px}.bcl-c span{font-size:12.5px;font-weight:800}
@container (min-width:700px){.bcl-t{padding:40px 0 40px 48px;width:56%}.bcl-t h2{font-size:46px}.bcl-t p{font-size:19px;margin:12px 0 22px}.bcl-b{min-height:52px;padding:0 28px;font-size:17px}
.bcl-c{width:290px;right:9%;padding:24px 26px 26px;border-radius:22px}.bcl-c b{font-size:66px;margin:2px 0 14px}.bcl-c b.l{font-size:46px}.bcl-c b.c{font-size:58px}.bcl-c small,.bcl-c span{font-size:17px}.bcl-c i{height:14px;margin-bottom:10px}}
@media(prefers-reduced-motion:reduce){.bcl{transition:none}}
`;
/** Convite na página inicial. Some para quem já participa ou já se cadastrou neste aparelho; liga, desliga e muda a frase no painel. */
/** O convite do clube aparece neste aparelho? (some para quem já participa) */
export function useConviteClube() {
  const { regras: r, conta, pediu } = useClube();
  return !!r?.banner?.ativo && !conta && !pediu && !tokenClube();
}
export function BannerClube({ className = "" }: { className?: string }) {
  const { regras: r } = useClube(), mostrar = useConviteClube();
  if (!mostrar || !r?.banner) return null;
  const numeros = r.banner.numeros; // sem números, o convite fala só do benefício (Fernando, 28/12); a conta fica no cadastro e nas regras
  const v = !numeros ? "Crédito" : r.valor % 100 ? brl(r.valor) : `R$ ${num(r.valor / 100)}`;
  return (
    <button type="button" className={`bcl ${className}`} onClick={() => abrirClube()}><style>{CSS_BANNER}</style>
      <div className="bcl-t"><h2>{r.banner.titulo}</h2><p>Entre no {r.nome}.<br />É grátis.</p><span className="bcl-b">Quero participar</span></div>
      <div className="bcl-c" aria-hidden><small>{numeros ? `${num(r.meta)} pontos` : "Junte pontos"}</small><b className={!numeros ? "c" : v.length > 5 ? "l" : ""}>{v}</b><i /><span>{numeros ? "de crédito na loja" : "para usar na loja"}</span></div>
    </button>
  );
}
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
    <>A participação é grátis. Os dados do cadastro servem para reconhecer você, somar os pontos e dar o presente de aniversário; só a loja vê. Você pode sair quando quiser, e os pontos são apagados.</>,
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

export type Mascaras = { fone: (v: string) => string; cpf: (v: string) => string; cpfOk: (v: string) => boolean };
const dataMascara = (v: string) => { const d = v.replace(/\D/g, "").slice(0, 8); return [d.slice(0, 2), d.slice(2, 4), d.slice(4)].filter(Boolean).join("/"); };

/** Página do clube para quem ainda não entrou: quanto vale e o cadastro (imagem aprovada em 23/12). Nada digitado fica no aparelho. */
function Cadastro({ r, m, dobro, pedir, onRegras, onDobro }: { r: RegrasClube; m: Mascaras; dobro: boolean; pedir: string | null; onRegras: () => void; onDobro: () => void }) {
  const [d, setD] = useState({ nome: "", telefone: "", cpf: "", nascimento: "", email: "" }), [regras, setRegras] = useState(false), [promo, setPromo] = useState(false);
  const [erro, setErro] = useState<{ campo?: string; t: string } | null>(null), [indo, setIndo] = useState(false), form = useRef<HTMLFormElement>(null);
  const falhou = (t: string, campo?: string) => { setErro({ t, campo }); if (campo) form.current?.querySelector<HTMLInputElement>(`[name=clb-${campo}]`)?.focus(); };
  const enviar = async (e: FormEvent) => {
    e.preventDefault(); if (indo) return;
    if (d.nome.trim().length < 3) return falhou("Escreva seu nome.", "nome");
    if (d.telefone.replace(/\D/g, "").length < 10) return falhou("Confira o WhatsApp, com DDD.", "telefone");
    if (!m.cpfOk(d.cpf)) return falhou("Esse CPF não confere. Digite de novo.", "cpf");
    if (d.nascimento.length < 10) return falhou("Confira a data de nascimento: dia, mês e ano.", "nascimento");
    if (!regras) return falhou("Para entrar, aceite as regras do clube.", "regras");
    setIndo(true); setErro(null);
    try { await cadastrarNoClube({ ...d, regras, promo }); } catch (x: any) { falhou(x instanceof TypeError ? "Sem conexão agora. Tente de novo." : x.message, x.campo); }
    setIndo(false);
  };
  const campo = (k: keyof typeof d, rotulo: ReactNode, p: Record<string, unknown>, f: (v: string) => string = (v) => v) => (
    <label className="clb-c">{rotulo}<input name={`clb-${k}`} value={d[k]} aria-invalid={erro?.campo === k} aria-describedby={erro?.campo === k ? "clb-erro" : undefined} onChange={(e) => { setD({ ...d, [k]: f(e.target.value) }); setErro(null); }} {...p} /></label>
  );
  const e = r.extras;
  return (
    <div className="clb-2">
      <div className="clb-h1"><h2>{r.banner?.titulo ?? "Suas compras viram crédito"}</h2>
        <div className="clb-l">
          <div><span>R$ 1,00 em produtos</span><b>1 ponto</b></div>
          <div><span>{num(r.meta)} pontos</span><b>{brl(r.valor)} de crédito</b></div>
          {!!e?.entrada && <div><span>Entrar no clube, liberados depois da primeira compra</span><b>+ {num(e.entrada)}</b></div>}
          {!!e?.aniversario && <div><span>No seu aniversário</span><b>+ {num(e.aniversario)}</b></div>}
          {!!e?.indicacao && <div><span>Indicar um amigo</span><b>+ {num(e.indicacao)}</b></div>}
          {dobro && <button type="button" onClick={onDobro}><span style={{ textDecoration: "underline" }}>Produtos com pontos em dobro</span><b>2x</b></button>}
        </div>
      </div>
      <form ref={form} className="clb-f" onSubmit={(x) => void enviar(x)} noValidate>
        <h3>Faça seu cadastro</h3>
        {campo("nome", "Nome completo", { autoComplete: "name", maxLength: 80 })}
        {campo("telefone", "WhatsApp", { type: "tel", inputMode: "tel", autoComplete: "tel-national", placeholder: "(00) 00000-0000" }, m.fone)}
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
          {campo("cpf", "CPF", { inputMode: "numeric", autoComplete: "off", placeholder: "000.000.000-00" }, m.cpf)}
          {campo("nascimento", "Nascimento", { inputMode: "numeric", autoComplete: "bday", placeholder: "dd/mm/aaaa" }, dataMascara)}
        </div>
        {campo("email", <>E-mail <em>(opcional)</em></>, { type: "email", autoComplete: "email", maxLength: 120 })}
        <div className="clb-k"><input id="clb-regras" name="clb-regras" type="checkbox" checked={regras} aria-invalid={erro?.campo === "regras"} onChange={(x) => { setRegras(x.target.checked); setErro(null); }} />
          <span><label htmlFor="clb-regras">Li e aceito as </label><button type="button" onClick={onRegras}>regras do clube</button>{r.politica && <> e a <a href={r.politica} target="_blank" rel="noopener">política de privacidade</a></>}.</span></div>
        <div className="clb-k"><input id="clb-promo" type="checkbox" checked={promo} onChange={(x) => setPromo(x.target.checked)} /><label htmlFor="clb-promo">Quero receber promoções no WhatsApp <span style={{ color: "#5f5b54" }}>(opcional)</span>.</label></div>
        {erro && <p id="clb-erro" role="alert" className="clb-er" style={{ marginBottom: 12 }}>{erro.t}</p>}
        <button type="submit" className="clb-bt" disabled={indo}>{indo ? "Enviando…" : "Entrar no clube"}</button>
        <p className="clb-d" style={{ marginTop: 12 }}>O CPF serve para somar os pontos também nas compras na loja. Só a loja vê seus dados.</p>
        {pedir && <a className="clb-lk" style={{ display: "grid", placeItems: "center" }} href={pedir}>Já participo: ver meus pontos</a>}
      </form>
    </div>
  );
}
/** Depois do cadastro. A frase vale também para quem já tinha cadastro: não dá para saber por aqui se tinha. */
function Recebido({ r, erro, pedir, onVer }: { r: RegrasClube; erro: string; pedir: string | null; onVer: () => void }) {
  const n = r.extras?.entrada ?? 0;
  return (
    <div className="clb-fs"><div style={{ position: "relative" }} role="status">
      {erro && <p className="clb-er" style={{ marginBottom: 20 }}>{erro}</p>}
      <div className="clb-ok" style={{ width: 92, height: 92, marginBottom: 22 }}><Check size={50} strokeWidth={3} aria-hidden /></div>
      <p style={{ fontSize: 20, fontWeight: 800, marginBottom: 14 }}>Cadastro recebido!</p>
      {n > 0 && <p className="clb-n" style={{ fontSize: 64 }}>{num(n)}</p>}
      <p style={{ fontSize: 18, lineHeight: 1.45, margin: "8px 0 28px", textWrap: "balance" }}>{n > 0 ? "pontos de boas-vindas, liberados depois da sua primeira compra" : "Compre com este WhatsApp para juntar pontos."}</p>
      <button type="button" className="clb-bt" onClick={onVer}>Ver produtos</button>
      {pedir && <a className="clb-lk" style={{ display: "grid", placeItems: "center", marginTop: 6 }} href={pedir}>Pedir o link dos meus pontos</a>}
    </div></div>
  );
}

/** `whats` monta o link do WhatsApp da loja (mesma aba, como no resto do site). */
export function ClubeSheet({ mascaras, whats, nomeDoSku, onComprar, onDobro }: { mascaras: Mascaras; whats: (texto: string) => string | null; nomeDoSku: (sku: string) => string | null; onComprar: () => void; onDobro: (sku: string) => void }) {
  const { regras: r, conta: c, erro, pediu, soRegras } = useClube();
  const [tela, setTela] = useState<"inicio" | "regras" | "dobro">(soRegras ? "regras" : "inicio");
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
      <div className={`clb-cx${r && !c && !pediu && tela === "inicio" ? " g" : ""}`}>
        <div className="clb-top">
          {tela !== "inicio" && !soRegras && <button type="button" className="clb-x" aria-label="Voltar" onClick={() => setTela("inicio")}><ChevronLeft size={22} aria-hidden /></button>}
          <span style={{ flex: 1 }}>{titulo}</span>
          <button type="button" className="clb-x" aria-label="Fechar" onClick={fechar}><X size={21} aria-hidden /></button>
        </div>
        {!r ? (
          <div className="clb-in"><p className="clb-er">{erro || "O clube não está aberto agora."}</p></div>
        ) : null}
        {r && !c && !pediu && <div className="clb-rola" hidden={tela !== "inicio"}>{erro && <div className="clb-in" style={{ paddingBottom: 14 }}><p role="alert" className="clb-er">{erro}</p></div>}<Cadastro r={r} m={mascaras} dobro={dobro.length > 0} pedir={pedir} onRegras={() => setTela("regras")} onDobro={() => setTela("dobro")} /></div>}
        {!r ? null : tela === "regras" ? <div className="clb-rola"><Regulamento r={r} /></div>
        : tela === "dobro" ? (
          <div className="clb-rola"><div className="clb-in">{dobro.map((x) => <button key={x.s} type="button" className="clb-it" onClick={() => onDobro(x.s)}><span className="clb-ic"><Zap size={21} aria-hidden /></span><b>{x.n}</b><span className="p">2x</span></button>)}</div></div>
        ) : c?.comemora ? (
          <Comemora nome={c.nome} centavos={c.comemora.centavos} saldo={c.saldo} r={r} onFim={() => { void vistoClube(c.comemora!.ate); onComprar(); }} />
        ) : !c ? (pediu ? <Recebido r={r} erro={erro} pedir={pedir} onVer={onComprar} /> : null) : (
          <div className="clb-rola">
            <div className="clb-hero">
              <p style={{ fontSize: 15, color: "#cfcac0", marginBottom: 6 }}>{c.nome}, você tem</p>
              <p style={{ display: "flex", alignItems: "flex-end", gap: 10 }}><span className="clb-n">{num(c.saldo)}</span><span style={{ fontSize: 20, fontWeight: 700, paddingBottom: 6 }}>{c.saldo === 1 ? "ponto" : "pontos"}</span></p>
              <p style={{ margin: "12px 0 18px", fontSize: 19, fontWeight: 800 }}>{c.credito > 0 ? `${brl(c.credito)} de crédito para usar` : `Junte ${num(r.meta)} e ganhe ${brl(r.valor)}`}</p>
              <div className="clb-bar" role="progressbar" aria-valuemin={0} aria-valuemax={r.meta} aria-valuenow={r.meta - c.falta} aria-label="Quanto falta para o próximo crédito"><i style={{ width: `${((r.meta - c.falta) / r.meta) * 100}%` }} /></div>
              <p style={{ display: "flex", justifyContent: "space-between", gap: 10, marginTop: 10, fontSize: 15 }}><span>Faltam <b>{num(c.falta)} pontos</b></span><b>+ {brl(r.valor)}</b></p>
              {(c.aCaminho > 0 || c.vence) && <p style={{ marginTop: 14, fontSize: 14, color: "#cfcac0", lineHeight: 1.5 }}>{c.aCaminho > 0 && <>Mais {num(c.aCaminho)} a caminho, esperando a entrega e o prazo de {r.carencia} dias. </>}{c.vence && <>Seus pontos valem até {dia(c.vence)}; uma compra nova renova tudo.</>}</p>}
            </div>
            <div className="clb-in">
              <h3 className="clb-h">Ganhe mais pontos</h3>
              <div className="clb-it"><span className="clb-ic"><ShoppingBag size={21} aria-hidden /></span><div><b>Comprar na loja ou no site</b><span className="clb-d">R$ 1,00 vale 1 ponto</span></div></div>
              {r.dobro.dias.length > 0 && <div className="clb-it"><span className="clb-ic"><Zap size={21} aria-hidden /></span><div><b>Dia de pontos em dobro</b><span className="clb-d">{r.dobro.dias.map((d) => ["Domingo", "Segunda", "Terça", "Quarta", "Quinta", "Sexta", "Sábado"][d]).join(", ")}</span></div><span className="p">2x</span></div>}
              {dobro.length > 0 && <button type="button" className="clb-it" onClick={() => setTela("dobro")}><span className="clb-ic"><Zap size={21} aria-hidden /></span><div><b>Produtos com pontos em dobro</b><span className="clb-d">Toque para ver quais são</span></div><span className="p">2x</span></button>}
              {!!r.extras?.indicacao && <button type="button" className="clb-it" onClick={() => void convidar()}><span className="clb-ic"><UserPlus size={21} aria-hidden /></span><div><b>Indicar um amigo</b><span className="clb-d">{copiado ? "Link copiado. Agora é só mandar" : "Toque para mandar seu link"}</span></div><span className="p">+ {num(r.extras.indicacao)}</span></button>}
              {!!r.extras?.aniversario && (!c.aniversario ? <Aniversario pontos={r.extras.aniversario} /> : <div className="clb-it"><span className="clb-ic"><Gift size={21} aria-hidden /></span><div><b>Seu aniversário</b><span className="clb-d">Uma vez por ano</span></div><span className="p">+ {num(r.extras.aniversario)}</span></div>)}
            </div>
            {c.extrato.length > 0 && (
              <div className="clb-in"><h3 className="clb-h">Seus pontos até aqui</h3>
                {c.extrato.map((x, i) => <div key={i} className="clb-it"><div><b>{x.nota || NOMES[x.tipo] || "Pontos"}</b><span className="clb-d">{dia(x.dia)}{x.libera ? ` · libera em ${dia(x.libera)}` : ""}</span></div><span className="p" style={{ color: x.pontos > 0 ? "#0b7f42" : "#5f5b54" }}>{x.pontos > 0 ? "+ " : "- "}{num(Math.abs(x.pontos))}</span></div>)}
              </div>
            )}
            <div className="clb-in" style={{ display: "grid" }}>
              <button type="button" className="clb-lk" onClick={() => setTela("regras")}>Ver as regras do clube</button>
              {tokenClube() && <button type="button" className="clb-lk" onClick={esquecerClube}>Esquecer meus pontos neste aparelho</button>}
              {!sair && <button type="button" className="clb-lk" style={{ color: "#5f5b54" }} onClick={() => setSair(true)}>Sair do clube</button>}
              {sair && <div className="clb-er" role="alert">Ao sair, seus {num(Math.max(0, c.saldo) + c.aCaminho)} pontos são apagados e não voltam. {falha}<div style={{ display: "flex", gap: 18 }}><button type="button" className="clb-lk" onClick={() => void sairDoClube().catch((e) => setFalha(e.message))}>Apagar e sair</button><button type="button" className="clb-lk" onClick={() => setSair(false)}>Continuar no clube</button></div></div>}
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
        <button type="button" className="clb-lk" style={{ display: "block" }} onClick={() => abrirClube(true, true)}>Ver como funciona e as regras</button></div>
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
const valorPontos = (r: RegrasClube, pontos: number) => brl(Math.floor((pontos * r.valor) / r.meta)); // o mesmo valor no carrinho e no pagamento
const pts = (n: number) => `${num(n)} ${n === 1 ? "ponto" : "pontos"}`;
export function RendePontos({ r, pontos, retirada }: { r: RegrasClube; pontos: number; retirada: boolean }) {
  return <div className="clb-re"><ClubeCss /><span className="clb-ic"><Wallet size={21} aria-hidden /></span><div><b style={{ fontSize: 17 }}>Esta compra rende {pts(pontos)}, que valem {valorPontos(r, pontos)}</b><p style={{ fontSize: 14, color: "#cfcac0", marginTop: 3 }}>A cada {num(r.meta)} pontos, {brl(r.valor)} de crédito. Liberam {r.carencia} dias depois da {retirada ? "retirada" : "entrega"}.</p></div></div>;
}
/** Linha do carrinho, logo antes de "Finalizar compra": quanto a compra devolve (ideia do Fernando, vista na Growth em 28/12). Tocar abre as regras. */
export function RendeCarrinho({ r, pontos }: { r: RegrasClube; pontos: number }) {
  return (
    <button type="button" onClick={() => abrirClube(true, true)} style={{ display: "flex", width: "100%", minHeight: 44, alignItems: "center", justifyContent: "center", gap: 9, marginBottom: 6, textAlign: "left", lineHeight: 1.3 }}>
      <span aria-hidden style={{ width: 26, height: 26, flex: "none", borderRadius: "50%", background: "#111", color: "#fff", display: "grid", placeItems: "center" }}><Wallet size={15} /></span>
      <span><span style={{ display: "block", fontSize: 14 }}>Ganhe até <b>{valorPontos(r, pontos)}</b> de volta nesta compra</span>
        <span style={{ display: "block", fontSize: 12, color: "#5f5b54" }}>{pts(pontos)} no {r.nome}. A cada {num(r.meta)}, {brl(r.valor)}</span></span>
    </button>
  );
}
