// Calcula um pedido com o código do SERVIDOR (plataforma/servidor/src/preco.ts) usando o dados.json da raiz.
// Uso: bun calc-servidor.ts '<json do PedidoEntrada>'  → imprime o resultado em JSON.
// Serve para o teste de navegador comparar o total da mensagem do WhatsApp (loja) com o do servidor.
import { readFileSync, existsSync } from "node:fs";
import { resolve } from "node:path";
import { calcularPedido } from "../../servidor/src/preco";
const RAIZ = resolve(import.meta.dir, "../../..");
const dados = JSON.parse(readFileSync(process.env.DADOS_JSON ?? resolve(RAIZ, "dados.json"), "utf8"));
const inp = JSON.parse(process.argv[2]);
const r = await calcularPedido(dados, inp, {
  hoje: new Intl.DateTimeFormat("en-CA", { timeZone: "America/Recife" }).format(new Date()),
  jaComprou: async () => false,
  usosCupom: async () => 0,
  coordsCep: async (cep) => {
    const f = resolve(RAIZ, "cep", `${cep.slice(0, 2)}${Number(cep[2]) < 5 ? "a" : "b"}.json`);
    if (!existsSync(f)) return null;
    const row = JSON.parse(readFileSync(f, "utf8"))?.r?.[cep.slice(2)];
    return row && typeof row[3] === "number" ? { lat: row[3] / 1e4, lng: row[4] / 1e4 } : null;
  },
});
console.log(JSON.stringify(r));
