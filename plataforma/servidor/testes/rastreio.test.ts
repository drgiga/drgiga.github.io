// Rastreio de transportadora/Correios na página "Acompanhe seu pedido" (Fernando, 20/12).
import { describe, it, expect, beforeAll, afterAll } from "vitest";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { ambiente } from "./ambiente";
import { importar } from "../src/catalogo";
import { criarPedido, mudarSituacao } from "../src/pedidos";
import { tokenAcompanhar, acompanhar } from "../src/entrega";
import { classificar, registrarRastreio, salvarInfoRastreio } from "../src/rastreio";

const dados = JSON.parse(readFileSync(resolve(__dirname, "./amostra/dados.json"), "utf8"));
const [prod, sab] = dados.produtos.filter((p: any) => p.at !== false && !p.pc && p.v?.length).flatMap((p: any) => p.v.map((v: any) => [p, v])).sort((a: any, b: any) => (b[1].st ?? 0) - (a[1].st ?? 0))[0];
let env: any, fim: any;
async function pedido(entrega: "entrega" | "retirada" = "entrega") {
  const p = await criarPedido(env, { name: "Ana Lima", phone: "81955554444", items: [{ productId: prod.id, flavor: sab.l, qty: 1 }], delivery: "retirada", paymentMethod: "pix" } as any);
  if (entrega === "entrega") await env.DB.prepare("UPDATE pedidos SET entrega='entrega', endereco='{}' WHERE id=?").bind(p.id).run();
  return p.id as string;
}
const ver = async (id: string) => acompanhar(env, await tokenAcompanhar(env, id));
const feitos = (d: any) => d.passos.filter((p: any) => p.feito).map((p: any) => p.k);

beforeAll(async () => { ({ env, fim } = await ambiente()); await importar(env, dados, "teste"); }, 60_000);
afterAll(async () => fim?.());

describe("rastreio de transportadora", () => {
  it("lê as frases do rastreio", () => {
    expect(classificar("Objeto postado")).toBe("postado");
    expect(classificar("Objeto em trânsito - por favor aguarde")).toBe("transito");
    expect(classificar("Objeto encaminhado para Unidade de Tratamento")).toBe("transito");
    expect(classificar("Objeto saiu para entrega ao destinatário")).toBe("saiu");
    expect(classificar("Objeto entregue ao destinatário")).toBe("entregue");
    expect(classificar("Objeto não entregue - destinatário ausente")).toBe("problema");
    expect(classificar("Etiqueta emitida")).toBe("info");
  });
  it("etapas estilo iFood: Postado → A caminho → Saiu → Entregue, com código e histórico; muda a situação sozinho", async () => {
    const id = await pedido();
    await mudarSituacao(env, id, "separando", "dono");
    await expect(registrarRastreio(env, id, [{ descricao: "Objeto postado" }], "auto", "sistema")).rejects.toThrow(/Postado/);
    await mudarSituacao(env, id, "postado", "dono", { rastreio: "AB123456789BR" });
    let d = await ver(id);
    expect(d.passos.map((p: any) => p.k)).toEqual(["recebido", "separando", "postado", "em_transito", "saiu", "entregue"]);
    expect(feitos(d)).toEqual(["recebido", "separando", "postado"]);
    expect(d.rastreio).toEqual({ codigo: "AB123456789BR", empresa: null, url: "https://rastreamento.correios.com.br/app/index.php" });

    const r = await registrarRastreio(env, id, [
      { em: "2026-12-21T12:00:00Z", descricao: "Objeto postado", local: "Recife/PE" },
      { em: "2026-12-22T09:00:00Z", descricao: "Objeto em trânsito - por favor aguarde", local: "Recife/PE" },
    ], "auto", "sistema");
    expect(r).toMatchObject({ novos: 2, situacao: "em_transito" });
    expect((await registrarRastreio(env, id, [{ em: "2026-12-22T09:00:00Z", descricao: "Objeto em trânsito - por favor aguarde" }], "auto", "sistema")).novos).toBe(0); // repetido
    d = await ver(id);
    expect(feitos(d)).toEqual(["recebido", "separando", "postado", "em_transito"]);
    expect(d.historico[0].descricao).toMatch(/trânsito/);

    await registrarRastreio(env, id, [{ em: "2026-12-23T08:00:00Z", descricao: "Objeto não entregue - destinatário ausente" }], "auto", "sistema");
    d = await ver(id);
    expect(d.problema).toMatch(/ausente/);
    expect(d.situacao).toBe("em_transito");

    await registrarRastreio(env, id, [{ em: "2026-12-24T08:00:00Z", descricao: "Objeto saiu para entrega ao destinatário" }], "auto", "sistema");
    d = await ver(id);
    expect(d.problema).toBeNull();
    expect(feitos(d)).toContain("saiu");
    expect(d.passos.find((p: any) => p.k === "saiu").em).toBe("2026-12-24T08:00:00.000Z");

    await registrarRastreio(env, id, [{ em: "2026-12-24T15:00:00Z", descricao: "Objeto entregue ao destinatário" }], "auto", "sistema");
    d = await ver(id);
    expect(d.situacao).toBe("entregue");
    expect(feitos(d)).toHaveLength(6);
    expect(JSON.stringify(d)).not.toMatch(/81955554444|Lima/); // sem telefone nem sobrenome
  });
  it("transportadora com link próprio; link inválido é recusado", async () => {
    const id = await pedido();
    await mudarSituacao(env, id, "separando", "dono");
    await mudarSituacao(env, id, "postado", "dono", { rastreio: "JADLOG-998877" });
    await expect(salvarInfoRastreio(env, id, { empresa: "Jadlog", url: "http://x" }, "dono")).rejects.toThrow(/https/);
    await salvarInfoRastreio(env, id, { empresa: "Jadlog", url: "https://www.jadlog.com.br/tracking?c=998877" }, "dono");
    const d = await ver(id);
    expect(d.rastreio).toEqual({ codigo: "JADLOG-998877", empresa: "Jadlog", url: "https://www.jadlog.com.br/tracking?c=998877" });
  });
  it("loja pode mudar à mão: Postado → Em trânsito → Entregue; retirada e motoboy seguem as etapas deles", async () => {
    const id = await pedido();
    await mudarSituacao(env, id, "separando", "dono");
    await mudarSituacao(env, id, "postado", "dono", { rastreio: "AB000000001BR" });
    await mudarSituacao(env, id, "em_transito", "dono");
    await mudarSituacao(env, id, "entregue", "dono");
    expect((await ver(id)).situacao).toBe("entregue");
    const ret = await pedido("retirada");
    expect((await ver(ret)).passos.map((p: any) => p.k)).toEqual(["recebido", "separando", "pronto_retirada", "retirado"]);
    const mot = await pedido();
    expect((await ver(mot)).passos.map((p: any) => p.k)).toEqual(["recebido", "separando", "saiu_entrega", "entregue"]);
    await expect(registrarRastreio(env, ret, [{ descricao: "Objeto postado" }], "loja", "dono")).rejects.toThrow(/entrega/);
  });
});
