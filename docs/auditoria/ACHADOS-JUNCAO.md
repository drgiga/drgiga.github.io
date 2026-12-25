# Achados ao juntar o código (23/12/2026)
Só anotados, nada disto foi mexido. Entram na revisão geral do supervisor. Nenhum afeta cliente, pedido ou estoque agora.

| # | Achado | Onde |
|---|---|---|
| J1 | O `app.css` do ar (279 KB) não sai do código-fonte (71 KB); classe nova precisa ser acrescentada à mão | `app.css`, F-005. Resolvido em 24/12 (pedaço 2 da divisão da loja) |
| J2 | `App.tsx` com quase toda a loja num arquivo só | `plataforma/loja/src/App.tsx` |
| J3 | O teste do clube na loja era pulado em silêncio no GitHub (a loja não era compilada lá). Agora roda na publicação da loja; no workflow do servidor continua pulado | `testes/clube-loja.test.ts` |
| J4 | Os testes do servidor usavam o `dados.json` da raiz: com o catálogo do ar, 16 falhavam. Passaram a usar uma amostra fixa | `plataforma/servidor/testes/amostra` |
| J5 | Páginas de teste ainda públicas no site | `/teste-entrega`, `/teste-leitor`, `/teste-pagamento` |
| J6 | `/ajustes` pede a chave do GitHub no navegador; o painel real já faz isso | `ajustes/`, F-016 |
| J7 | `servidor-conferir.yml` acumulou consultas de casos antigos, com datas e números de pedido fixos, e o registro dele é público | `.github/workflows` |
| J8 | `servidor-medir.yml` grava o modo da leitura do Olist conforme a 2ª linha do `.medir` (hoje "ligado", igual ao ar): mudar o arquivo sem querer muda o modo | `plataforma/servidor/.medir` |
| J9 | Documentos desatualizados (dizem que o servidor não está no ar) | `docs/PRODUCAO.md`, `plataforma/IMPLANTACAO.md`, começo do `ACOMPANHAMENTO.md` |
| J10 | Sobras: remendos já aplicados e fotos antigas sem uso | `plataforma/loja-mudancas/`, `c/` |
| J11 | Página velha de produto que trocou de nome (Maca Peruana, endereço com "byopure"): sai na primeira publicação e passa a abrir pelo `404.html`, com a mesma loja | `produto/` |
