// Presente de aniversário (Fernando, 30/12): um cupom só para aquele cliente, usado uma vez, com prazo curto. Nasce desligado:
// só funciona depois que o dono escolhe o desconto e o prazo no painel. O cupom entra na lista normal da loja com a marca
// `pessoal` e vai cifrado para o site (src/selo.ts). De quem ele é fica só na tabela cupons_pessoais, nunca no arquivo público.
import type { Env, Raw } from "./tipos";
import { Est } from "./estado-sync";
import { ErroUsuario, agora, auditar, soDigitos } from "./util";
import { hojeRecife } from "./pedidos";

const CHAVE = "aniversario:presente", MAX_PCT = 30, MAX_DIAS = 60, UM_ANO = 300; // o parabéns deste ano (300 dias, como no CRM)
export interface Presente { ativo: boolean; pct: number | null; dias: number | null }
const int = (v: unknown, a: number, z: number) => Number.isInteger(v) && (v as number) >= a && (v as number) <= z;
const mais = (dia: string, n: number) => new Date(Date.parse(dia + "T12:00:00Z") + n * 864e5).toISOString().slice(0, 10);

export async function lerPresente(env: Env): Promise<Presente> {
  const p: Raw = JSON.parse((await Est.get(env, CHAVE)) || "{}");
  return { ativo: p.ativo === true, pct: p.pct ?? null, dias: p.dias ?? null };
}
export async function salvarPresente(env: Env, b: Raw, por: string): Promise<Presente> {
  const novo: Presente = { ativo: b.ativo === true, pct: b.pct ?? null, dias: b.dias ?? null }, antes = await lerPresente(env);
  if ((novo.ativo || novo.pct != null) && !int(novo.pct, 1, MAX_PCT)) throw new ErroUsuario("Escolha o desconto do presente.", 400, "pct");
  if ((novo.ativo || novo.dias != null) && !int(novo.dias, 1, MAX_DIAS)) throw new ErroUsuario("Escolha por quantos dias o presente vale.", 400, "dias");
  await Est.put(env, CHAVE, JSON.stringify(novo));
  await auditar(env, por, "ajuste", "presenteAniversario", "alterar", antes, novo);
  return novo;
}

const LETRAS = "ABCDEFGHJKMNPQRSTUVWXYZ23456789"; // sem 0/O, 1/I/L: o cliente digita olhando a mensagem
function novoCodigo(nome: string) {
  const n = nome.trim().split(/\s+/)[0].normalize("NFD").replace(/[^a-zA-Z]/g, "").toUpperCase().slice(0, 10);
  // sorteio sem viés: descarta o que passaria do último múltiplo
  let s = ""; while (s.length < 5) { const b = crypto.getRandomValues(new Uint8Array(1))[0]; if (b < 248) s += LETRAS[b % 31]; }
  return (n.length >= 2 ? n : "NIVER") + s;
}

/** Um presente de cada vez na loja inteira: a lista de cupons é lida e gravada por completo, e dois ao mesmo tempo apagariam um ao outro.
 *  Quem travou e sumiu (servidor caiu) solta sozinho depois de 3 minutos. */
const VEZ = "aniversario:vez", espera = (ms: number) => new Promise((ok) => setTimeout(ok, ms));
async function naVez<T>(env: Env, f: () => Promise<T>): Promise<T> {
  const eu = crypto.randomUUID();
  for (let i = 0; ; i++) {
    const t = Date.now(), g = await env.DB.prepare("INSERT INTO estado_sync (chave, valor, em) VALUES (?1,?2,?3) ON CONFLICT(chave) DO UPDATE SET valor=excluded.valor, em=excluded.em WHERE estado_sync.valor='' OR estado_sync.em<?4")
      .bind(VEZ, eu, new Date(t).toISOString(), new Date(t - 180_000).toISOString()).run();
    if (g.meta.changes) break;
    if (i >= 20) throw new ErroUsuario("Outro presente está sendo criado agora. Espere um instante e tente de novo.", 409);
    await espera(500);
  }
  try { return await f(); }
  finally { await env.DB.prepare("UPDATE estado_sync SET valor='' WHERE chave=? AND valor=?").bind(VEZ, eu).run().catch(() => {}); }
}

