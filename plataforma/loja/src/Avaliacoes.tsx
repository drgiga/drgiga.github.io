// Avaliações de clientes (27/12/2026, desenho aprovado pelo Fernando): a página de avaliar (/avaliar/?c=...), a seção da
// página do produto e a faixa da página inicial. Só quem comprou avalia, pelo link do pedido, e nada aparece antes de a
// loja aprovar no painel (Clientes > Avaliações, onde ficam também os ajustes).
import { useEffect, useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Check, Package, Plus, Star, X } from "lucide-react";
import { type Product, productImage, type Settings, useBackLayer } from "./comum";
import { PATH_ROUTES, Stars } from "./cartao";
import {
  type Avaliacao, avaliacoesDoProduto, enviarAvaliacao, esquecerLinkAvaliar, fotoDaAvaliacao, guardarLinkAvaliar, type ItemAvaliar, pedidoParaAvaliar, resumoAvaliacoes,
} from "./shim/avaliacoes";

const MAX_FOTOS = 3; // o servidor confere de novo (avaliacoes.ts)
const MAX_FOTO = 390_000; // letras em base64
const PALAVRAS = ["", "Não gostei", "Fraco", "Razoável", "Gostei", "Amei"];
const virgula = (n: number) => n.toLocaleString("pt-BR", { minimumFractionDigits: 1, maximumFractionDigits: 1 });
const semMarca = (n: string) => n.split(" / ")[0].trim();
export const linkAvaliar = (c: string) => (PATH_ROUTES ? `/avaliar/?c=${c}` : `?c=${c}#avaliar`);

function Confirmada() {
  return (
    <span className="inline-flex items-center gap-1 text-xs font-bold text-[#0b7a3e]">
      <Check size={13} strokeWidth={3.2} aria-hidden /> Compra confirmada
    </span>
  );
}

function FotoGrande({ src, onClose }: { src: string; onClose: () => void }) {
  useBackLayer(() => {
    onClose();
    return false;
  });
  useEffect(() => {
    const tecla = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", tecla);
    return () => window.removeEventListener("keydown", tecla);
  }, [onClose]);
  return (
    <div role="dialog" aria-modal="true" aria-label="Foto da avaliação" onClick={onClose} className="fixed inset-0 z-[120] flex items-center justify-center bg-black/85 p-4">
      <img src={src} alt="Foto enviada pelo cliente" className="max-h-full max-w-full rounded-2xl object-contain" />
      <button type="button" autoFocus aria-label="Fechar foto" className="absolute right-4 top-4 flex h-11 w-11 items-center justify-center rounded-full bg-white text-black">
        <X size={20} aria-hidden />
      </button>
    </div>
  );
}

/* ------------------------------ Página do produto ------------------------------ */

function UmaAvaliacao({ a, loja, onFoto }: { a: Avaliacao; loja: string; onFoto: (src: string) => void }) {
  return (
    <li className="py-4">
      <p className="flex items-center justify-between gap-3">
        <Stars rating={a.nota} size={16} />
        <span className="text-xs text-[var(--dim)]">{new Date(a.em).toLocaleDateString("pt-BR")}</span>
      </p>
      <p className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-0.5">
        <strong className="text-[14.5px]">{a.nome}</strong> <Confirmada />
      </p>
      {a.sabor && <p className="mt-0.5 text-[12.5px] text-[var(--dim)]">Sabor: {a.sabor}</p>}
      {a.texto && <p className="mt-2 whitespace-pre-line text-[15px] leading-relaxed [overflow-wrap:anywhere]">{a.texto}</p>}
      {a.fotos.length > 0 && (
        <div className="mt-2.5 flex flex-wrap gap-2">
          {a.fotos.map((f) => (
            <button key={f} type="button" aria-label="Ampliar foto" onClick={() => onFoto(fotoDaAvaliacao(f))} className="h-[84px] w-[84px] overflow-hidden rounded-xl bg-[#f1eee9]">
              <img src={fotoDaAvaliacao(f)} alt="" loading="lazy" className="h-full w-full object-cover" />
            </button>
          ))}
        </div>
      )}
      {a.resposta && (
        <div className="mt-3 rounded-2xl bg-[#f6f4f0] px-3.5 py-3 text-sm leading-snug">
          <strong className="text-[13px]">Resposta da {loja}</strong>
          <p className="mt-0.5 whitespace-pre-line [overflow-wrap:anywhere]">{a.resposta}</p>
        </div>
      )}
    </li>
  );
}

