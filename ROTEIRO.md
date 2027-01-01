# Roteiro de toda tarefa (vale para qualquer tópico)

A versão oficial do código é a branch **`oficial`**. Tudo sai dela e volta para ela. Não existe outra "mais nova".

| O que muda | Onde mexer | Como vai ao ar |
|---|---|---|
| Loja (telas, textos, regras) | `plataforma/loja/src`, depois `plataforma/loja/preparar.sh` | Sozinho, quando entra na `oficial` (workflow "Loja: testar e publicar") |
| Servidor e painel | `plataforma/servidor`, `plataforma/painel-previa/fonte` | Sozinho, quando entra na `oficial` (workflow "Servidor") |
| Preço, estoque, cupom, frete, banner | **Pelo painel** | O painel grava no `dados.json` do ar |

## Os 8 passos
1. **Anotar** em uma frase o que vai mudar, e se mexe em visual, regra comercial, dados ou custo (aí precisa do ok do Fernando).
2. **Partir da oficial:** `git fetch origin oficial && git merge origin/oficial` na branch do seu tópico.
3. **Mostrar imagem** antes, se o cliente ou o Fernando vai ver diferença. Esperar o ok.
4. **Fazer**, em commits pequenos.
5. **Testar** o que mudou (comandos abaixo). Defeito corrigido ganha teste.
   Para usar loja e painel juntos sem tocar em nada de verdade: ambiente de teste (`plataforma/teste/LEIA-ME.md`).
6. **Supervisor:** mandar o commit e o que deve acontecer ao tópico "Supervisionar código e estrutura do site" e esperar o ok.
7. **Publicar:** só o tópico "Juntar código numa versão oficial" grava na `oficial` (decisão do Fernando, 23/12). Mande a ele o commit, em cima da
   `oficial` mais nova, com o ok do supervisor. Ele leva (`git push origin HEAD:oficial`, sem forçar), acompanha o workflow até ficar verde e avisa.
   Quem fez a mudança confere no ar.
8. **Registrar** em `plataforma/ACOMPANHAMENTO.md`: o que mudou e o commit anterior (para voltar atrás).

**Voltar atrás:** `git revert <commit>` na `oficial`. Passa pelos mesmos testes e publica de novo. Rodar de novo um workflow antigo não funciona: é recusado.

**Função nova no painel que grava foto em outra pasta ou opção nova no checkout:** ajustar `publicar/regras.mjs` e `testes/fumaca-config.cjs`.

## Nunca
- Editar o `app.js` ou o `app.css` da raiz à mão: os dois saem de `plataforma/loja/src` pelo `preparar.sh`, e a publicação recusa se não baterem.
- Gravar código direto na branch do Pages (`claude/project-thread-3nnckl`). Ela só recebe a publicação automática e o painel. A trava recusa o resto.
- Copiar o `dados.json` da `oficial` para o ar: o do ar é mais novo. O da raiz serve só para abrir a loja no computador.
- Desligar, pular ou afrouxar teste para conseguir publicar.
- Segredo, chave ou dado de cliente no repositório: ele é público.

## Testes
```
cd plataforma/servidor && ./montar-painel.sh && npx vitest run --no-file-parallelism   # servidor e painel (compile a loja antes, para o teste do clube rodar)
export NODE_PATH=$PWD/node_modules; cd ../..
node plataforma/loja/testes/fumaca.cjs .                    # rápido: abre a loja e manda um pedido de teste
python3 -m http.server 8080 &                               # os próximos precisam da loja aberta nesta porta
node plataforma/loja/testes/precos-loja-x-servidor.cjs cel  # preço da loja = preço do servidor (cel, pc)
node plataforma/loja/testes/qa-jornada.cjs cel              # compra completa (cel, pc)
node plataforma/loja/testes/avaliacoes.cjs                  # avaliações: página do pedido, produto, cartões e página inicial
node plataforma/loja/testes/comparar-visual.cjs             # a aparência mudou?
git show origin/oficial:app.js > /tmp/antigo.js               # mudou só por dentro? compara telas, carrinho, frete, cupom e pedido, passo a passo
node plataforma/loja/testes/comparar-jornada.cjs /tmp/antigo.js   # (usa o app.js do build.sh; não precisa do servidor na 8080)
#   mexeu em classe ou estilo? git show origin/oficial:app.css > /tmp/antigo.css; CSS=plataforma/loja/dist/app.css CSS_ANTIGO=/tmp/antigo.css VP=cel,tablet,pc antes do node
```

## Como a trava funciona
1. `loja-publicar.yml` (na `oficial`) compila, testa e só então grava na branch do Pages.
2. `loja-no-ar.yml` (na branch do Pages; cópia oficial em `plataforma/loja/publicar/`) confere cada gravação, inclusive as do painel: código igual ao da
   `oficial`, dados válidos e pedido de teste. Só então o site é trocado. Reprovou: continua a última versão boa,
   e o painel mostra em vermelho "A última publicação não foi ao ar" depois de 15 minutos.
3. Isso depende de Settings > Pages > Source = **GitHub Actions**. Em "Deploy from a branch" a trava só avisa. **Ligado em 23/12/2026 às 23h58 (Recife).**
   Emergência (GitHub Actions fora do ar): voltar para "Deploy from a branch", branch `claude/project-thread-3nnckl`, pasta `/`.
