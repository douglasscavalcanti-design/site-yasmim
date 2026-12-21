// Monta o _worker.js (um arquivo só, como o Cloudflare Pages pede) a partir da pasta src/.
// Uso: node ferramentas/montar-worker.mjs          (gera o _worker.js)
//      node ferramentas/montar-worker.mjs --conferir (falha se o _worker.js não estiver igual ao que src/ gera)
import { build } from "esbuild";
import fs from "node:fs";
const ROOT = new URL("../", import.meta.url).pathname;
const r = await build({
  entryPoints: [ROOT + "src/index.js"],
  bundle: true,
  format: "esm",
  platform: "neutral",
  target: "es2022",
  write: false,
  legalComments: "none",
  charset: "utf8",
  banner: { js: "// ARQUIVO GERADO a partir de src/ — não edite aqui. Edite src/ e rode: node ferramentas/montar-worker.mjs" }
});
const novo = r.outputFiles[0].text;
const alvo = ROOT + "_worker.js";
if (process.argv.includes("--conferir")) {
  const atual = fs.existsSync(alvo) ? fs.readFileSync(alvo, "utf8") : "";
  if (atual !== novo) {
    console.log("FALHA: o _worker.js não corresponde a src/. Rode: node ferramentas/montar-worker.mjs");
    process.exit(1);
  }
  console.log("OK    _worker.js corresponde a src/");
} else {
  fs.writeFileSync(alvo, novo);
  console.log("_worker.js gerado (" + Math.round(novo.length / 1024) + " KB).");
}
