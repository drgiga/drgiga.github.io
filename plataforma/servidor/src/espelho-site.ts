// Enquanto o estoque da loja vem de fora (o outro projeto do Fernando grava o estoque do Olist direto no dados.json do site)
// e o painel ainda não está ligado ao Olist, o painel COPIA o site de tempos em tempos (22/12): assim os dois mostram o mesmo.
// Só copia quando o arquivo do site mudou. Quando o painel assumir o estoque (dono:estoque = plataforma) ou o Olist for
// ligado direto ao painel, esta cópia para sozinha.
import type { Env } from "./tipos";
import { importar } from "./catalogo";
import { lerDoSite, gravarBase } from "./publicar";
import { Est } from "./estado-sync";
import { auditar, agora } from "./util";

export async function espelhoAtivo(env: Env) {
  if ((await env.KV.get("dono:estoque")) === "plataforma") return false;
  if ((await Est.get(env, "olist2:auto")) === "1") return false; // a loja já segue o Olist pelo painel: a cópia desfaria o estoque lido
  if (await env.KV.get("olist:tokens")) return false;
  return (await env.KV.get("espelho:site")) !== "0";
}

async function resumo(txt: string) {
  const h = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(txt));
  return [...new Uint8Array(h)].slice(0, 16).map((b) => b.toString(16).padStart(2, "0")).join("");
}

/** Copia o dados.json do site para o banco se ele mudou desde a última cópia. forcar = copia mesmo sem mudança. */
export async function copiarDoSite(env: Env, por = "automático", forcar = false) {
  if (!forcar && !(await espelhoAtivo(env))) return { copiou: false, motivo: "desligado" };
  const { dados, txt } = await lerDoSite(env);
  if (!Array.isArray(dados?.produtos) || dados.produtos.length === 0) throw new Error("dados.json do site sem produtos: cópia ignorada");
  const h = await resumo(txt);
  const t = agora();
  if (!forcar && (await env.KV.get("espelho:hash")) === h) { await env.KV.put("espelho:conferido", t); return { copiou: false, motivo: "sem mudança" }; }
  const r = await importar(env, dados, "site (" + por + ")");
  await gravarBase(env, txt);
  await env.KV.put("espelho:hash", h);
  await env.KV.put("espelho:copiado", t);
  await env.KV.put("espelho:conferido", t);
  await auditar(env, por, "site", "dados.json", "copiar do site", null, { produtos: r.produtos });
  return { copiou: true, produtos: r.produtos };
}

export async function situacaoEspelho(env: Env) {
  return { ativo: await espelhoAtivo(env), copiadoEm: await env.KV.get("espelho:copiado"), conferidoEm: await env.KV.get("espelho:conferido") };
}