export function ProductReviews({ product, settings }: { product: Product; settings: Settings }) {
  const resumo = useQuery({ queryKey: ["avaliacoes"], queryFn: resumoAvaliacoes, staleTime: Infinity });
  const tem = resumo.data?.produto ? (resumo.data.notas[product.id]?.[0] ?? 0) : 0;
  const lista = useQuery({ queryKey: ["avaliacoes", product.id], queryFn: () => avaliacoesDoProduto(product.id), enabled: tem > 0, staleTime: 60_000, retry: 1 });
  const [todas, setTodas] = useState(false);
  const [foto, setFoto] = useState<string | null>(null);
  if (!resumo.data?.produto) return null;
  const loja = (settings as Settings & { storeName?: string }).storeName || "loja";
  const notas = lista.data?.notas ?? [0, 0, 0, 0, 0];
  const total = notas.reduce((s, n) => s + n, 0);
  const media = total ? notas.reduce((s, n, i) => s + n * (i + 1), 0) / total : 0;
  const itens = lista.data?.itens ?? [];
  return (
    <section aria-label="Avaliações de clientes" className="mt-12 max-w-3xl">
      <h2 className="font-display text-lg font-extrabold uppercase">Avaliações de clientes</h2>
      {tem === 0 ? (
        <p className="mt-2 rounded-2xl bg-[var(--space-surface-alt)] px-4 py-3.5 text-sm font-medium">
          Ainda sem avaliações. Só quem comprou avalia, pelo link que a loja manda depois da entrega.
        </p>
      ) : lista.isError ? (
        <p className="mt-2 text-sm text-[var(--dim)]">Não deu para carregar as avaliações agora.</p>
      ) : !total ? (
        <p className="mt-2 text-sm text-[var(--dim)]">Carregando avaliações…</p>
      ) : (
        <>
          <div className="mb-4 mt-3 flex items-center gap-5">
            <div className="shrink-0 text-center">
              <p className="font-display text-[46px] font-black leading-none">{virgula(media)}</p>
              <Stars rating={media} />
              <p className="mt-0.5 text-[12.5px] text-[var(--dim)]">
                {total} {total === 1 ? "avaliação" : "avaliações"}
              </p>
            </div>
            <ul className="grid flex-1 gap-1">
              {[5, 4, 3, 2, 1].map((n) => (
                <li key={n} aria-label={`${n} ${n === 1 ? "estrela" : "estrelas"}: ${notas[n - 1]}`} className="flex items-center gap-2 text-[12.5px] font-semibold">
                  <span className="w-2">{n}</span>
                  <span className="h-[7px] flex-1 overflow-hidden rounded-full bg-[#eee]">
                    <span className="block h-full rounded-full bg-[#f5a623]" style={{ width: `${(notas[n - 1] / total) * 100}%` }} />
                  </span>
                  <span className="min-w-3 text-right text-[var(--dim)]">{notas[n - 1]}</span>
                </li>
              ))}
            </ul>
          </div>
          <ul className="flex flex-col divide-y divide-[var(--border)] border-t border-[var(--border)]">
            {(todas ? itens : itens.slice(0, 3)).map((a) => (
              <UmaAvaliacao key={a.id} a={a} loja={loja} onFoto={setFoto} />
            ))}
          </ul>
          {!todas && itens.length > 3 && (
            <button type="button" onClick={() => setTodas(true)} className="min-h-12 w-full rounded-full border-2 border-black font-display text-[13px] font-extrabold uppercase active:scale-[0.99]">
              Ver as {itens.length} avaliações
            </button>
          )}
        </>
      )}
      {foto && <FotoGrande src={foto} onClose={() => setFoto(null)} />}
    </section>
  );
}

