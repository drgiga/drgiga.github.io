// Mede a página inicial (servidor local na raiz, porta 8080): arquivos, KB por tipo, FCP e LCP. Celular com 4G e CPU lenta simulados; PC sem limite.
// Uso: node plataforma/loja/testes/medir-desempenho.cjs
const { chromium, devices } = require('playwright');
(async () => {
  const b = await chromium.launch();
  for (const [nome, opts, rede] of [['celular-4g', devices['iPhone 13'], true], ['pc', { viewport: { width: 1366, height: 768 } }, false]]) {
    const ctx = await b.newContext(opts); const p = await ctx.newPage();
    await p.route(/viacep|brasilapi|google\.|fonts\.g/, r => r.abort());
    const cdp = await ctx.newCDPSession(p);
    if (rede) { await cdp.send('Network.enable'); await cdp.send('Network.emulateNetworkConditions', { offline: false, latency: 150, downloadThroughput: 1.6e6 / 8 * 10, uploadThroughput: 750e3 / 8 * 10 }); await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 }); }
    let bytes = 0, reqs = 0; const porTipo = {};
    p.on('response', async r => { try { const s = (await r.body()).length; bytes += s; reqs++; const t = r.request().resourceType(); porTipo[t] = (porTipo[t] || 0) + s; } catch {} });
    await p.addInitScript(() => { window.__lcp = 0; new PerformanceObserver(l => { for (const e of l.getEntries()) window.__lcp = e.startTime; }).observe({ type: 'largest-contentful-paint', buffered: true }); });
    const t0 = Date.now(); await p.goto('http://localhost:8080/', { waitUntil: 'load' }); const load = Date.now() - t0;
    await p.waitForTimeout(3000);
    const m = await p.evaluate(() => { const n = performance.getEntriesByType('navigation')[0]; const fcp = performance.getEntriesByName('first-contentful-paint')[0]; return { dcl: Math.round(n.domContentLoadedEventEnd), fcp: Math.round(fcp?.startTime || 0), lcp: Math.round(window.__lcp) }; });
    console.log(nome, JSON.stringify({ loadMs: load, ...m, reqs, KB: Math.round(bytes / 1024), porTipoKB: Object.fromEntries(Object.entries(porTipo).map(([k, v]) => [k, Math.round(v / 1024)])) }));
    await ctx.close();
  }
  await b.close();
})();
