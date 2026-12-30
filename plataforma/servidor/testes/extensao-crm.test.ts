// Extensão do Chrome (28/12): a promessa ao Fernando é que ela não alcança o WhatsApp. Aqui isso vira trava.
import { describe, it, expect } from "vitest";
import { createHash } from "node:crypto";
import { readFileSync, readdirSync } from "node:fs";
import { resolve } from "node:path";

const F = resolve(__dirname, "../../extensao-crm/fonte"), m = JSON.parse(readFileSync(resolve(F, "manifest.json"), "utf8"));

describe("extensão do CRM", () => {
  it("só pede a barra lateral e o servidor do painel; nenhum código dentro de outra página", () => {
    expect(m.permissions).toEqual(["sidePanel"]); expect(m.host_permissions).toEqual(["__SERVIDOR__/*"]);
    for (const k of ["content_scripts", "optional_permissions", "optional_host_permissions", "externally_connectable", "web_accessible_resources"]) expect(m[k], k).toBeUndefined();
    for (const f of readdirSync(F).filter((x) => x.endsWith(".js"))) expect(readFileSync(resolve(F, f), "utf8"), f).not.toMatch(/whatsapp\.com|chrome\.(tabs|scripting|webRequest|debugger)/);
  });
  it("o painel só abre dentro desta extensão (o código dela sai da chave do manifest)", () => {
    const id = createHash("sha256").update(Buffer.from(m.key, "base64")).digest("hex").slice(0, 32).replace(/./g, (c) => String.fromCharCode(97 + parseInt(c, 16)));
    expect(readFileSync(resolve(__dirname, "../publico/_headers"), "utf8")).toContain(`/painel/*\n  Content-Security-Policy: frame-ancestors 'self' chrome-extension://${id}`);
  });
});
