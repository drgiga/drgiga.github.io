// Arte da fila de envio do CRM (Fernando, 01/01/2027): fica guardada 60 dias, para a pessoa parar num aparelho e continuar em outro. Não vai para a loja.
import type { Env } from "./tipos";
import { ErroUsuario, agora, sha256Hex } from "./util";

const MAX = 1_500_000, DIAS = 60;
export async function guardarArte(env: Env, foto: unknown) {
  const m = /^data:image\/(?:jpeg|png);base64,([A-Za-z0-9+/=]+)$/.exec(String(foto));
  if (!m) throw new ErroUsuario("Envie uma imagem JPG ou PNG.");
  if (m[1].length * 0.75 > MAX) throw new ErroUsuario("Imagem muito grande (máximo 1,5 MB).");
  const arte = (await sha256Hex(m[1])).slice(0, 16);
  await env.KV.put(`envio-arte:${arte}`, String(foto), { expirationTtl: DIAS * 86400 });
  return { arte };
}
export async function lerArte(env: Env, arte: string) {
  const foto = await env.KV.get(`envio-arte:${arte}`);
  if (!foto) throw new ErroUsuario("A arte não está mais guardada. Escolha de novo.", 404);
  return { foto };
}

/** Grava o envio aberto só se o servidor ainda está no que a tela conhece (de = número do envio, null = nenhum). Aba velha não apaga o envio novo: recebe de volta o que vale. */
export async function gravarFila(env: Env, de: unknown, fila: any, por: string) {
  const idOk = (x: unknown) => typeof x === "string" && /^[a-z0-9]{6,12}$/.test(x);
  if (!(de === null || idOk(de)) || !(fila === null || (typeof fila === "object" && idOk(fila.id) && ["promo", "recado"].includes(fila.tipo) && Array.isArray(fila.ids) && Array.isArray(fila.pul)))) throw new ErroUsuario("Dados inválidos.");
  const txt = JSON.stringify(fila);
  if (txt.length > 200_000) throw new ErroUsuario("Lista grande demais para um envio só.", 413);
  await env.DB.prepare("INSERT OR IGNORE INTO painel_estado (chave, valor, atualizado_em, por) VALUES ('recompra','{}',?,?)").bind(agora(), por).run();
  const r = await env.DB.prepare(`UPDATE painel_estado SET valor=${fila ? "json_set(valor,'$.fila',json(?1))" : "json_remove(valor,'$.fila')"}, atualizado_em=?2, por=?3 WHERE chave='recompra' AND ?1 IS NOT NULL AND json_extract(valor,'$.fila.id') IS ?4`).bind(txt, agora(), por, de).run();
  if (r.meta.changes) return { ok: true };
  const a = await env.DB.prepare("SELECT json_extract(valor,'$.fila') AS f FROM painel_estado WHERE chave='recompra'").first<{ f: string | null }>();
  return { mudou: true, fila: a?.f ? JSON.parse(a.f) : null };
}