/* ------------------------------ Página inicial ------------------------------ */

export function AvaliacoesInicio({ products, onOpenProduct }: { products: Product[]; onOpenProduct: (p: Product) => void }) {
  const resumo = useQuery({ queryKey: ["avaliacoes"], queryFn: resumoAvaliacoes, staleTime: Infinity });
  const r = resumo.data;
  if (!r?.inicio) return null;
  const cartoes = r.destaques.flatMap((a) => {
    const p = products.find((x) => x.id === a.p);
    return p ? [{ a, p }] : [];
  });
  if (!cartoes.length) return null;
  return (
    <section aria-label={r.titulo} className="mt-12 sm:mt-16">
      <h2 className="font-display text-[22px] font-black leading-tight tracking-tight">{r.titulo}</h2>
      <p className="text-[13px] text-[var(--dim)]">Só avaliações de compras confirmadas</p>
      <div className="no-scrollbar -mx-4 mt-3 flex snap-x gap-3 overflow-x-auto scroll-px-4 px-4 pb-1">
        {cartoes.map(({ a, p }) => {
          const img = productImage(p);
          return (
            <button key={a.id} type="button" onClick={() => onOpenProduct(p)} aria-label={`${a.nome} avaliou ${semMarca(p.name)} com ${a.nota} estrelas. Ver produto`} className="flex w-[248px] shrink-0 snap-start flex-col overflow-hidden rounded-[20px] border border-[var(--border)] bg-white text-left">
              <span className="flex h-32 w-full items-center justify-center bg-[#f6f4f0]">
                {a.fotos.length ? (
                  <img src={fotoDaAvaliacao(a.fotos[0])} alt="" loading="lazy" className="h-full w-full object-cover" />
                ) : img ? (
                  <img src={img} alt="" loading="lazy" className="h-[116px] object-contain mix-blend-multiply" />
                ) : (
                  <Package size={28} aria-hidden />
                )}
              </span>
              <span className="flex w-full flex-1 flex-col p-3.5">
                <Stars rating={a.nota} size={16} />
                <span className="mb-2 mt-1.5 line-clamp-3 min-h-10 text-[14.5px] leading-snug [overflow-wrap:anywhere]">{a.texto}</span>
                <span className="mt-auto flex flex-wrap items-center gap-x-2 text-[13.5px] font-bold">
                  {a.nome} <Confirmada />
                </span>
                <span className="mt-0.5 w-full truncate text-xs text-[var(--dim)]">{semMarca(p.name)}</span>
              </span>
            </button>
          );
        })}
      </div>
    </section>
  );
}

/* ------------------------------ Página de avaliar ------------------------------ */

/** Foto do celular tem 3 a 10 MB: diminui aqui mesmo. Redesenhar também tira a localização que vai escondida na foto. */
async function diminuir(arquivo: File): Promise<string> {
  const url = URL.createObjectURL(arquivo);
  try {
    const img = await new Promise<HTMLImageElement>((ok, ruim) => {
      const i = new Image();
      i.onload = () => ok(i);
      i.onerror = () => ruim(new Error("Não consegui ler essa foto. Tente outra."));
      i.src = url;
    });
    for (const lado of [1280, 1000, 760]) {
      const k = Math.min(1, lado / Math.max(img.naturalWidth, img.naturalHeight));
      const c = document.createElement("canvas");
      c.width = Math.max(1, Math.round(img.naturalWidth * k));
      c.height = Math.max(1, Math.round(img.naturalHeight * k));
      const x = c.getContext("2d");
      if (!x) break;
      x.fillStyle = "#fff";
      x.fillRect(0, 0, c.width, c.height);
      x.drawImage(img, 0, 0, c.width, c.height);
      for (const q of [0.82, 0.68, 0.5]) {
        const d = c.toDataURL("image/jpeg", q);
        if (d.startsWith("data:image/jpeg") && d.length < MAX_FOTO) return d;
      }
    }
    throw new Error("Não consegui preparar essa foto. Tente outra.");
  } finally {
    URL.revokeObjectURL(url);
  }
}

