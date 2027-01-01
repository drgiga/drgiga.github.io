// Arte da fila de envio do CRM (Fernando, 01/01/2027): fica guardada 60 dias, para a pessoa parar num aparelho e continuar em outro. Não vai para a loja.
import type { Env } from "./tipos";
import { ErroUsuario, sha256Hex } from "./util";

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
