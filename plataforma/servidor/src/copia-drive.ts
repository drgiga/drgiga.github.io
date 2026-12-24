// Código que o dono cola no Google (script.google.com) para o Drive buscar a cópia todo dia. Roda na conta dele, não aqui.
// Sem crase nem cifrão-chave no texto: ele é montado por este modelo. Se falhar, o próprio Google manda e-mail ao dono do script.
export const PASTA = "Dr. Giga - Cópias de segurança";
export function codigoDoDrive(servidor: string, chave: string) {
  return `// Cópia de segurança do Dr. Giga. Não mostre este código a ninguém: ele tem a chave dos seus dados.
var SERVIDOR = ${JSON.stringify(servidor)};
var CHAVE = ${JSON.stringify(chave)};
var PASTA = ${JSON.stringify(PASTA)};

function ligar() {
  ScriptApp.getProjectTriggers().forEach(function (g) { ScriptApp.deleteTrigger(g); });
  ScriptApp.newTrigger("copiar").timeBased().everyDays(1).atHour(4).create();
  copiar();
}

function copiar() {
  var cab = { Authorization: "Bearer " + CHAVE };
  var r = UrlFetchApp.fetch(SERVIDOR + "/api/copia", { method: "post", headers: cab, muteHttpExceptions: true });
  if (r.getResponseCode() !== 200) throw new Error("A cópia não veio. Código " + r.getResponseCode());
  var arq = r.getBlob().setContentType("application/x-gzip");
  var texto = Utilities.ungzip(arq).getDataAsString("UTF-8");
  if (texto.slice(-20000).indexOf('\\n{"fim":') < 0) throw new Error("A cópia veio incompleta e não foi guardada.");
  var hoje = Utilities.formatDate(new Date(), "America/Recife", "yyyy-MM-dd");
  var bytes = arq.getBytes().length;
  var pasta = pastaDaCopia();
  var velhas = pasta.getFilesByName("drgiga-" + hoje + ".gz"), repetidas = [];
  while (velhas.hasNext()) repetidas.push(velhas.next());
  pasta.createFile(arq.setName("drgiga-" + hoje + ".gz"));
  repetidas.forEach(function (f) { f.setTrashed(true); });
  UrlFetchApp.fetch(SERVIDOR + "/api/copia/guardada", { method: "post", headers: cab, contentType: "application/json", payload: JSON.stringify({ bytes: bytes }) });
  limpar(pasta);
  Logger.log("Pronto! Cópia guardada na pasta " + PASTA);
}

function pastaDaCopia() {
  var p = DriveApp.getFoldersByName(PASTA);
  return p.hasNext() ? p.next() : DriveApp.createFolder(PASTA);
}

// Guarda os últimos 30 dias e, dos meses anteriores, a do dia 1º por 1 ano. Só mexe nos arquivos da cópia.
function limpar(pasta) {
  var arqs = pasta.getFiles();
  while (arqs.hasNext()) {
    var f = arqs.next(), m = /^drgiga-(\\d{4}-\\d{2}-(\\d{2}))\\.gz$/.exec(f.getName());
    if (!m) continue;
    var dias = (Date.now() - new Date(m[1] + "T12:00:00Z").getTime()) / 86400000;
    if (dias > 366 || (dias > 31 && m[2] !== "01")) f.setTrashed(true);
  }
}
`;
}
