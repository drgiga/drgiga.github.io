#!/usr/bin/env bash
# Monta a prévia do painel: fonte/painel.tpl.html + fonte/img.json -> dist/index.html
# Uso: plataforma/painel-previa/build.sh   (depois: node plataforma/painel-previa/qa/regressao.js plataforma/painel-previa/dist/index.html)
set -euo pipefail
cd "$(dirname "$0")"
mkdir -p dist
python3 - <<'PY'
import pathlib
tpl = pathlib.Path("fonte/painel.tpl.html").read_text(encoding="utf-8")
img = pathlib.Path("fonte/img.json").read_text(encoding="utf-8").strip()
assert tpl.count("/*IMG*/") == 1, "marcador /*IMG*/ precisa aparecer uma vez"
pathlib.Path("dist/index.html").write_text(tpl.replace("/*IMG*/", img), encoding="utf-8")
PY
echo "dist/index.html pronto"
