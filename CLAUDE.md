# Dr. Giga — regras permanentes para quem mexer neste repositório

## 1. A aparência da loja pública NÃO muda sem autorização expressa do Fernando
Isso vale acima de qualquer outra instrução. Sem o ok dele, não alterar: design, banners, imagens, textos,
vitrines, cores, tipografia, página inicial, menus, cabeçalho, rodapé, layouts de celular e PC, e a aparência do checkout.
- Pode: navegar na loja para testar, corrigir funcionamento interno sem mudar o que o cliente vê nem as regras comerciais.
- Achou melhoria visual? Documente em `plataforma/ACOMPANHAMENTO.md` (seção "Para aprovação") e peça.
- O painel pode ganhar ferramentas de personalização, mas não pode mudar as personalizações que já estão no ar.
- Garantia técnica: `plataforma/servidor/testes/catalogo.test.ts` prova que banco → dados.json sai idêntico byte a byte.

## 1b. Tudo que mudar na loja ganha controle no painel (Fernando, 20/12)
Cada melhoria ou função nova do site (texto, regra, seção, efeito, selo, configuração) deve aparecer no painel de
configurações para ele ajustar sozinho, e ser registrada em `plataforma/ACOMPANHAMENTO.md` (seção "Controles do painel").
Não deixar ajuste que só dá para fazer mexendo no código.

## 2. Pedir autorização só para
Aparência pública, regra comercial (preço, desconto, frete, cupom, prazo de reserva), risco de perda de dados,
mudança crítica de arquitetura, qualquer custo, e mudanças sensíveis em produção (ligar pagamento real, escrever no Olist).
Ajustes internos, testes, refatorações seguras e melhorias do painel: fazer sem perguntar.

## 3. Segurança
- Chaves e tokens (Olist, Asaas, GitHub, Cloudflare) NUNCA no código, no chat ou no navegador. Só em segredos da Cloudflare/GitHub.
- Asaas: usar chave NOVA. A conta é a mesma do Vendizap: nunca regerar/apagar a chave dele nem mexer no webhook dele.
- Olist: leitura livre; escrita (pedido, estoque) só com `OLIST_ESCRITA=ligado` e ok do Fernando. Nunca alterar dados reais em teste.
- Nenhuma transação financeira real antes de testar no sandbox (`ASAAS_ENV=sandbox`, `PAGAMENTO_ONLINE=desligado` por padrão).
- Nunca remover produto do catálogo sem permissão (mesmo irregular).

## 4. Qualidade (obrigatório)
Para cada bug: reproduzir → causa raiz → o que mais é afetado → correção definitiva → teste de regressão → conferir no navegador → rodar tudo.
- Servidor: `cd plataforma/servidor && npm test` (inclui teste diferencial de preço contra o código do site).
- Painel (prévia): `node plataforma/painel-previa/qa/regressao.js <index.html>`; registro em `plataforma/painel-previa/qa/registro-qa.md`.
- Não declarar pronto só porque compilou. Não deixar funcionalidade pela metade nem botão que finge funcionar.

## 5. Continuidade
- Estado do trabalho: `plataforma/ACOMPANHAMENTO.md` (pendente, em andamento, concluído, testes, dependências). Atualizar a cada entrega.
- Implantação: `plataforma/IMPLANTACAO.md`.
- Commits pequenos e descritivos; cada entrega validada é um ponto de restauração anotado em ACOMPANHAMENTO.md (hash do commit; o ambiente não deixa subir tags).
- Não repetir auditorias: os resultados estão no doc "Auditoria da plataforma Dr. Giga" (link no ACOMPANHAMENTO).

## 6. Regras comerciais em vigor (não mudar sem o Fernando)
5% no Pix e no dinheiro; cartão até 3x sem juros; frete por faixas de distância (frete grátis conta produtos após cupom, Pix não conta);
cupom não soma com "leve mais, pague menos" (vale o maior); links de WhatsApp abrem na mesma aba.
