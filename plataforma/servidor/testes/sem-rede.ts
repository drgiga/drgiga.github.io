// Os testes não usam internet (auditoria 21/12): a base de CEP vem da pasta cep/ do repositório e qualquer
// outra chamada externa falha na hora. Arquivos de teste que simulam Asaas/Olist trocam este fetch pelo deles.
import { vi } from "vitest";
import { readFileSync, existsSync } from "node:fs";
import { resolve } from "node:path";
const RAIZ = resolve(__dirname, "../../..");
vi.stubGlobal("fetch", async (url: any) => {
  const u = String(url);
  const m = u.match(/\/cep\/(\w+)\.json$/);
  if (m) { const f = resolve(RAIZ, "cep", m[1] + ".json"); return existsSync(f) ? new Response(readFileSync(f)) : new Response("", { status: 404 }); }
  throw new TypeError("teste sem rede: chamada externa bloqueada para " + u);
});
