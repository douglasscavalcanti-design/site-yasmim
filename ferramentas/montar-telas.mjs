// Monta os arquivos do painel (admin.js, admin-ui.js) e da Área do Paciente (paciente-inline.js)
// a partir das partes em src/telas/, na ordem de src/telas/montagem.json.
// Cada parte é um pedaço do mesmo programa (não é um módulo): as partes de um bloco "iife"
// ficam dentro da mesma função e enxergam as variáveis umas das outras, como antes.
// Uso: node ferramentas/montar-telas.mjs            (gera os arquivos)
//      node ferramentas/montar-telas.mjs --conferir (falha se algum não estiver igual ao que src/telas gera)
import fs from "node:fs";
const ROOT = new URL("../", import.meta.url).pathname;
const PASTA = ROOT + "src/telas/";
const montagem = JSON.parse(fs.readFileSync(PASTA + "montagem.json", "utf8"));
const recuar = (t) =>
  t
    .split("\n")
    .map((l) => (l ? "  " + l : l))
    .join("\n");

export function montar(alvo) {
  const partes = [
    "/* ARQUIVO GERADO a partir de src/telas/ — não edite aqui. Edite as partes e rode: node ferramentas/montar-telas.mjs */"
  ];
  for (const b of montagem[alvo]) {
    if (b.nota) partes.push(b.nota);
    const corpo = b.partes.map((p) => fs.readFileSync(PASTA + p, "utf8").replace(/\s+$/, "") + "\n").join("\n");
    partes.push(b.iife ? '(function () {\n  "use strict";\n' + recuar(corpo) + "})();" : corpo.replace(/\s+$/, ""));
  }
  return partes.join("\n") + "\n";
}

if (process.argv[1] && import.meta.url.endsWith(process.argv[1].split("/").pop())) {
  const conferir = process.argv.includes("--conferir");
  let erro = false;
  for (const alvo of Object.keys(montagem)) {
    const novo = montar(alvo);
    if (conferir) {
      const atual = fs.existsSync(ROOT + alvo) ? fs.readFileSync(ROOT + alvo, "utf8") : "";
      if (atual !== novo) {
        console.log("FALHA: " + alvo + " não corresponde a src/telas. Rode: node ferramentas/montar-telas.mjs");
        erro = true;
      } else console.log("OK    " + alvo + " corresponde a src/telas");
    } else {
      fs.writeFileSync(ROOT + alvo, novo);
      console.log(alvo + " gerado (" + Math.round(novo.length / 1024) + " KB).");
    }
  }
  if (erro) process.exit(1);
}
