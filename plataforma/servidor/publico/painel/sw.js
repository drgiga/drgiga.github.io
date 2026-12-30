// Recebe o aviso de pedido com o painel fechado (26/12). Não guarda página nem dado nenhum: o painel continua vindo sempre do servidor.
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (e) => e.waitUntil(self.clients.claim()));
const paginas = () => self.clients.matchAll({ type: "window", includeUncontrolled: true });
self.addEventListener("push", (e) => {
  let d = {};
  try { d = e.data.json(); } catch { /* o iPhone exige mostrar algo a cada aviso */ }
  e.waitUntil(Promise.all([
    self.registration.showNotification(d.titulo || "Pedido na loja", { body: d.texto || "Abra o painel para ver.", tag: d.tag || "pedido", icon: "/painel/logo-app-192.png", lang: "pt-BR", data: { url: d.url || "/painel/" } }),
    Number.isInteger(d.n) && self.navigator.setAppBadge ? self.navigator.setAppBadge(d.n).catch(() => {}) : null,
    paginas().then((l) => l.forEach((p) => p.postMessage({ aviso: "novo" }))),
  ]));
});
self.addEventListener("notificationclick", (e) => {
  e.notification.close();
  const url = new URL(e.notification.data?.url || "/painel/", self.location.origin);
  e.waitUntil(paginas().then(async (l) => {
    const p = l.find((x) => new URL(x.url).pathname.startsWith("/painel/"));
    if (!p) return self.clients.openWindow(url.href);
    await p.focus().catch(() => {});
    p.postMessage({ aviso: "abrir", pedido: url.searchParams.get("pedido"), lembrete: url.searchParams.get("lembrete"), avise: url.searchParams.has("avise") });
  }));
});