function Aviso({ titulo, texto, children }: { titulo: string; texto: string; children?: React.ReactNode }) {
  return (
    <div className="mt-2 rounded-[22px] border border-[var(--border)] bg-white p-6 text-center">
      <h1 className="font-display text-[22px] font-black leading-tight">{titulo}</h1>
      <p className="mt-2 text-[15px] leading-snug text-[var(--dim)]">{texto}</p>
      {children}
    </div>
  );
}
const BOTAO = "flex min-h-[52px] w-full items-center justify-center rounded-full bg-black px-6 font-display text-sm font-extrabold uppercase text-white active:scale-[0.99] disabled:opacity-60";

export function Avaliar({ products, onBack }: { products: Product[]; onBack: () => void }) {
  const [c] = useState(() => new URLSearchParams(window.location.search).get("c") ?? "");
  const pedido = useQuery({ queryKey: ["avaliar", c], queryFn: () => pedidoParaAvaliar(c), enabled: !!c, retry: false, staleTime: Infinity });
  const [feitas, setFeitas] = useState<ReadonlySet<number>>(new Set());
  const [puladas, setPuladas] = useState<ReadonlySet<number>>(new Set());
  const [cupom, setCupom] = useState("");
  const [copiado, setCopiado] = useState(false);
  const d = pedido.data;
  useEffect(() => {
    if (d?.itens.some((i) => !i.feita)) guardarLinkAvaliar(c);
    if (d?.cupom) setCupom(d.cupom);
  }, [d, c]);
  const abertos = d?.itens.filter((i) => !i.feita && !feitas.has(i.produtoId)) ?? [];
  const item = abertos.find((i) => !puladas.has(i.produtoId));
  useEffect(() => {
    if (d && !abertos.length) esquecerLinkAvaliar(c);
  }, [d, abertos.length, c]);
  const voltar = (
    <button type="button" onClick={onBack} className={`${BOTAO} mt-5`}>
      Ir para a loja
    </button>
  );
  const erro = pedido.error as (Error & { status?: number }) | null;
  return (
    <main className="mx-auto w-full max-w-[480px] px-4 pb-44 pt-4">
      {!c || erro?.status === 404 ? (
        <Aviso titulo="Link não encontrado" texto="Confira se o link veio inteiro. Se precisar, peça outro para a loja.">{voltar}</Aviso>
      ) : erro ? (
        <Aviso titulo="Não abriu agora" texto={erro.message}>
          <button type="button" onClick={() => void pedido.refetch()} disabled={pedido.isFetching} className={`${BOTAO} mt-5`}>Tentar de novo</button>
        </Aviso>
      ) : !d ? (
        <p role="status" className="py-16 text-center text-sm text-[var(--dim)]">Abrindo seu pedido…</p>
      ) : !d.chegou ? (
        <Aviso titulo="Ainda não chegou" texto={`O pedido #${d.numero} ainda não consta como entregue. Volte neste link quando ele chegar.`}>{voltar}</Aviso>
      ) : !item ? (
        <Aviso titulo={feitas.size ? `Obrigado, ${d.nome}!` : abertos.length ? "Tudo bem!" : "Você já avaliou"} texto={feitas.size ? "Sua avaliação aparece na loja depois que a equipe conferir." : abertos.length ? "Este link continua valendo para quando você quiser avaliar." : `Já recebemos sua opinião sobre o pedido #${d.numero}. Obrigado!`}>
          {cupom && (
            <div className="mt-5 rounded-2xl border-2 border-dashed border-[var(--accent)] p-4">
              <p className="text-sm font-semibold">Seu cupom de agradecimento</p>
              <p className="mt-1 font-display text-2xl font-black tracking-wide">{cupom}</p>
              <button type="button" onClick={() => void navigator.clipboard?.writeText(cupom).then(() => setCopiado(true), () => {})} className="mt-2 min-h-11 px-4 text-sm font-bold text-[var(--accent)] underline">
                {copiado ? "Copiado" : "Copiar cupom"}
              </button>
            </div>
          )}
          {voltar}
        </Aviso>
      ) : (
        <>
          <h1 className="font-display text-[24px] font-black leading-tight">Como foi sua compra?</h1>
          <p className="mb-3.5 mt-1 text-sm text-[var(--dim)]">
            Pedido #{d.numero}
            {d.itens.length > 1 && ` · ${d.itens.indexOf(item) + 1} de ${d.itens.length} produtos`}
          </p>
          <FormularioAvaliar
            key={item.produtoId}
            c={c}
            item={item}
            produto={products.find((p) => p.id === item.produtoId) ?? null}
            assina={d.assina}
            aceitaFoto={d.foto}
            onFeita={(cup) => {
              if (cup) setCupom(cup);
              setFeitas((v) => new Set(v).add(item.produtoId));
              window.scrollTo(0, 0);
            }}
            onPular={d.itens.length > 1 ? () => { setPuladas((v) => new Set(v).add(item.produtoId)); window.scrollTo(0, 0); } : undefined}
          />
        </>
      )}
    </main>
  );
}

