// Clicar no ícone abre (e fecha) a barra. É tudo o que roda por fora: nada aqui olha as páginas abertas.
chrome.sidePanel.setPanelBehavior({ openPanelOnActionClick: true }).catch((e) => console.error(e));
