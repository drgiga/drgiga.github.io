# Ambiente de teste
Cópia separada da loja, do painel e do servidor. Serve para experimentar uma branch antes de ela entrar na `oficial`.
Endereço: https://drgiga-teste.drgiga.workers.dev/teste/ (login do painel: `teste@exemplo.com`; a senha está com o Fernando).

## Usar
- **No computador ou na sessão do Claude, sem subir nada** (vale até mudança sem commit):
  `node plataforma/teste/local.mjs` e abrir http://localhost:8787/teste/ (senha `teste-local-123`). Precisa de Node 22.13+ e bun.
- **No ar, para o Fernando ver no celular:** um commit na branch do seu tópico com `[teste]` na mensagem, já em cima da `oficial` mais nova.
  Sem mudança para gravar: `git commit --allow-empty -m "Mostrar no teste: carrinho novo [teste]"`. O workflow "Ambiente de teste" confere e sobe.
  Só cabe uma versão por vez: vale o último pedido. Antes de pedir, abra `/teste/` e veja se outro tópico está usando.
- **Conferência automática:** `NODE_PATH=$PWD/plataforma/servidor/node_modules SENHA=teste-local-123 node plataforma/teste/conferir.cjs`
- **Recomeçar do zero:** botão em `/teste/`. Apaga o que foi feito no teste e volta os produtos para a cópia da loja daquela subida.

Passar no teste não publica nada na loja: o caminho continua sendo o `ROTEIRO.md` (supervisor e depois `oficial`).

## Por que não alcança a loja de verdade
1. Servidor, banco (D1) e KV próprios, chamados `drgiga-teste`. O workflow para se os ids forem os de verdade.
2. Nenhuma chave real: sem Olist, Asaas, InfinitePay, GitHub nem código de instalação.
3. `saida.ts` recusa toda chamada do servidor para fora. O GitHub é simulado: o botão Publicar grava no banco de teste.
4. `montar.mjs` troca os endereços de verdade pelos de teste e para se sobrar algum. O WhatsApp vira uma tela com a mensagem.
5. O navegador só deixa a página falar com o próprio teste e com a busca de CEP.

## Não dá para testar aqui
Olist, pagamento online, cópia no Drive, cupom de parceiro que já existe (vai cifrado no site; crie um no painel de teste) e tarefas de cada minuto.
Clientes e pedidos são exemplos: nunca copiar dado de cliente para cá.
Banco com migração de uma branch que mudou depois: se der erro, apagar só o banco `drgiga-teste` na Cloudflare; a próxima subida cria outro.
