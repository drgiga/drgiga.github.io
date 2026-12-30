// Abre o ambiente de teste neste computador, com as mudanças desta pasta (mesmo sem commit). Não usa a Cloudflare.
// Uso: node plataforma/teste/local.mjs [porta]   → http://localhost:8787/teste/   login: teste@exemplo.com, senha: teste-local-123
import { execFileSync, spawn } from "node:child_process";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const AQUI = import.meta.dirname, SERVIDOR = join(AQUI, "../servidor");
const porta = process.argv[2] ?? "8787", url = `http://localhost:${porta}`;
const roda = (c, a, cwd = AQUI) => execFileSync(c, a, { cwd, encoding: "utf8", maxBuffer: 64e6, stdio: ["ignore", "pipe", "inherit"] });

if (!existsSync(join(SERVIDOR, "node_modules"))) roda("npm", ["ci", "--no-audit", "--no-fund"], SERVIDOR);
console.log(roda("node", ["montar.mjs", url]).trim());
const hash = roda("node", ["hash-senha.mjs", "teste-local-123"]).trim();
writeFileSync(join(AQUI, ".local.toml"), readFileSync(join(AQUI, "wrangler.toml"), "utf8")
  .replaceAll("https://drgiga-teste.drgiga.workers.dev", url)
  .replace(/^TESTE_SENHA_HASH = .*/m, () => `TESTE_SENHA_HASH = "${hash}"`)
  .replace(/^(database_id|id) = .*/gm, '$1 = "local"'));

const wrangler = join(SERVIDOR, "node_modules/.bin/wrangler");
roda(wrangler, ["d1", "migrations", "apply", "drgiga-teste", "--local", "-c", ".local.toml"]);
const dev = spawn(wrangler, ["dev", "-c", ".local.toml", "--local", "--port", porta], { cwd: AQUI, stdio: "inherit" });
dev.on("exit", (c) => process.exit(c ?? 1));
for (const s of ["SIGINT", "SIGTERM"]) process.on(s, () => dev.kill(s));

for (let i = 0; i < 60; i++) {
  await new Promise((ok) => setTimeout(ok, 1000));
  const r = await fetch(`${url}/api/teste/preparar`, { method: "POST" }).catch(() => null);
  if (!r) continue;
  if (!r.ok) { console.error("não consegui preparar o banco de teste:", await r.text()); dev.kill(); break; }
  console.log(await r.text(), `\nAmbiente de teste aberto: ${url}/teste/`);
  break;
}
