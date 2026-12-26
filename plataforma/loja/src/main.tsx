import { QueryClientProvider } from "@tanstack/react-query";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { App } from "./App";
import { spaceQueryClient } from "./shim/sdk-client";
import { startPackedImageResolver } from "./shim/local-api";
import { startPullToRefresh } from "./shim/pull-to-refresh";
import { startBannerFx } from "./shim/banner-fx";
import { startDelightUi } from "./shim/delight-ui";
import { startNovidades } from "./shim/novidades";
import { startNovidades2 } from "./shim/novidades2";
import { startClube } from "./shim/clube";
import { startPedidosPendentes } from "./shim/painel-pedido";
import { PagamentoRetorno } from "./shim/pagamento-retorno";
import { PagamentoDentroDaLoja } from "./shim/pagamento-dentro";

const rootEl = document.querySelector<HTMLElement>("[data-generated-space-root]");
if (!rootEl) throw new Error("missing root");
// Rolagem nativa da página (puxar para atualizar no celular): sem o
// atributo, o app usa document.scrollingElement como quem rola.
rootEl.removeAttribute("data-generated-space-root");
rootEl.id = "drgiga-app";
// O app guarda e restaura a posição sozinho (vitrine <-> produto).
try {
  history.scrollRestoration = "manual";
} catch {
  /* navegador antigo */
}
startPackedImageResolver();
startPullToRefresh();
startBannerFx();
startDelightUi();
startNovidades();
startNovidades2();
startClube();
startPedidosPendentes();
createRoot(rootEl).render(
  <StrictMode>
    <QueryClientProvider client={spaceQueryClient}>
      <div className="hatch-space-root" data-hatch-space-root>
        <App />
        <PagamentoRetorno />
        <PagamentoDentroDaLoja />
      </div>
    </QueryClientProvider>
  </StrictMode>,
);
