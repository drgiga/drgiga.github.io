// Cupom do pedido (2026-12-17, pedido do Fernando): o pedido que
// chega no WhatsApp da loja vem no formato de cupom, pronto pra
// imprimir na térmica de 80 mm, no estilo das comandas de delivery
// (iFood, Anota AI, Saipos): loja, nº do pedido, data/hora, ENTREGA
// ou RETIRADA em destaque, cliente, endereço, itens com sabor e SKU,
// totais, pagamento e observações.
//
// Duas saídas a partir dos mesmos dados:
// 1) texto em bloco monoespaçado de 32 colunas (``` do WhatsApp):
//    cabe na tela do celular sem quebrar e sai alinhado em qualquer
//    térmica (58 ou 80 mm) que imprima texto;
// 2) link "#cupom-..." que abre a página de impressão 80 mm
//    (@page 80mm, letra grande, botão Imprimir). Os dados vão no
//    próprio link (depois do #, não passam por servidor nenhum).

export type ReceiptItem = {
  qty: number;
  name: string;
  flavor: string;
  sku: string;
  totalCents: number;
  fullCents?: number; // preço cheio (sem promoção) x qtd
};

export type ReceiptData = {
  number: string; // nº do pedido
  at: string; // data/hora já formatada (dd/mm/aaaa hh:mm)
  customer: string;
  phone: string;
  email?: string; // e-mail do cliente (Fernando, 21/12)
  delivery: "entrega" | "retirada";
  address: string[]; // linhas do endereço (vazio na retirada)
  reference: string;
  freightText: string; // "R$ 5,00 (até 5 km)", "Grátis", "A confirmar"
  items: ReceiptItem[];
  subtotalCents: number;
  coupon: { code: string; cents: number } | null;
  club?: { name: string; cents: number; join: boolean } | null; // clube de pontos: crédito usado e pedido para entrar
  pix: { percent: number; cents: number; label?: string } | null; // desconto à vista (Pix ou dinheiro)
  freightCents: number; // só quando há taxa
  freightToConfirm: boolean;
  totalCents: number;
  payment: string; // "PIX", "CARTÃO DE CRÉDITO 3x de R$ 20,00"...
  paymentNote: string; // "a loja envia a chave", "troco p/ R$ 100,00"
  notes: string;
  // Retirada (Fernando, 19/12/2026): endereço, horário e mapa da loja vão junto.
  pickup?: { address: string; hours: string; mapUrl: string } | null;
};

export const RECEIPT_WIDTH = 32;
export const RECEIPT_BASE_URL = "https://drgigasuplementos.com.br/";

