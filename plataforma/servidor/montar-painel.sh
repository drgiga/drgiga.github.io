#!/usr/bin/env bash
# Monta o painel servido pelo servidor: prévia (painel-previa) + camada real (publico/painel/real.js) -> publico/painel/index.html
set -euo pipefail
cd "$(dirname "$0")"
../painel-previa/build.sh >/dev/null
python3 - <<'PY'
import pathlib
h = pathlib.Path("../painel-previa/dist/index.html").read_text(encoding="utf-8")
assert h.count("</body>") == 1 and h.count("window.__qa={") == 1
# a prévia guarda tudo dentro de um bloco; expõe só o necessário para a camada real (no mesmo ponto em que expõe o __qa)
h = h.replace("window.__qa={", "window.__painel={S,render,go,IMG,toast};window.__qa={")
v = __import__("hashlib").sha256(pathlib.Path("publico/painel/real.js").read_bytes()).hexdigest()[:8]
h = h.replace("</body>", f'<script src="/painel/real.js?v={v}"></script>\n</body>')
h = h.replace("<head>", '<head><meta name="robots" content="noindex">', 1)
pathlib.Path("publico/painel/index.html").write_text(h, encoding="utf-8")
PY
echo "publico/painel/index.html pronto"
