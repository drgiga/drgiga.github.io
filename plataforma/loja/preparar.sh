#!/usr/bin/env bash
# Depois de mexer em plataforma/loja/src: compila, põe o app.js e o app.css na raiz e troca o ?v= (senão o celular mostra a versão velha).
# Uso: plataforma/loja/preparar.sh   → depois é só fazer o commit de tudo. O site só muda quando isso entra na branch "oficial".
# Os dois saem do código (24/12): nunca editar o app.js nem o app.css da raiz à mão.
set -euo pipefail
cd "$(dirname "$0")"
./build.sh >/dev/null
mudou=""
# o ?v= é conferido sempre, mesmo com o arquivo igual: numa junção o arquivo pode vir pronto e o index.html ficar com o número antigo (30/12)
for f in app.js app.css; do
  V=$(sha256sum "dist/$f" | cut -c1-8)
  cmp -s "dist/$f" "../../$f" && grep -qF "$f?v=$V" ../../index.html && continue
  cp "dist/$f" "../../$f"; mudou="$mudou $f (?v=$V)"
  sed -i -E "s/(${f/./\\.}\?v=)[0-9a-zA-Z]+/\1$V/" ../../index.html
done
if [ -z "$mudou" ]; then echo "app.js e app.css iguais: nada a preparar"; exit 0; fi
echo "Prontos, com o index.html:$mudou. As páginas de produto e categoria são geradas na publicação."