function brl(cents: number): string {
  return (cents / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL" }).replace(/\u00a0/g, " ");
}

// Quebra por palavra em linhas de até `width` colunas.
function wrap(text: string, width: number, indent = ""): string[] {
  const words = text.replace(/\s+/g, " ").trim().split(" ");
  const out: string[] = [];
  let line = "";
  for (const word of words) {
    const room = width - (out.length ? indent.length : 0);
    if (!line) {
      line = word;
    } else if ((line + " " + word).length <= room) {
      line += " " + word;
    } else {
      out.push((out.length ? indent : "") + line);
      line = word;
    }
    while (line.length > width - (out.length ? indent.length : 0)) {
      const cut = width - (out.length ? indent.length : 0);
      out.push((out.length ? indent : "") + line.slice(0, cut));
      line = line.slice(cut);
    }
  }
  if (line) out.push((out.length ? indent : "") + line);
  return out;
}

function lr(left: string, right: string, width = RECEIPT_WIDTH): string {
  const space = width - left.length - right.length;
  if (space >= 1) return left + " ".repeat(space) + right;
  return left + "\n" + " ".repeat(Math.max(0, width - right.length)) + right;
}

function center(text: string, width = RECEIPT_WIDTH): string {
  const pad = Math.max(0, Math.floor((width - text.length) / 2));
  return " ".repeat(pad) + text;
}

export function buildReceiptLines(d: ReceiptData): string[] {
  const W = RECEIPT_WIDTH;
  const eq = "=".repeat(W);
  const dash = "-".repeat(W);
  const lines: string[] = [];
  lines.push(eq, center("DR. GIGA SUPLEMENTOS"), eq);
  lines.push(lr(`PEDIDO #${d.number}`, d.at.split(" ")[1] ?? ""));
  lines.push(d.at.split(" ")[0] ?? d.at);
  lines.push(dash);
  lines.push(center(d.delivery === "entrega" ? "*** ENTREGA ***" : "*** RETIRADA NA LOJA ***"));
  lines.push(dash);
  lines.push(...wrap(`Cliente: ${d.customer}`, W, "  "));
  if (d.phone) lines.push(`Fone: ${d.phone}`);
  if (d.delivery === "entrega") {
    for (const a of d.address) lines.push(...wrap(a, W, "  "));
    if (d.reference) lines.push(...wrap(`Ref.: ${d.reference}`, W, "  "));
    lines.push(...wrap(`Frete: ${d.freightText}`, W, "  "));
  }
  lines.push(dash, "ITENS");
  const count = d.items.reduce((n, i) => n + i.qty, 0);
  for (const it of d.items) {
    lines.push(...wrap(`${it.qty}x ${it.name}`, W, "   "));
    if (it.flavor) lines.push(...wrap(`Sabor: ${it.flavor}`, W - 3, "  ").map((l) => `   ${l}`));
    lines.push(lr(it.sku ? `   SKU ${it.sku}` : "", brl(it.totalCents)));
  }
  lines.push(dash);
  lines.push(lr(`Subtotal (${count} ${count === 1 ? "item" : "itens"})`, brl(d.subtotalCents)));
  if (d.coupon) lines.push(lr(`Cupom ${d.coupon.code}`, `-${brl(d.coupon.cents)}`));
  if (d.pix) lines.push(lr(`Desconto Pix ${d.pix.percent}%`, `-${brl(d.pix.cents)}`));
  if (d.delivery === "entrega") {
    lines.push(
      lr(
        "Frete",
        d.freightToConfirm ? "a confirmar" : d.freightCents > 0 ? brl(d.freightCents) : "Grátis",
      ),
    );
  }
  lines.push(eq, lr("TOTAL", brl(d.totalCents) + (d.freightToConfirm ? " +frete" : "")), eq);
  lines.push(...wrap(`PAGAMENTO: ${d.payment}`, W, "  "));
  if (d.paymentNote) lines.push(...wrap(`(${d.paymentNote})`, W, " "));
  if (d.notes) {
    lines.push(dash);
    lines.push(...wrap(`OBS: ${d.notes}`, W, "  "));
  }
  lines.push(eq);
  return lines.flatMap((l) => l.split("\n"));
}

// Texto que vai pro WhatsApp (pedido do Fernando, 17/12: "mais
// direto, feito o Zap faz"): mensagem curta, com negrito do WhatsApp,
// sem bloco de cupom e sem link de impressão.
export function buildReceiptMessage(d: ReceiptData): string {
  const lines: string[] = [];
  lines.push(`*Pedido #${d.number}* - Dr. Giga Suplementos`);
  lines.push(`${d.customer}${d.phone ? ` · ${d.phone}` : ""}`);
  if (d.email) lines.push(`E-mail: ${d.email}`);
  lines.push("");
  if (d.delivery === "entrega") {
    lines.push(`*Entrega:* ${d.address.join(", ")}`);
    if (d.reference) lines.push(`Ref.: ${d.reference}`);
  } else {
    lines.push("*Retirada na loja*");
    if (d.pickup) {
      if (d.pickup.address) lines.push(`Endereço: ${d.pickup.address}`);
      if (d.pickup.hours) lines.push(`Horário: ${d.pickup.hours}`);
      if (d.pickup.mapUrl) lines.push(`Mapa: ${d.pickup.mapUrl}`);
    }
  }
  // Fernando (18/12): itens separados por tracejado, blocos por linha
  // cheia, pra ficar fácil de conferir e lançar.
  const RULE = "";
  const ITEM_SEP = "- - - - - - - - - - - - - -";
  lines.push(RULE);
  let fullSum = 0;
  d.items.forEach((it, i) => {
    const full = Math.max(it.fullCents ?? it.totalCents, it.totalCents);
    fullSum += full;
    const price = full > it.totalCents ? `~${brl(full)}~ *${brl(it.totalCents)}*` : `*${brl(it.totalCents)}*`;
    if (i > 0) lines.push(ITEM_SEP);
    lines.push(`*${it.qty}x* ${it.name}`);
    if (it.flavor) lines.push(`Sabor: ${it.flavor}`);
    lines.push(price);
  });
  lines.push(RULE);
  const extras: string[] = [];
  const promoCents = fullSum - d.subtotalCents;
  if (promoCents > 0) {
    extras.push(`Preço cheio: ${brl(fullSum)}`);
    extras.push(`Desconto nos produtos: -${brl(promoCents)}`);
  } else {
    extras.push(`Subtotal: ${brl(d.subtotalCents)}`);
  }
  if (d.coupon) extras.push(`Cupom ${d.coupon.code}: -${brl(d.coupon.cents)}`);
  if (d.club?.cents) extras.push(`Crédito ${d.club.name}: -${brl(d.club.cents)}`);
  if (d.pix) extras.push(`Desconto ${d.pix.label ?? "Pix"} (${d.pix.percent}%): -${brl(d.pix.cents)}`);
  if (d.delivery === "entrega") {
    extras.push(
      `Frete: ${d.freightToConfirm ? "a confirmar" : d.freightCents > 0 ? brl(d.freightCents) : "grátis"}`,
    );
  }
  lines.push(...extras);
  const savedCents = Math.max(promoCents, 0) + (d.coupon?.cents ?? 0) + (d.club?.cents ?? 0) + (d.pix?.cents ?? 0);
  if (savedCents > 0) lines.push(`_Desconto total do cliente: ${brl(savedCents)}_`);
  lines.push(RULE);
  lines.push(`*Pagamento:* ${d.payment}${d.paymentNote ? ` (${d.paymentNote})` : ""}`);
  if (d.notes) lines.push(`*Obs.:* ${d.notes}`);
  if (d.club?.join) lines.push(`Quero participar do ${d.club.name}`);
  lines.push(RULE);
  // Total sempre por último (pedido do Fernando).
  lines.push(`*TOTAL: ${brl(d.totalCents)}${d.freightToConfirm ? " + frete" : ""}*`);
  return lines.join("\n");
}

// --- Link de impressão -------------------------------------------------
function toB64Url(text: string): string {
  const bytes = new TextEncoder().encode(text);
  let bin = "";
  for (const b of bytes) bin += String.fromCharCode(b);
  return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function fromB64Url(code: string): string {
  const b64 = code.replace(/-/g, "+").replace(/_/g, "/");
  const bin = atob(b64 + "===".slice((b64.length + 3) % 4));
  const bytes = Uint8Array.from(bin, (c) => c.charCodeAt(0));
  return new TextDecoder().decode(bytes);
}

export function receiptUrl(d: ReceiptData): string {
  const compact = [
    d.number, d.at, d.customer, d.phone, d.delivery === "entrega" ? 1 : 0, d.address, d.reference,
    d.freightText, d.items.map((i) => [i.qty, i.name, i.flavor, i.sku, i.totalCents]),
    d.subtotalCents, d.coupon ? [d.coupon.code, d.coupon.cents] : 0, d.pix ? [d.pix.percent, d.pix.cents] : 0,
    d.freightCents, d.freightToConfirm ? 1 : 0, d.totalCents, d.payment, d.paymentNote, d.notes,
  ];
  return `${RECEIPT_BASE_URL}#cupom-${toB64Url(JSON.stringify(compact))}`;
}

export function parseReceiptHash(hash: string): ReceiptData | null {
  const m = /^#cupom-([A-Za-z0-9_-]+)$/.exec(hash);
  if (!m) return null;
  try {
    const c = JSON.parse(fromB64Url(m[1])) as unknown[];
    const s = (v: unknown) => (typeof v === "string" ? v : "");
    const n = (v: unknown) => (typeof v === "number" && Number.isFinite(v) ? v : 0);
    const items = Array.isArray(c[8]) ? (c[8] as unknown[][]) : [];
    return {
      number: s(c[0]),
      at: s(c[1]),
      customer: s(c[2]),
      phone: s(c[3]),
      delivery: c[4] === 1 ? "entrega" : "retirada",
      address: Array.isArray(c[5]) ? (c[5] as unknown[]).map(s) : [],
      reference: s(c[6]),
      freightText: s(c[7]),
      items: items.map((i) => ({ qty: n(i[0]), name: s(i[1]), flavor: s(i[2]), sku: s(i[3]), totalCents: n(i[4]) })),
      subtotalCents: n(c[9]),
      coupon: Array.isArray(c[10]) ? { code: s(c[10][0]), cents: n(c[10][1]) } : null,
      pix: Array.isArray(c[11]) ? { percent: n(c[11][0]), cents: n(c[11][1]) } : null,
      freightCents: n(c[12]),
      freightToConfirm: c[13] === 1,
      totalCents: n(c[14]),
      payment: s(c[15]),
      paymentNote: s(c[16]),
      notes: s(c[17]),
    };
  } catch {
    return null;
  }
}

// --- Página de impressão 80 mm ----------------------------------------
function esc(t: string): string {
  return t.replace(/[&<>"]/g, (ch) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[ch]!);
}

export function renderReceiptPage(root: HTMLElement, d: ReceiptData) {
  document.title = `Pedido #${d.number} - Dr. Giga`;
  const style = document.createElement("style");
  style.textContent = `
    @page { size: 80mm auto; margin: 0; }
    html, body { background: #e9e9e9; margin: 0; }
    .rc-bar { position: sticky; top: 0; display: flex; gap: 8px; justify-content: center; padding: 12px; background: #111; }
    .rc-bar button { font: 800 16px Archivo, system-ui, sans-serif; text-transform: uppercase; border: 0; border-radius: 999px; padding: 14px 26px; background: #00a651; color: #fff; cursor: pointer; }
    .rc-bar button.alt { background: #fff; color: #111; }
    .rc { width: 72mm; margin: 16px auto; background: #fff; color: #000; padding: 4mm; box-sizing: content-box;
          font: 600 12.5px/1.35 "Courier New", ui-monospace, monospace; box-shadow: 0 2px 12px rgba(0,0,0,.15); }
    .rc h1 { font: 900 19px/1.1 Archivo, system-ui, sans-serif; text-align: center; margin: 0; letter-spacing: .5px; }
    .rc .sub { text-align: center; font-size: 11px; margin-top: 2px; }
    .rc .num { display: flex; justify-content: space-between; align-items: baseline; margin-top: 6px; }
    .rc .num b { font: 900 22px Archivo, system-ui, sans-serif; }
    .rc .tag { margin: 6px 0; text-align: center; font: 900 17px Archivo, system-ui, sans-serif; border: 2px solid #000; padding: 4px; }
    .rc .tag.ret { background: #000; color: #fff; }
    .rc hr { border: 0; border-top: 1.5px dashed #000; margin: 6px 0; }
    .rc hr.solid { border-top: 2px solid #000; }
    .rc .lbl { font-weight: 900; text-transform: uppercase; font-size: 11px; }
    .rc .it { margin: 5px 0; }
    .rc .it .nm { font-weight: 800; }
    .rc .it .meta { font-size: 11.5px; padding-left: 14px; }
    .rc .row { display: flex; justify-content: space-between; gap: 8px; }
    .rc .row > span:last-child { white-space: nowrap; }
    .rc .tot { font: 900 20px Archivo, system-ui, sans-serif; }
    .rc .pay { font: 900 15px Archivo, system-ui, sans-serif; text-transform: uppercase; }
    .rc .obs { border: 1.5px solid #000; padding: 4px 6px; margin-top: 4px; font-weight: 800; }
    .rc .foot { text-align: center; font-size: 11px; margin-top: 8px; }
    @media print {
      html, body { background: #fff; }
      .rc-bar { display: none; }
      .rc { width: 72mm; margin: 0; padding: 2mm 4mm 6mm; box-shadow: none; }
    }`;
  document.head.appendChild(style);
  const count = d.items.reduce((n, i) => n + i.qty, 0);
  const row = (l: string, r: string, cls = "") => `<div class="row ${cls}"><span>${l}</span><span>${r}</span></div>`;
  root.innerHTML = `
    <div class="rc-bar"><button id="rc-print">Imprimir</button><button class="alt" id="rc-copy">Copiar texto</button></div>
    <div class="rc">
      <h1>DR. GIGA SUPLEMENTOS</h1>
      <div class="sub">drgigasuplementos.com.br</div>
      <hr class="solid" />
      <div class="num"><b>PEDIDO #${esc(d.number)}</b><span>${esc(d.at)}</span></div>
      <div class="tag ${d.delivery === "entrega" ? "" : "ret"}">${d.delivery === "entrega" ? "ENTREGA" : "RETIRADA NA LOJA"}</div>
      <div class="lbl">Cliente</div>
      <div><b>${esc(d.customer)}</b></div>
      ${d.phone ? `<div>${esc(d.phone)}</div>` : ""}
      ${
        d.delivery === "entrega"
          ? `<hr /><div class="lbl">Endereço</div>${d.address.map((a) => `<div>${esc(a)}</div>`).join("")}
             ${d.reference ? `<div>Ref.: ${esc(d.reference)}</div>` : ""}
             <div>Frete: ${esc(d.freightText)}</div>`
          : ""
      }
      <hr />
      <div class="lbl">Itens (${count})</div>
      ${d.items
        .map(
          (it) => `<div class="it">
            <div class="row"><span class="nm">${it.qty}x ${esc(it.name)}</span><span>${esc(brl(it.totalCents))}</span></div>
            ${it.flavor ? `<div class="meta">Sabor: <b>${esc(it.flavor)}</b></div>` : ""}
            ${it.sku ? `<div class="meta">SKU ${esc(it.sku)}</div>` : ""}
          </div>`,
        )
        .join("")}
      <hr />
      ${row("Subtotal", esc(brl(d.subtotalCents)))}
      ${d.coupon ? row(`Cupom ${esc(d.coupon.code)}`, `-${esc(brl(d.coupon.cents))}`) : ""}
      ${d.pix ? row(`Desconto Pix ${d.pix.percent}%`, `-${esc(brl(d.pix.cents))}`) : ""}
      ${d.delivery === "entrega" ? row("Frete", d.freightToConfirm ? "a confirmar" : d.freightCents > 0 ? esc(brl(d.freightCents)) : "Grátis") : ""}
      <hr class="solid" />
      ${row("TOTAL", esc(brl(d.totalCents)) + (d.freightToConfirm ? " + frete" : ""), "tot")}
      <hr class="solid" />
      <div class="pay">${esc(d.payment)}</div>
      ${d.paymentNote ? `<div>${esc(d.paymentNote)}</div>` : ""}
      ${d.notes ? `<div class="obs">OBS: ${esc(d.notes)}</div>` : ""}
      <div class="foot">Obrigado pela preferência!</div>
    </div>`;
  document.getElementById("rc-print")?.addEventListener("click", () => window.print());
  document.getElementById("rc-copy")?.addEventListener("click", (e) => {
    const text = buildReceiptLines(d).join("\n");
    void navigator.clipboard?.writeText(text).then(
      () => ((e.target as HTMLButtonElement).textContent = "Copiado!"),
      () => undefined,
    );
  });
}