function FormularioAvaliar({ c, item, produto, assina, aceitaFoto, onFeita, onPular }: {
  c: string; item: ItemAvaliar; produto: Product | null; assina: string; aceitaFoto: boolean; onFeita: (cupom: string) => void; onPular?: () => void;
}) {
  const [nota, setNota] = useState(0);
  const [texto, setTexto] = useState("");
  const [fotos, setFotos] = useState<string[]>([]);
  const [ocupado, setOcupado] = useState<"" | "foto" | "envio">("");
  const [erro, setErro] = useState("");
  const campo = useRef<HTMLInputElement | null>(null);
  const img = produto ? productImage(produto) : null;
  const escolher = async (lista: FileList | null) => {
    if (!lista?.length) return;
    setErro("");
    setOcupado("foto");
    const novas: string[] = [];
    try {
      for (const f of [...lista].slice(0, MAX_FOTOS - fotos.length)) novas.push(await diminuir(f));
      if (lista.length > MAX_FOTOS - fotos.length) setErro(`Cabem até ${MAX_FOTOS} fotos.`);
    } catch (e) {
      setErro((e as Error).message);
    }
    setFotos((v) => [...v, ...novas].slice(0, MAX_FOTOS));
    setOcupado("");
    if (campo.current) campo.current.value = "";
  };
  const enviar = async (e: React.FormEvent) => {
    e.preventDefault();
    if (ocupado) return;
    if (!nota) return setErro("Toque nas estrelas para dar sua nota.");
    setErro("");
    setOcupado("envio");
    try {
      onFeita((await enviarAvaliacao(c, { produtoId: item.produtoId, nota, comentario: texto.trim(), fotos })).cupom);
    } catch (err) {
      const x = err as Error & { status?: number };
      if (x.status === 409 && /já avaliou/i.test(x.message)) onFeita(""); // a internet caiu na volta, mas a primeira já tinha chegado
      else {
        setErro(x.message);
        setOcupado("");
      }
    }
  };
  return (
    <form onSubmit={enviar} className="rounded-[22px] border border-[var(--border)] bg-white p-4">
      <div className="flex items-center gap-3">
        <span className="flex h-[62px] w-[62px] shrink-0 items-center justify-center overflow-hidden rounded-xl border border-[#eee]">
          {img ? <img src={img} alt="" className="h-full w-full object-contain" /> : <Package size={22} aria-hidden />}
        </span>
        <p className="min-w-0 text-[15px] font-bold leading-tight">
          {semMarca(produto?.name ?? item.nome)}
          {item.sabor && <span className="mt-0.5 block text-[13px] font-medium text-[var(--dim)]">{item.sabor}</span>}
        </p>
      </div>
      <div className="mt-3 flex items-center justify-between gap-2">
        <div role="radiogroup" aria-label="Sua nota" className="-ml-1 flex">
          {[1, 2, 3, 4, 5].map((n) => (
            <button key={n} type="button" role="radio" aria-checked={nota === n} aria-label={`${n} ${n === 1 ? "estrela" : "estrelas"}: ${PALAVRAS[n]}`} onClick={() => { setNota(n); setErro(""); }} className="flex h-12 w-11 items-center justify-center transition-transform active:scale-90">
              <Star size={36} strokeWidth={1.6} aria-hidden className={n <= nota ? "fill-[#f5a623] text-[#f5a623]" : "text-[#cfc8bd]"} />
            </button>
          ))}
        </div>
        <strong aria-live="polite" className="text-right text-[15px] leading-tight">{PALAVRAS[nota]}</strong>
      </div>
      <label htmlFor="avaliar-texto" className="mt-3 block font-display text-[15px] font-extrabold">Conte como foi</label>
      <textarea id="avaliar-texto" value={texto} onChange={(e) => setTexto(e.target.value)} maxLength={1000} rows={3} placeholder="Sabor, mistura, entrega… o que ajudaria outra pessoa" className="mt-1.5 min-h-[84px] w-full resize-y rounded-2xl border-2 border-[var(--border)] px-3.5 py-3 text-base outline-none focus:border-black" />
      {aceitaFoto && (
        <>
          <p className="mt-3 font-display text-[15px] font-extrabold">
            Foto <span className="font-medium text-[var(--dim)]">(opcional)</span>
          </p>
          <div className="mt-2 flex flex-wrap gap-2.5">
            {fotos.map((f, i) => (
              <span key={i} className="relative h-20 w-20">
                <img src={f} alt={`Foto ${i + 1}`} className="h-full w-full rounded-xl object-cover" />
                <button type="button" aria-label={`Tirar foto ${i + 1}`} onClick={() => setFotos((v) => v.filter((_, k) => k !== i))} className="absolute -right-3 -top-3 flex h-10 w-10 items-center justify-center">
                  <span className="flex h-6 w-6 items-center justify-center rounded-full bg-black text-white"><X size={14} strokeWidth={3} aria-hidden /></span>
                </button>
              </span>
            ))}
            {fotos.length < MAX_FOTOS && (
              <button type="button" aria-label="Adicionar foto" disabled={!!ocupado} onClick={() => campo.current?.click()} className="flex h-20 w-20 items-center justify-center rounded-xl border-2 border-dashed border-[#c9c2b8] text-[#777] disabled:opacity-50">
                {ocupado === "foto" ? <span className="text-xs">Abrindo…</span> : <Plus size={26} strokeWidth={1.8} aria-hidden />}
              </button>
            )}
            <input ref={campo} type="file" accept="image/*" multiple hidden onChange={(e) => void escolher(e.target.files)} />
          </div>
        </>
      )}
      <p className="mb-3 mt-3.5 text-[13px] text-[var(--dim)]">
        Na loja aparece como <strong className="text-[var(--text)]">{assina}</strong>
      </p>
      {erro && <p role="alert" className="mb-3 text-sm font-bold text-[var(--accent)]">{erro}</p>}
      <button type="submit" disabled={!!ocupado} className={BOTAO}>{ocupado === "envio" ? "Enviando…" : "Enviar avaliação"}</button>
      {onPular && (
        <button type="button" onClick={onPular} disabled={!!ocupado} className="mt-1 min-h-11 w-full text-sm font-semibold text-[var(--dim)] underline">Pular este produto</button>
      )}
    </form>
  );
}
