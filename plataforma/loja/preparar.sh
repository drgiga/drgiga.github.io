#!/usr/bin/env bash
# Depois de mexer em plataforma/loja/src: compila, põe o app.js na raiz e troca o ?v= (senão o celular mostra a versão velha).
# Uso: plataforma/loja/preparar.sh   → depois é só fazer o commit de tudo. O site só muda quando isso entra na branch "oficial".
# app.css: o do ar NÃO sai do fonte (docs/auditoria, F-005). Não é copiado aqui; se precisar de classe nova, acrescente na raiz e avise.
set -euo pipefail
cd "$(dirname "$0")"
./build.sh >/dev/null
if cmp -s dist/app.js ../../app.js; then echo "app.js igual: nada a preparar"; exit 0; fi
cp dist/app.js ../../app.js
V=$(sha256sum dist/app.js | cut -c1-8)
sed -i -E "s/(app\.js\?v=)[0-9a-zA-Z]+/\1$V/" ../../index.html
echo "app.js e index.html prontos (?v=$V). As páginas de produto e categoria são geradas na publicação."
