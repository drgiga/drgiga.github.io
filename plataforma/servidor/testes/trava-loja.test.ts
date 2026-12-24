// A trava da loja (plataforma/loja/publicar) precisa conhecer toda pasta em que o painel grava foto: se faltar uma, a publicação
// da loja apagaria a foto e a trava barraria o painel (achado do supervisor, 23/12, com a pasta v/ das fotos de sabor).
import { describe, it, expect, beforeEach, afterEach } from "vitest";
import { execFileSync } from "node:child_process";
import { mkdtempSync, mkdirSync, readFileSync, readdirSync, writeFileSync, existsSync, rmSync, cpSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
// @ts-ignore módulo sem tipos
import { FOTOS, doCodigo } from "../../loja/publicar/regras.mjs";

const SRC = resolve(__dirname, "../src"), LOJA = resolve(__dirname, "../../loja"), RAIZ = resolve(__dirname, "../../..");
it("toda pasta de foto do painel é conhecida pela trava", () => {
  const chamadas = readdirSync(SRC).filter((f) => f.endsWith(".ts")).flatMap((f) =>
    [...readFileSync(join(SRC, f), "utf8").matchAll(/(?<!function )guardarFoto\(env, .*?, (["`])([^"`]*)\1, [\w.]+\)/g)].map((m) => m[2]));
  const total = readdirSync(SRC).filter((f) => f.endsWith(".ts")).map((f) => readFileSync(join(SRC, f), "utf8").match(/(?<!function )guardarFoto\(/g)?.length ?? 0).reduce((a, b) => a + b, 0);
  expect(chamadas.length).toBe(total); expect(total).toBeGreaterThanOrEqual(3);
  for (const p of chamadas) for (const ext of ["webp", "jpg", "png"]) expect(FOTOS.test(p.replace(/\$\{[^}]*\}/g, "12") + "0123456789ab." + ext), p).toBe(true);
  expect(FOTOS.test("v/x.js")).toBe(false); expect(doCodigo("dados.json")).toBe(false);
});

describe("montar e conferir", () => {
  let dir: string, of: string, ar: string;
  const git = (r: string, ...a: string[]) => execFileSync("git", ["-C", r, "-c", "user.name=t", "-c", "user.email=t@t", "-c", "commit.gpgsign=false", ...a], { encoding: "utf8" }).trim();
  const grava = (r: string, f: string, t: string) => { mkdirSync(dirname(join(r, f)), { recursive: true }); writeFileSync(join(r, f), t); };
  const commit = (r: string) => { git(r, "add", "-A"); git(r, "commit", "-qm", "x", "--allow-empty"); return git(r, "rev-parse", "HEAD"); };
  const roda = (s: string, ...a: string[]) => { try { return { ok: true, txt: execFileSync("node", [join(of, "plataforma/loja/publicar", s), of, ar, ...a], { encoding: "utf8", stdio: "pipe" }) }; } catch (e: any) { return { ok: false, txt: e.stdout + e.stderr }; } };
  const montar = () => roda("montar.mjs"), conferir = () => roda("conferir.mjs", "HEAD");
  beforeEach(() => {
    dir = mkdtempSync(join(tmpdir(), "trava-")); of = join(dir, "of"); ar = join(dir, "ar");
    const amostra = readFileSync(resolve(__dirname, "amostra/dados.json"), "utf8");
    for (const r of [of, ar]) { mkdirSync(r); git(r, "init", "-q"); for (const f of ["index.html", "descricoes.json"]) cpSync(join(RAIZ, f), join(r, f)); grava(r, "dados.json", amostra); grava(r, "app.js", "1"); }
    for (const f of ["_ferramentas/gerar-paginas.mjs", "plataforma/loja/src/comum.tsx"]) cpSync(join(RAIZ, f), join(of, f), { recursive: true });
    cpSync(join(LOJA, "publicar"), join(of, "plataforma/loja/publicar"), { recursive: true });
    commit(of); commit(ar);
  });
  afterEach(() => rmSync(dir, { recursive: true, force: true }));

  it("publica o código, guarda o que é do painel e recusa versão velha e código estranho", () => {
    grava(ar, "v/12-0123456789ab.webp", "foto"); grava(ar, "banners/0123456789ab.jpg", "foto");
    const d = JSON.parse(readFileSync(join(ar, "dados.json"), "utf8")); d.produtos[0].pr += 100; grava(ar, "dados.json", JSON.stringify(d)); grava(ar, "velho.js", "x"); commit(ar);
    const v1 = git(of, "rev-parse", "HEAD"); grava(of, "app.js", "2"); const v2 = commit(of);
    expect(montar()).toMatchObject({ ok: true }); commit(ar);
    expect(readFileSync(join(ar, "app.js"), "utf8")).toBe("2"); expect(existsSync(join(ar, "velho.js"))).toBe(false);
    for (const f of ["v/12-0123456789ab.webp", "banners/0123456789ab.jpg"]) expect(existsSync(join(ar, f)), f).toBe(true);
    expect(JSON.parse(readFileSync(join(ar, "dados.json"), "utf8")).produtos[0].pr).toBe(d.produtos[0].pr);
    expect(existsSync(join(ar, "plataforma"))).toBe(false); expect(conferir()).toMatchObject({ ok: true });
    expect(montar().txt).toContain("nada mudou"); // rodar de novo não cria publicação
    // o painel publica outra foto de sabor: a trava deixa passar
    grava(ar, "v/13-0123456789ab.png", "foto"); const bom = commit(ar); expect(conferir()).toMatchObject({ ok: true });
    // workflow antigo rodado de novo: recusado, e nada muda
    git(of, "checkout", "-q", v1); const velha = montar(); expect(velha.ok).toBe(false); expect(velha.txt).toContain("recusada"); expect(git(ar, "status", "--porcelain")).toBe("");
    git(of, "checkout", "-q", v2);
    for (const [f, t] of [["app.js", "3"], ["novo.html", "x"], ["dados.json", "{"]]) { grava(ar, f, t); commit(ar); expect(conferir().ok, f).toBe(false); git(ar, "reset", "-q", "--hard", bom); }
  }, 60_000);
});
