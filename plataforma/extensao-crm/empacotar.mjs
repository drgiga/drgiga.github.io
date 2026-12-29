// Monta a extensão para instalar. Uso: node empacotar.mjs teste | real | <endereço>   → .pronta/<nome>/ e .pronta/<nome>.zip
import { execFileSync } from "node:child_process";
import { cpSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const AQUI = import.meta.dirname, qual = process.argv[2] ?? "teste";
const ler = (f) => readFileSync(join(AQUI, "..", f), "utf8");
const SERVIDOR = { teste: ler("teste/wrangler.toml").match(/^SITE_URL = "([^"]+)"/m)[1], real: new URL(ler("servidor/wrangler.toml").match(/^OLIST_REDIRECT_URI = "([^"]+)"/m)[1]).origin }[qual] ?? new URL(qual).origin;
const nome = qual === "real" ? "crm-dr-giga" : qual === "teste" ? "crm-dr-giga-teste" : "crm-local", pasta = join(AQUI, ".pronta", nome);

rmSync(pasta, { recursive: true, force: true }); rmSync(pasta + ".zip", { force: true });
mkdirSync(pasta, { recursive: true });
cpSync(join(AQUI, "fonte"), pasta, { recursive: true });
const m = JSON.parse(readFileSync(join(pasta, "manifest.json"), "utf8").replace("__SERVIDOR__", SERVIDOR));
if (qual !== "real") m.name += " (TESTE)";
writeFileSync(join(pasta, "manifest.json"), JSON.stringify(m, null, 2) + "\n");
execFileSync("zip", ["-qr", nome + ".zip", nome], { cwd: join(AQUI, ".pronta") });
console.log(`${pasta}.zip  →  ${SERVIDOR}`);
