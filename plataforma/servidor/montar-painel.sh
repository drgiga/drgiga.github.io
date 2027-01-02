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
h = h.replace("window.__qa={", "window.__painel={CAL,AUTOM,ATL,BIP,CLI,PED,FILA,NIV,CMP,sw,INI,FIN,euSou,crmAbrir,crmMexeu,S,TEMAS,render,go,IMG,toast,closeSheet,pedSheet,FLOW,stOf,V,ph,card,sheet,pseg,I,olSt,rorOk,STAT,nextSt,precRec,pndMotivo,precoCentral:prCentralCard};window.__qa={")
# Imagens fora da página (28/12): embutidas, eram baixadas de novo a cada abertura do painel. Em arquivo próprio, com o nome tirado do conteúdo,
# o celular guarda (ver _headers) e só baixa quando a tela mostra. A logo fica na página: aparece junto com o topo.
import base64, hashlib as _h, json as _j, shutil
_t = pathlib.Path("../painel-previa/fonte/img.json").read_text(encoding="utf-8").strip()
_d = pathlib.Path("publico/painel/img"); shutil.rmtree(_d, ignore_errors=True); _d.mkdir()
_novo = {}
for k, u in _j.loads(_t).items():
    tipo, _, b64 = u.partition(";base64,")
    if k == "logo": _novo[k] = u; continue
    assert tipo in ("data:image/webp", "data:image/png", "data:image/jpeg"), f"imagem {k}: tipo inesperado"
    dados = base64.b64decode(b64, validate=True); nome = _h.sha256(dados).hexdigest()[:12] + "." + tipo.rsplit("/", 1)[1]
    (_d / nome).write_bytes(dados); _novo[k] = "/painel/img/" + nome
