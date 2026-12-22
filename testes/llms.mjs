// V55: llms.txt (resumo do site para as IAs). Confere que existe, que é servido como texto,
// que os preços batem com o site e que não usa palavras proibidas.
import fs from "node:fs";
import os from "node:os";
const ROOT = new URL("../", import.meta.url).pathname;
let ok = 0, bad = 0;
const ck = (n, c, x) => { console.log((c ? "OK    " : "FALHA ") + n + (c ? "" : "  " + (x || ""))); c ? ok++ : bad++; };
const t = fs.readFileSync(ROOT + "llms.txt", "utf8");
const pk = fs.readFileSync(ROOT + "js/pacotes.js", "utf8");
ck("começa com o título (formato llms.txt)", /^# Yasmim Araújo/.test(t));
ck("tem o resumo em citação (>)", /^> /m.test(t));
ck("sem fisioterapia/fisioterapeuta/clínica", !/fisioterap|cl[ií]nica/i.test(t));
ck("sem dados pessoais (CPF, nascimento)", !/cpf|nascimento|\d{3}\.\d{3}\.\d{3}-\d{2}/i.test(t));
for (const [nome, v] of [["Relaxamento Terapêutico", 50], ["Alívio e Recuperação", 75], ["Recuperação Integrada", 100]])
  ck(nome + " a R$ " + v + " (igual ao site)", new RegExp(nome + "[^\\n]*R\\$ " + v + "\\.").test(t) && new RegExp('"' + nome + '",\\s*"[^"]+",\\s*' + v + "[,\\]]").test(pk));
const pad = pk.match(/PAD = \[\s*\[(\d+), (\d+), (\d+)\],\s*\[(\d+), (\d+), (\d+)\],\s*\[(\d+), (\d+), (\d+)\]/);
const br = (n) => "R$ " + Number(n).toLocaleString("pt-BR");
ck("preços dos pacotes iguais aos do site", !!pad && [0, 1, 2].every((i) => t.includes(br(pad[1 + i * 3]) + " / " + br(pad[2 + i * 3]) + " / " + br(pad[3 + i * 3]))), pad && pad.slice(1).join(","));
const links = [...t.matchAll(/\]\(https:\/\/yasmimaraujointegrativa\.com\.br(\/[^)]*)\)/g)].map((m) => m[1]);
const sm = fs.readFileSync(ROOT + "sitemap.xml", "utf8");
ck("links das páginas existem no mapa do site", links.length >= 5 && links.filter((l) => l !== "/privacidade").every((l) => sm.includes("yasmimaraujointegrativa.com.br" + l + "<") || sm.includes("yasmimaraujointegrativa.com.br" + l + "</")), links.join(" "));
const w = fs.readFileSync(ROOT + "_worker.js", "utf8");
ck("servidor entrega /llms.txt como texto UTF-8", /"\/llms\.txt":\s*"text\/plain; charset=utf-8"/.test(w));
const TMP = fs.mkdtempSync(os.tmpdir() + "/yasmim-llms-");
fs.cpSync(ROOT + "src/base", TMP, { recursive: true });
fs.writeFileSync(TMP + "/package.json", '{"type":"module"}');
const { privado } = await import(TMP + "/resposta.js");
ck("/llms.txt liberado; robots.txt continua liberado", !privado("/llms.txt") && !privado("/robots.txt"));
ck("outros .txt continuam bloqueados (ex.: LEIA-ME, notas)", privado("/notas.txt") && privado("/LLMS.TXT.bak") && privado("/docs/llms.txt") && privado("/LEIA-ME-V30-PACOTES.txt"));
console.log("\n" + ok + " passaram; " + bad + " falharam.");
process.exit(bad ? 1 : 0);
