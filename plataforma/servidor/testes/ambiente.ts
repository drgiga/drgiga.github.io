// Banco D1 local (Miniflare) com as migrações aplicadas, para os testes.
import { getPlatformProxy } from "wrangler";
import { readFileSync, readdirSync } from "node:fs";
import { resolve } from "node:path";
export async function ambiente(vars: Record<string, string> = {}) {
  const proxy = await getPlatformProxy<any>({ configPath: resolve(__dirname, "../wrangler.toml"), persist: false });
  const dir = resolve(__dirname, "../migrations");
  for (const f of readdirSync(dir).sort()) {
    const sql = readFileSync(resolve(dir, f), "utf8").replace(/--.*$/gm, "");
    for (const s of sql.split(";").map((x) => x.trim()).filter(Boolean)) await proxy.env.DB.prepare(s).run();
  }
  const env = { ...proxy.env, SITE_URL: "https://drgiga.github.io", ALLOWED_ORIGINS: "https://drgiga.github.io,https://drgigasuplementos.com.br", ASAAS_ENV: "sandbox", PAGAMENTO_ONLINE: "desligado", OLIST_ESCRITA: "desligado", PEDIDOS_OLIST: "desligado", CANCELAR_OLIST: "desligado", PUBLICAR_SITE: "desligado", GITHUB_REPO: "x/y", GITHUB_BRANCH: "main", OLIST_REDIRECT_URI: "https://teste/api/olist/retorno", ...vars };
  return { env, fim: () => proxy.dispose() };
}
