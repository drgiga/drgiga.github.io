// Usado só pelo workflow "conferir": imprime o estado de parceiros e cupons SEM dados pessoais.
// Códigos de cupom (menos os públicos da loja) saem mascarados: 3 letras + tamanho + impressão digital curta.
import { readFileSync, existsSync } from "node:fs";
import { createHash } from "node:crypto";
const ler = (f) => { try { return JSON.parse(readFileSync(f, "utf8"))[0].results; } catch { return null; } };
const PUB = new Set(["PRIMEIRA10"]);
const m = (c) => { c = String(c ?? ""); const u = c.toUpperCase(); return PUB.has(u) ? u : `${u.slice(0, 3)}…(${u.length};${createHash("sha256").update(u).digest("hex").slice(0, 6)})`; };
const pessoa = (p) => String(p ?? "").replace(/[^\s(]*@[^\s)]*/g, "login do painel");
const cup = (c) => (typeof c !== "object" || !c) ? "SELADO" : `${m(c.codigo)} tipo=${c.tipo ?? "?"} valor=${c.valor ?? "?"}${c.ativo === false ? " INATIVO" : ""}${Array.isArray(c.skus) ? " skus=" + c.skus.length : ""}${c.parceiro != null ? " parceiro=" + c.parceiro : ""}${c.pix != null ? " pix=" + c.pix : ""} campos=[${Object.keys(c).join(",")}]`;
const listaCup = (v) => { try { const a = typeof v === "string" ? JSON.parse(v) : v; return Array.isArray(a) ? a.map(cup) : ["(não é lista)"]; } catch { return ["(ilegível)"]; } };

const par = ler("c_par.json") || [], tx = ler("c_tx.json") || [];
console.log(`--- parceiros: ${par.length}`);
for (const p of par) console.log(`id ${p.id} tipo ${p.tipo} cupom ${m(p.cupom)} criado ${p.criado_em} telefone ${p.telefone ? "sim" : "não"} campos=[${Object.keys(p).filter((k) => !["nome", "telefone", "pix", "chave_pix"].includes(k)).join(",")}] pct=${tx.filter((t) => t.parceiro_id === p.id).map((t) => t.pct + "@" + t.desde).join(" ")}`);
const cfg = (ler("c_cfg.json") || [])[0];
console.log(`--- config.cupons (atualizado ${cfg?.atualizado_em} por ${pessoa(cfg?.atualizado_por)})`);
listaCup(cfg?.valor ?? "[]").forEach((l) => console.log(" " + l));
console.log("--- auditoria desde 19:00Z (parceiro, config, site, publicação)");
for (const a of ler("c_aud.json") || []) {
  const ex = (v) => { if (v == null) return "-"; try { const o = JSON.parse(v); if (a.entidade === "config" && a.chave === "cupons") return "cupons[" + listaCup(o).map((l) => l.split(" ")[0]).join(" ") + "]"; if (o && typeof o === "object") return "{" + Object.entries(o).filter(([k]) => !["nome", "telefone", "pix", "chave_pix"].includes(k)).map(([k, x]) => k + "=" + (k === "cupom" ? m(x) : typeof x === "object" ? JSON.stringify(x)?.slice(0, 60) : String(x).slice(0, 40))).join(" ") + "}"; return String(o).slice(0, 80); } catch { return "(" + v.length + " bytes)"; } };
  console.log(`${a.id} ${a.em} ${pessoa(a.por)} ${a.entidade}/${a.entidade === "parceiro" ? a.chave.replace(/\D+$/, "") : a.chave} ${a.acao} | antes ${ex(a.antes)} | depois ${ex(a.depois)}`);
}
console.log("--- integrações"); for (const i of ler("c_int.json") || []) console.log(`${i.nome} ${i.estado} ${String(i.detalhe ?? "").slice(0, 120)} ${i.atualizado_em}`);
console.log("--- estado_sync publicação"); for (const e of ler("c_est.json") || []) console.log(`${e.chave} = ${String(e.valor).slice(0, 80)} (${e.em})`);
if (existsSync("c_base.json")) { try { const b = JSON.parse(readFileSync("c_base.json", "utf8")); console.log("--- cupons na base publicada"); listaCup((b.config || {}).cupons || b.cupons || []).forEach((l) => console.log(" " + l)); } catch (e) { console.log("base ilegível: " + String(e.message).slice(0, 60)); } } else console.log("--- base publicada: não lida");
try { const k = JSON.parse(readFileSync("c_kv.json", "utf8")); console.log(`--- KV publicado:*: ${k.map((x) => x.name).join(", ")}`); } catch {}
try { const k = JSON.parse(readFileSync("c_arq.json", "utf8")); console.log(`--- arquivos esperando para subir: ${k.length}`); } catch {}
