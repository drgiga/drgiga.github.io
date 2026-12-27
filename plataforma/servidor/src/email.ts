// E-mail automático da loja (27/12), uma peça só para tudo que avisa o cliente: Avise-me, avaliações, pedido.
// Sai pelo Email Sending da Cloudflare (binding EMAIL). Enquanto o domínio da loja não estiver ligado, fica "desligado" e ninguém promete e-mail.
// Para ligar: domínio no DNS da Cloudflare e liberado em Email Sending, [[send_email]] name="EMAIL" e EMAIL_REMETENTE no wrangler.toml.
import type { Env } from "./tipos";

export type Resultado = "ok" | "desligado" | "recusado" | "falhou";
export interface Email { para: string; assunto: string; html: string; texto: string; nome?: string; sair?: string }

export const emailLigado = (env: Env) => !!env.EMAIL && !!env.EMAIL_REMETENTE;
export const emailValido = (e: unknown): e is string => typeof e === "string" && e.length <= 120 && /^[^\s@<>",;:\\()[\]]{1,64}@[a-z0-9-]+(\.[a-z0-9-]+)*\.[a-z]{2,}$/i.test(e);
export const esc = (s: unknown) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

// o endereço não aceita: tentar de novo não resolve
const SEM_VOLTA = new Set(["E_RECIPIENT_SUPPRESSED", "E_RECIPIENT_NOT_ALLOWED", "E_VALIDATION_ERROR", "E_DELIVERY_FAILED"]);

/** "recusado" = o endereço não aceita; "falhou" = tentar mais tarde. `sair` = página https para o cliente parar os avisos. */
export async function mandarEmail(env: Env, m: Email): Promise<Resultado> {
  if (!emailLigado(env)) return "desligado";
  if (!emailValido(m.para)) return "recusado";
  try {
    await env.EMAIL!.send({
      to: m.para, from: m.nome ? { email: env.EMAIL_REMETENTE!, name: m.nome } : env.EMAIL_REMETENTE!, subject: m.assunto.replace(/\s+/g, " ").slice(0, 150), html: m.html, text: m.texto,
      ...(m.sair?.startsWith("https://") ? { headers: { "List-Unsubscribe": `<${m.sair}>` } } : {}),
    });
    return "ok";
  } catch (e: any) {
    console.log("e-mail não saiu", e?.code ?? e?.name); // sem o endereço do cliente no registro
    return SEM_VOLTA.has(e?.code) ? "recusado" : "falhou";
  }
}

/** Moldura comum: logo no topo, conteúdo e rodapé. `corpo` já vem em HTML seguro. */
export function moldura(o: { loja: string; logo?: string | null; corpo: string; rodape: string }) {
  return `<!DOCTYPE html><html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head><body style="margin:0;background:#f3f3f1;font-family:Arial,Helvetica,sans-serif;color:#111">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td align="center" style="padding:16px"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:480px;background:#fff;border-radius:16px;overflow:hidden">
<tr><td align="center" style="background:#000;color:#fff;padding:16px;font-size:20px;font-weight:bold">${o.logo ? `<img src="${esc(o.logo)}" alt="${esc(o.loja)}" height="58" style="display:block;height:58px;border:0">` : esc(o.loja)}</td></tr>
<tr><td align="center" style="padding:22px 20px">${o.corpo}</td></tr></table><p style="font-size:12px;line-height:1.5;color:#6a6a70;margin:14px 0 0">${o.rodape}</p></td></tr></table></body></html>`;
}
