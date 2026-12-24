// O que o painel publicou chegou mesmo ao cliente? (23/12) A trava da loja pode segurar uma publicação com problema, e o GitHub
// pode falhar: nos dois casos o painel já disse "publicado". A cada 5 minutos compara o dados.json da branch com o do endereço público.
import type { Env } from "./tipos";
import { Est } from "./estado-sync";
import { lerDoSite } from "./publicar";

const DESDE = "site:diferente", LIMITE_MIN = 15; // publicar leva uns 3 min, e o GitHub guarda a cópia antiga por até 10

export async function conferirSiteNoAr(env: Env, agora = Date.now()) {
  if (!env.GITHUB_TOKEN || env.PUBLICAR_SITE !== "ligado") return;
  const { txt } = await lerDoSite(env);
  const r = await fetch(`${env.SITE_URL}/dados.json?t=${agora}`, { headers: { "User-Agent": "drgiga-plataforma" } });
  if (!r.ok) return; // sem resposta não prova nada: tenta na próxima
  const igual = (await r.text()) === txt, desde = await Est.get(env, DESDE);
  if (igual && desde) await Est.delete(env, DESDE);
  if (!igual && !desde) await Est.put(env, DESDE, new Date(agora).toISOString());
}
/** Desde quando o site está diferente do publicado; null = em dia ou ainda dentro do prazo normal. */
export async function siteAtrasado(env: Env, agora = Date.now()) {
  const desde = await Est.get(env, DESDE);
  return desde && agora - Date.parse(desde) > LIMITE_MIN * 60_000 ? desde : null;
}
