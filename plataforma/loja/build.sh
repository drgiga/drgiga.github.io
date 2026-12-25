#!/usr/bin/env bash
# Compila a loja a partir desta pasta: src/ -> dist/app.js e dist/app.css
# Requisitos: Node 20+ e bun (https://bun.sh). Uso: plataforma/loja/build.sh [--verificar]
# Para publicar uma mudança da loja use o preparar.sh, que chama este aqui e põe o app.js na raiz (ROTEIRO.md).
#   --verificar  compara dist/app.js e dist/app.css com os arquivos publicados na raiz do repositório.
set -euo pipefail
cd "$(dirname "$0")"
[ -d node_modules ] || npm ci --no-audit --no-fund
rm -rf dist && mkdir -p dist
bun build src/main.tsx --outdir dist --minify --target browser --define 'process.env.NODE_ENV="production"' --entry-naming 'app.js' >/dev/null
npx @tailwindcss/cli -i src/site.css -o dist/app.css --minify 2>/dev/null
ls -la dist
if [ "${1:-}" = "--verificar" ]; then
  for f in app.js app.css; do
    if cmp -s "dist/$f" "../../$f"; then echo "IGUAL  $f"; else echo "DIFERENTE  $f (dist/$f x /$f)"; fi
  done
fi
