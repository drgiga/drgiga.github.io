// A barra é só uma moldura: dentro dela abre o próprio painel, no modo barra (?barra=1). As telas, os dados e o login são os do painel,
// então toda melhoria do CRM aparece aqui sem reinstalar. O endereço vem do manifest: é o único que a extensão pode acessar.
const SERVIDOR = chrome.runtime.getManifest().host_permissions[0].replace(/\/\*$/, "");
const quadro = document.getElementById("painel"), aviso = document.getElementById("aviso");

async function abrir() {
  aviso.hidden = true;
  try {
    const r = await fetch(SERVIDOR + "/painel/versao.json", { cache: "no-store", signal: AbortSignal.timeout(15000) });
    if (!r.ok) throw new Error("resposta " + r.status);
    quadro.src = SERVIDOR + "/painel/?barra=1#crm";
  } catch (e) { console.warn(e); aviso.hidden = false; }
}
document.getElementById("denovo").onclick = abrir;
addEventListener("online", () => { if (!aviso.hidden) abrir(); });
abrir();
