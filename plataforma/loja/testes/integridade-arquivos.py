#!/usr/bin/env python3
"""Confere, sem navegador, se tudo que a loja referencia existe no repositório (auditoria 21/12).
Uso: python3 plataforma/loja/testes/integridade-arquivos.py   (na raiz ou em qualquer pasta)
Sai com código 1 se achar problema."""
import hashlib, json, os, re, sys
R = os.environ.get("RAIZ_SITE") or os.path.abspath(os.path.join(os.path.dirname(__file__), "../../.."))
os.chdir(R)
prob = []
d = json.load(open("dados.json", encoding="utf-8"))
prods = d["produtos"]
ids, skus = set(), {}
for p in prods:
    if p["id"] in ids: prob.append(f"id repetido {p['id']}")
    ids.add(p["id"])
    if p.get("sku") in skus: prob.append(f"SKU repetido {p['sku']} (ids {skus[p['sku']]} e {p['id']})")
    skus[p.get("sku")] = p["id"]
    for k in ("pr",):
        if not isinstance(p.get(k), int) or p[k] < 0: prob.append(f"{p['sku']}: preço inválido {p.get(k)}")
    if p.get("pp") is not None and not (isinstance(p["pp"], int) and 0 < p["pp"] < p["pr"]): prob.append(f"{p['sku']}: promoção inválida pp={p.get('pp')} pr={p['pr']}")
    imgs = [p.get("img")] + list(p.get("g") or []) + [v.get("img") for v in p.get("v") or []]
    for u in filter(None, imgs):
        m = re.match(r"^(g/\d+\.json)#(\d+)$", u)
        if m:
            f = m.group(1)
            if not os.path.exists(f): prob.append(f"{p['sku']}: pacote {f} não existe")
            else:
                n = len(json.load(open(f)))
                if int(m.group(2)) >= n: prob.append(f"{p['sku']}: {u} fora do pacote ({n} fotos)")
        elif not u.startswith(("http", "data:")) and not os.path.exists(u): prob.append(f"{p['sku']}: imagem {u} não existe")
    labels = [v.get("l") for v in p.get("v") or []]
    if len(labels) != len(set(labels)): prob.append(f"{p['sku']}: sabor repetido")
    for v in p.get("v") or []:
        if v.get("st") is not None and (not isinstance(v["st"], int) or v["st"] < 0): prob.append(f"{p['sku']}/{v.get('l')}: estoque inválido {v.get('st')}")
# o ?v= do index.html é o do arquivo que está ao lado; número velho = celular com o estilo ou o programa antigo guardado (30/12)
pagina = open("index.html", encoding="utf-8").read()
for f in ("app.js", "app.css"):
    v = hashlib.sha256(open(f, "rb").read()).hexdigest()[:8]
    if f"{f}?v={v}" not in pagina: prob.append(f"index.html com o ?v= antigo do {f} (certo: {v}); rodar plataforma/loja/preparar.sh")
desc = json.load(open("descricoes.json", encoding="utf-8"))
for p in prods:
    if p.get("d") and str(p["id"]) not in desc: prob.append(f"{p['sku']}: marcado com descrição (d) mas sem texto em descricoes.json")
cfg = d["config"]
cats = {c.get("chave") or c.get("key") for c in cfg.get("categorias", [])} if isinstance(cfg.get("categorias"), list) else None
# páginas de SEO
sm = open("sitemap.xml", encoding="utf-8").read()
for u in re.findall(r"<loc>https://drgigasuplementos\.com\.br/([^<]*)</loc>", sm):
    f = os.path.join(u, "index.html") if u.endswith("/") or u == "" else u
    if not os.path.exists(f or "index.html"): prob.append(f"sitemap aponta para {u} sem arquivo")
ativos = [p for p in prods if p.get("at") is not False]
pags = set(os.listdir("produto"))
semPagina = [p["sku"] for p in ativos if not any(x.endswith("-" + str(p["sku"]).lower()) for x in pags)]
if semPagina: prob.append(f"{len(semPagina)} produtos ativos sem página /produto/ (rodar _ferramentas/gerar-paginas.mjs): {semPagina[:10]}")
orfas = [x for x in pags if not any(x.endswith("-" + str(p["sku"]).lower()) for p in prods)]
if orfas: prob.append(f"{len(orfas)} páginas /produto/ de produto que não existe mais: {orfas[:10]}")
# cupons
for c in cfg.get("cupons", []):
    if c.get("tipo") == "fixed" and c.get("min") and c["valor"] >= c["min"]: prob.append(f"cupom {c['codigo']}: desconto >= mínimo")
for k in cfg.get("descontoQuantidade", {}).get("skus", []):
    if k not in skus: prob.append(f"leve mais: SKU {k} não existe no catálogo")
for k in (cfg.get("seloFormulaLimpa") or {}).get("skus", []):
    if k not in skus: prob.append(f"selo fórmula limpa: SKU {k} não existe")
for k in (cfg.get("subcategoriasExtrasPorSku") or {}):
    if k not in skus: prob.append(f"tipos extras: SKU {k} não existe")
combos = json.load(open("combos.json", encoding="utf-8"))
for c in (combos.get("combos") or []):
    for it in c.get("itens", []):
        for k in it.get("skus", []):
            if k not in skus: prob.append(f"combo {c.get('id')}: SKU {k} não existe")
print(f"{len(prods)} produtos ({len(ativos)} ativos), {len(pags)} páginas de produto, {len(desc)} descrições")
for x in prob: print("PROBLEMA:", x)
print("OK: nenhum problema" if not prob else f"{len(prob)} problema(s)")
sys.exit(1 if prob else 0)