/** Cria o cupom do cliente e publica a lista. Repetir o pedido devolve o mesmo cupom: um presente por ano para cada WhatsApp. */
export async function criarPresente(env: Env, b: Raw, por: string, cupons: () => Promise<Raw[]>, trocar: (l: Raw[]) => Promise<void>) {
  const cfg = await lerPresente(env);
  if (!cfg.ativo || !cfg.pct || !cfg.dias) throw new ErroUsuario("O presente de aniversário está desligado. O dono da loja liga em Ajustar o CRM.", 409);
  const tel = soDigitos(b.telefone), pct = b.pct ?? cfg.pct, dias = b.dias ?? cfg.dias;
  if (tel.length < 10 || tel.length > 13) throw new ErroUsuario("Este cliente está sem WhatsApp com DDD no cadastro.", 400);
  // quem atende pode dar menos do que o dono definiu, nunca mais
  if (!int(pct, 1, cfg.pct)) throw new ErroUsuario(`O desconto do presente vai até ${cfg.pct}%.`, 400, "pct");
  if (!int(dias, 1, cfg.dias)) throw new ErroUsuario(`O presente vale por até ${cfg.dias} dias.`, 400, "dias");
  return naVez(env, () => criarNaVez(env, b, { tel, pct, dias }, por, cupons, trocar));
}
async function criarNaVez(env: Env, b: Raw, { tel, pct, dias }: { tel: string; pct: number; dias: number }, por: string, cupons: () => Promise<Raw[]>, trocar: (l: Raw[]) => Promise<void>) {
  const fone8 = tel.slice(-8), hoje = hojeRecife(), lista = await cupons();
  const ja = await env.DB.prepare("SELECT codigo, pct, validade FROM cupons_pessoais WHERE fone8=? AND criado_em>=? ORDER BY criado_em DESC").bind(fone8, new Date(Date.now() - UM_ANO * 864e5).toISOString()).first<{ codigo: string; pct: number; validade: string }>();
  if (ja) {
    const usado = await env.DB.prepare("SELECT 1 FROM cupom_usos WHERE cupom=?").bind(ja.codigo).first();
    if (usado) throw new ErroUsuario(`Este cliente já usou o presente deste ano (${ja.codigo}).`, 409);
    if (ja.validade < hoje) throw new ErroUsuario(`O presente deste ano já foi criado (${ja.codigo}) e venceu.`, 409);
    if (lista.some((c) => c.codigo === ja.codigo)) return { ...ja, repetido: true };
    await env.DB.prepare("DELETE FROM cupons_pessoais WHERE codigo=?").bind(ja.codigo).run(); // ficou pela metade: não chegou à loja
  }
  const existe = new Set(lista.map((c) => String(c.codigo).toUpperCase()));
  let codigo = novoCodigo(String(b.nome ?? "")); while (existe.has(codigo)) codigo = novoCodigo(String(b.nome ?? ""));
  const validade = mais(hoje, dias);
  await env.DB.prepare("INSERT INTO cupons_pessoais (codigo, fone8, cliente, pct, validade, por, criado_em) VALUES (?,?,?,?,?,?,?)")
    .bind(codigo, fone8, String(b.cliente ?? "").slice(0, 40), pct, validade, por, agora()).run();
  try {
    // lê de novo na hora de gravar (a tela de Cupons ou um parceiro pode ter mudado a lista); os vencidos saem aqui, para ela não crescer a cada aniversário
    await trocar([...(await cupons()).filter((c) => !(c.pessoal && c.validade < hoje)), { codigo, tipo: "percent", valor: pct, primeira: false, ativo: true, validade, limite: 1, pessoal: true }]);
    if (!(await cupons()).some((c) => c.codigo === codigo)) throw new ErroUsuario("A lista de cupons mudou na mesma hora e o presente não entrou. Tente de novo.", 409);
  } catch (e) { await env.DB.prepare("DELETE FROM cupons_pessoais WHERE codigo=?").bind(codigo).run(); throw e; }
  await auditar(env, por, "cupom", codigo, "presente de aniversário", null, { pct, validade });
  return { codigo, pct, validade, repetido: false };
}

/** O cupom é deste WhatsApp? (8 últimos números, como no resto da loja) */
export async function cupomEDoCliente(env: Env, codigo: string, telefone: string) {
  const r = await env.DB.prepare("SELECT fone8 FROM cupons_pessoais WHERE codigo=?").bind(codigo.toUpperCase()).first<{ fone8: string }>();
  return !!r && r.fone8 === soDigitos(telefone).slice(-8);
}

/** Pedido que chega pelo WhatsApp: nunca é recusado, a loja é avisada e decide. */
export async function conferirPessoal(env: Env, cupom: Raw | null, telefone: string): Promise<string | null> {
  if (!cupom?.pessoal) return null;
  try {
    if (!(await cupomEDoCliente(env, cupom.codigo, telefone))) return `Confira o cupom: ${cupom.codigo} é presente de aniversário de outro cliente. Você decide se mantém o desconto.`;
    const u = await env.DB.prepare("SELECT p.numero FROM pedidos p WHERE p.cupom=? AND p.teste=0 AND p.situacao NOT IN ('cancelado','expirado','aguardando_pagamento') LIMIT 1").bind(cupom.codigo).first<{ numero: number }>();
    return u ? `Confira o cupom: ${cupom.codigo} vale uma vez só e já foi usado no pedido nº ${u.numero}. Você decide se mantém o desconto.` : null;
  } catch (e) { console.log("conferir cupom pessoal", String(e).slice(0, 200)); return null; }
}
