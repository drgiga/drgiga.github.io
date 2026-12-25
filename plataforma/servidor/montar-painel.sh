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
h = h.replace("window.__qa={", "window.__painel={S,TEMAS,render,go,IMG,toast,closeSheet,pedSheet,FLOW,stOf,V,ph,card,sheet,pseg,I,olSt,rorOk};window.__qa={")
v = __import__("hashlib").sha256(pathlib.Path("publico/painel/real.js").read_bytes()).hexdigest()[:8]
vc = __import__("hashlib").sha256(pathlib.Path("publico/painel/clube.js").read_bytes()).hexdigest()[:8]
vb = __import__("hashlib").sha256(pathlib.Path("publico/painel/copia.js").read_bytes()).hexdigest()[:8]
h = h.replace("</body>", f'<script src="/painel/real.js?v={v}"></script>\n<script src="/painel/clube.js?v={vc}"></script>\n<script src="/painel/copia.js?v={vb}"></script>\n</body>')
h = h.replace("<head>", '<head><meta name="robots" content="noindex">', 1)
# Jeito de aplicativo (Fernando, 22/12): sem zoom nenhum e, na Tela de Início do iPhone, abre em tela cheia com ícone próprio.
vp = '<meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1">'
assert h.count(vp) == 1
h = h.replace(vp, '<meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no">'
  '<link rel="manifest" href="/painel/manifest.webmanifest"><meta name="theme-color" content="#111111">'
  '<meta name="apple-mobile-web-app-capable" content="yes"><meta name="mobile-web-app-capable" content="yes">'
  '<meta name="apple-mobile-web-app-status-bar-style" content="black"><meta name="apple-mobile-web-app-title" content="Painel">'
  '<link rel="apple-touch-icon" href="/painel/logo-app-180.png"><link rel="icon" href="/painel/logo-app-192.png">')
h = h.replace("<title>Painel Dr. Giga (prévia)</title>", "<title>Painel Dr. Giga</title>", 1)  # o painel real não é a prévia (Fernando confundiu, 22/12)
# versão do painel (22/12): o painel aberto compara com /painel/versao.json e se atualiza sozinho (app na Tela de Início do iPhone)
import hashlib, json
ver = hashlib.sha256(h.encode("utf-8")).hexdigest()[:10]
h = h.replace("<head>", f'<head><meta name="painel-versao" content="{ver}">', 1)
pathlib.Path("publico/painel/index.html").write_text(h, encoding="utf-8")
pathlib.Path("publico/painel/versao.json").write_text(json.dumps({"v": ver}), encoding="utf-8")
PY
echo "publico/painel/index.html pronto"
