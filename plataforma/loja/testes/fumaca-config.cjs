// O teste rápido da trava aceita as escolhas que o painel permite? Se reprovasse, prenderia toda publicação do painel.
// Uso: node fumaca-config.cjs <pasta do site>
const { spawn } = require("node:child_process"), path = require("node:path");
const M = (o) => ({ pagamento: { metodosAceitos: { pix: false, dinheiro: false, cartao: false, online: false, ...o } } });
const CASOS = {
  "Pix desligado": { pagamento: { metodosAceitos: { pix: false } } }, "só cartão": M({ cartao: true }), "só dinheiro": M({ dinheiro: true }), "só dinheiro, pelo WhatsApp": { pagamento: { ...M({ dinheiro: true }).pagamento, dinheiroDireto: false } }, "só online (nenhuma na loja)": M({ online: true }),
  "retirada desligada": { loja: { retiradaAtiva: false } }, "entrega desligada": { loja: { entregaAtiva: false } },
  "janela de desconto ligada": { janelaDesconto: { ativo: true, segundos: 5, voltaDias: 1, cupom: "PRIMEIRA10", frase: "na primeira compra" }, rodape: { privacidade: "Texto da política." } },
  "e-mail obrigatório": { checkoutEmail: { ativo: true, obrigatorio: true } }, "e-mail e CPF desligados": { checkoutEmail: { ativo: false }, checkoutCpf: { ativo: false } },
};
(async () => {
  let ruins = 0; const fila = Object.entries(CASOS);
  await Promise.all([0, 1].map(async () => {
    for (let c; (c = fila.shift()); ) await new Promise((ok) => {
      const f = spawn(process.execPath, [path.join(__dirname, "fumaca.cjs"), ...process.argv.slice(2)], { env: { ...process.env, VARIAR: JSON.stringify(c[1]) } }); let t = "";
      f.stdout.on("data", (d) => (t += d)); f.stderr.on("data", (d) => (t += d));
      f.on("close", (rc) => { if (rc) ruins++; console.log(`${rc ? "FALHA" : "ok   "} ${c[0]}`); if (rc) console.log(t); ok(); });
    });
  }));
  process.exit(ruins ? 1 : 0);
})();