assert h.count(_t) == 1
h = h.replace(_t, _j.dumps(_novo))
# Catálogo de exemplo da prévia (30/12): o painel real usa os produtos da loja (ljProds), então a lista fixa não vai para o ar.
import re as _r2
h, _n = _r2.subn(r"(?m)^const LJ_CATALOGO=\[.*\];$", "const LJ_CATALOGO=[];", h); assert _n == 1
# Linhas que são só comentário ficam na fonte e não vão para o ar (29/12): a página estava no limite de 1 MB do teste de abertura.
# É por linha e não entende o código: em texto de várias linhas (entre crases), nunca comece uma linha com "// " ou "/*", porque ela some do painel sem aviso.
import re as _re
h = _re.sub(r"(?m)^[ \t]*/\*(?:(?!\*/)[\s\S])*\*/[ \t]*\n", "", h); h = _re.sub(r"(?m)^[ \t]*// [^\n]*\n", "", h)
# Também saem o recuo das linhas e o comentário no fim da linha, "código; // comentário" (30/12), pelo mesmo limite. Só quando o comentário não tem aspas nem crase:
# assim nunca corta um texto. Quem escrever "; // " no fim da linha de um texto entre crases perde esse pedaço.
h = _re.sub(r"(?m)(?<=[;,{}])[ \t]+// [^\n'\"`]*$", "", h); h = _re.sub(r"(?m)^[ \t]+", "", h)
# Nos estilos, saem também os comentários e as quebras de linha entre regras (30/12), pelo mesmo limite. Só dentro de <style>.
h = _re.sub(r"(<style[^>]*>)(.*?)(</style>)", lambda m: m[1] + _re.sub(r"(?<=[{};,])\n[ \t]*", "", _re.sub(r"/\*[^*]*\*+(?:[^/*][^*]*\*+)*/", "", m[2])) + m[3], h, flags=_re.S)
v = __import__("hashlib").sha256(pathlib.Path("publico/painel/real.js").read_bytes()).hexdigest()[:8]
vc = __import__("hashlib").sha256(pathlib.Path("publico/painel/clube.js").read_bytes()).hexdigest()[:8]
vb = __import__("hashlib").sha256(pathlib.Path("publico/painel/copia.js").read_bytes()).hexdigest()[:8]
vw = __import__("hashlib").sha256(pathlib.Path("publico/painel/aviseme.js").read_bytes()).hexdigest()[:8]
va = __import__("hashlib").sha256(pathlib.Path("publico/painel/avisos.js").read_bytes()).hexdigest()[:8]
vq = __import__("hashlib").sha256(pathlib.Path("publico/painel/equipe.js").read_bytes()).hexdigest()[:8]
vs = __import__("hashlib").sha256(pathlib.Path("publico/painel/assistente.js").read_bytes()).hexdigest()[:8]
vo = __import__("hashlib").sha256(pathlib.Path("publico/painel/cancelar.js").read_bytes()).hexdigest()[:8]
ve = __import__("hashlib").sha256(pathlib.Path("publico/painel/envio.js").read_bytes()).hexdigest()[:8]
vm = __import__("hashlib").sha256(pathlib.Path("publico/painel/automacoes.js").read_bytes()).hexdigest()[:8]
vl = __import__("hashlib").sha256(pathlib.Path("publico/painel/fila.js").read_bytes()).hexdigest()[:8]
vk = __import__("hashlib").sha256(pathlib.Path("publico/painel/clientes.js").read_bytes()).hexdigest()[:8]
vd = __import__("hashlib").sha256(pathlib.Path("publico/painel/pedidos.js").read_bytes()).hexdigest()[:8]
vt = __import__("hashlib").sha256(pathlib.Path("publico/painel/atalhos.js").read_bytes()).hexdigest()[:8]
vp = __import__("hashlib").sha256(pathlib.Path("publico/painel/comprovante.js").read_bytes()).hexdigest()[:8]
vn = __import__("hashlib").sha256(pathlib.Path("publico/painel/aniversario.js").read_bytes()).hexdigest()[:8]
vi = __import__("hashlib").sha256(pathlib.Path("publico/painel/inicio.js").read_bytes()).hexdigest()[:8]
vv = __import__("hashlib").sha256(pathlib.Path("publico/painel/voltar.js").read_bytes()).hexdigest()[:8]
vz = __import__("hashlib").sha256(pathlib.Path("publico/painel/bipar.js").read_bytes()).hexdigest()[:8]
vj = __import__("hashlib").sha256(pathlib.Path("publico/painel/janela.js").read_bytes()).hexdigest()[:8]
vj = __import__("hashlib").sha256(pathlib.Path("publico/painel/calendario.js").read_bytes()).hexdigest()[:8]
vf = __import__("hashlib").sha256(pathlib.Path("publico/painel/financeiro.js").read_bytes()).hexdigest()[:8]
h = h.replace("</body>", f'<script src="/painel/real.js?v={v}" onerror="__naoAbriu(\'O painel não carregou inteiro. Confira a internet.\')"></script>\n<script src="/painel/clube.js?v={vc}"></script>\n<script src="/painel/copia.js?v={vb}"></script>\n<script src="/painel/avisos.js?v={va}"></script>\n<script src="/painel/assistente.js?v={vs}"></script>\n<script src="/painel/equipe.js?v={vq}"></script>\n<script src="/painel/cancelar.js?v={vo}"></script>\n<script src="/painel/envio.js?v={ve}"></script>\n<script src="/painel/automacoes.js?v={vm}"></script>\n<script src="/painel/fila.js?v={vl}"></script>\n<script src="/painel/clientes.js?v={vk}"></script>\n<script src="/painel/pedidos.js?v={vd}"></script>\n<script src="/painel/aniversario.js?v={vn}"></script>\n<script src="/painel/inicio.js?v={vi}"></script>\n<script src="/painel/calendario.js?v={vj}"></script>\n<script src="/painel/financeiro.js?v={vf}"></script>\n<script src="/painel/voltar.js?v={vv}"></script>\n<script src="/painel/bipar.js?v={vz}"></script>\n<script src="/painel/janela.js?v={vj}"></script>\n<script src="/painel/comprovante.js?v={vp}"></script>\n<script src="/painel/aviseme.js?v={vw}"></script>\n<script src="/painel/atalhos.js?v={vt}"></script>\n</body>')
h = h.replace("<head>", '<head><meta name="robots" content="noindex">', 1)
# Nada de exemplo no painel real (25/12): sem o aviso de prévia, e com uma capa até o real.js trazer os dados da loja (ele tira a capa).
import re
h, n = re.subn(r'<div class="demo">.*?</div>\n', "", h, count=1); assert n == 1 and h.count("<body>") == 1
h = h.replace("<body>", """<body class="rl-abrindo">
<style>body.rl-abrindo>:not(#rl-abrindo):not(#rl-login){visibility:hidden!important}
#rl-abrindo{position:fixed;inset:0;z-index:9000;background:#f4f4f2;color:#5f5f66;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:14px;padding:24px;text-align:center;font:600 15px/1.4 Inter,system-ui,sans-serif}
#rl-abrindo i{width:30px;height:30px;box-sizing:border-box;border-radius:50%;border:3px solid #0000001a;border-top-color:#d90429;animation:rlabre .9s linear infinite}
#rl-abrindo.parou i{display:none}#rl-abrindo button{display:none;border:0;border-radius:10px;background:#111;color:#fff;font:inherit;padding:12px 18px}#rl-abrindo.demora button{display:block}
@keyframes rlabre{to{transform:rotate(1turn)}}@media(prefers-reduced-motion:reduce){#rl-abrindo i{animation-duration:4s}}</style>
<div id="rl-abrindo" role="status"><i></i><span>Abrindo o painel...</span><button onclick="location.reload()">Tentar de novo</button></div>
<script>window.__naoAbriu=function(m){var c=document.getElementById("rl-abrindo");if(!c)return;c.classList.add("demora","parou");c.querySelector("span").textContent=m};
setTimeout(function(){var c=document.getElementById("rl-abrindo");if(!c||c.classList.contains("parou"))return;c.classList.add("demora");c.querySelector("span").textContent="Está demorando mais que o normal. Confira a internet."},15000)</script>""")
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
