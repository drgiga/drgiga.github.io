// O que o painel publicou chegou mesmo ao cliente? (23/12) A trava da loja pode segurar uma publicação com problema, e o GitHub
// pode falhar: nos dois casos o painel já disse "publicado". A cada 5 minutos compara o dados.json da branch com o do endereço público.
import type { Env, Raw } from "./tipos";
import { Est } from "./estado-sync";
import { lerDoSite } from "./publicar";
import { siteArquivos } from "./util";

const DESDE = "site:diferente", LIMITE_MIN = 15; // publicar leva uns 3 min, e o GitHub guarda a cópia antiga por até 10

export async function conferirSiteNoAr(env: Env, agora = Date.now()) {
  if (!env.GITHUB_TOKEN || env.PUBLICAR_SITE !== "ligado") return;
  const { txt } = await lerDoSite(env);
  const r = await fetch(`${siteArquivos(env)}/dados.json?t=${agora}`, { headers: { "User-Agent": "drgiga-plataforma" } });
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
/** As partes publicadas agora (chaves da configuração e produtos) já estão iguais na loja que o cliente abre? Olha só essas partes: o estoque
 *  muda o arquivo o tempo todo, e esperar o arquivo inteiro ficar igual podia não acabar nunca. null = não deu para conferir. */
export async function chegouAoSite(env: Env, chaves: string[], ids: number[], agora = Date.now()): Promise<boolean | null> {
  if (!env.GITHUB_TOKEN || env.PUBLICAR_SITE !== "ligado") return null;
  try {
    const [{ dados }, r] = await Promise.all([lerDoSite(env), fetch(`${siteArquivos(env)}/dados.json?t=${agora}`, { headers: { "User-Agent": "drgiga-plataforma" } })]);
    if (!r.ok) return null;
    const semEstoque = (p: Raw) => p && JSON.stringify(p, (k, v) => (k === "st" ? undefined : v));
    const parte = (d: Raw) => JSON.stringify([chaves.map((k) => d.config?.[k] ?? null), ids.map((id) => semEstoque((d.produtos ?? []).find((p: Raw) => p.id === id)) ?? null)]);
    return parte(dados) === parte((await r.json()) as Raw);
  } catch { return null; }
}
