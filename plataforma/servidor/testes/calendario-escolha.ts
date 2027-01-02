/** Escolhe um período na janela "Escolher datas" do painel (publico/painel/calendario.js), tocando nos dias como a pessoa faz. Um dia só: passe uma data. */
export async function diasNoCalendario(p: any, botao: string, ...datas: string[]) {
  await p.click(botao); await p.waitForSelector(".calx");
  for (const d of datas) { const s = p.locator(".calx [data-cs]").last(); await s.selectOption(d.slice(0, 7)); await p.click(`.calx [data-cd="${d}"]`); }
}
