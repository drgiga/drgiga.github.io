# CRM ao lado do WhatsApp Web (extensão do Chrome)

Barra lateral do Chrome que abre o **próprio painel** no modo barra (`/painel/?barra=1#crm`). Mesmas telas, dados, login e regras do CRM: o que melhora no painel
aparece aqui sem reinstalar. O código das telas fica em `painel-previa/fonte/painel.tpl.html`, preso a `BARRA` (`barAtender`, `barCliente`, `barMenu`).

## Limite combinado com o Fernando (28/12)
Não lê as conversas, não reconhece quem está na tela, não preenche nem envia. A pessoa busca o cliente, copia e cola.
Os termos do WhatsApp Business App (seção 5, vigentes desde 23/09/2026) proíbem extrair dados do aplicativo e usar programa que interaja com ele sem autorização.
Por isso a extensão só tem as permissões `sidePanel` e o endereço do painel. **Não acrescentar** `tabs`, `scripting`, `content_scripts` nem endereço do WhatsApp:
`servidor/testes/extensao-crm.test.ts` reprova.

## Montar
`node plataforma/extensao-crm/empacotar.mjs teste` (ou `real`, ou um endereço, como http://localhost:8787) → `.pronta/<nome>.zip`.
`real` só depois do CRM no ar, do supervisor e do ok do Fernando.

## Instalar no computador
1. Extrair o zip numa pasta que não vai ser apagada (o Chrome lê a extensão dali).
2. `chrome://extensions` → ligar **Modo do desenvolvedor** → **Carregar sem compactação** → escolher a pasta que tem o `manifest.json`.
3. Ícone de quebra-cabeça → alfinete em "CRM Dr. Giga". Clicar no ícone abre e fecha a barra.

O Modo do desenvolvedor precisa ficar ligado; desligado, o Chrome desativa a extensão.
Trocar de teste para real: mesma pasta, arquivos novos, e o botão de recarregar em `chrome://extensions`. O código da extensão não muda (vem da `key` do manifest).

## Detalhes
- O cookie de login é `SameSite=Strict`; funciona na barra porque a extensão tem permissão sobre o endereço do painel. Quem já entrou no painel já entra na barra.
- `servidor/publico/_headers`: o painel só pode ser aberto dentro dele mesmo ou desta extensão (`frame-ancestors`).
- Inteligência artificial (outro tópico): a sugestão entra em `crmPronta`, no lugar do texto pronto, e assim aparece no painel e na barra.
