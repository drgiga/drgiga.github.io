// Conferência do link dos clientes antigos no site real, sem mostrar o código (o log é público).
// uso: wrangler d1 execute drgiga --remote --json --command "SELECT cupom, tipo FROM parceiros" > c_links.json && node conferir-link-clientes.mjs c_links.json
import { readFileSync } from "node:fs";
const ps = JSON.parse(readFileSync(process.argv[2], "utf8"))[0].results, enc = new TextEncoder();
const site = await (await fetch("https://drgiga.github.io/dados.json?t=" + Date.now())).json(), saida = [];
for (const p of ps) {
  const k = await crypto.subtle.importKey("raw", enc.encode(String(p.cupom).toUpperCase()), "PBKDF2", false, ["deriveBits"]);
  const b = new Uint8Array(await crypto.subtle.deriveBits({ name: "PBKDF2", hash: "SHA-256", salt: enc.encode("cupom-reservado-v1"), iterations: 10_000 }, k, 384));
  const selo = Buffer.from(b.slice(0, 16)).toString("hex"), c = site.config.cupons.find((x) => x.selo === selo);
  if (!c) { console.log(p.tipo, "SEM CUPOM NO SITE"); continue; }
  const aes = await crypto.subtle.importKey("raw", b.slice(16, 48), "AES-GCM", false, ["decrypt"]), cru = Buffer.from(c.dados, "base64");
  const o = JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({ name: "AES-GCM", iv: cru.subarray(0, 12) }, aes, cru.subarray(12))));
  console.log(p.tipo, { ativo: o.ativo, valor: o.valor, produtos: o.skus.length, pcts: o.pcts, byo20: o.skus.includes("BYO20"), sollo: o.skus.includes("SOL013"), pagina: p.tipo === "cli" ? o.pagina : { marca: o.pagina.marca } });
  saida.push(JSON.stringify([o.valor, [...o.skus].sort(), Object.entries(o.pcts).sort()]));
}
console.log("mesmos descontos em todos os links:", new Set(saida).size === 1);
