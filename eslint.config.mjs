// Conferência automática do código.
// 1) Servidor (src/, exceto src/telas): acusa nomes que não existem e importações sobrando.
// 2) Painel e Área do Paciente: confere os arquivos MONTADOS (as partes de src/telas/ juntas),
//    porque as partes enxergam as variáveis umas das outras e só fazem sentido juntas.
import globals from "globals";
import fs from "node:fs";
import * as acorn from "acorn";

const regras = {
  "no-undef": "error",
  "no-unused-vars": ["warn", { args: "none", caughtErrors: "none", varsIgnorePattern: "^_" }],
  "no-redeclare": "error",
  "no-const-assign": "error",
  "no-import-assign": "error",
  "no-dupe-keys": "error",
  "no-unreachable": "error"
};

// O painel são 4 arquivos que dividem nomes: o que admin.js declara e o que algum deles põe em window.X.
const PAINEL = ["admin.js", "admin-ui.js", "admin-horarios.js", "admin-pacotes.js"];
const nomesPainel = {};
for (const arq of PAINEL) {
  const s = fs.readFileSync(new URL(arq, import.meta.url), "utf8");
  if (arq === "admin.js")
    for (const n of acorn.parse(s, { ecmaVersion: "latest" }).body) {
      if (n.type === "FunctionDeclaration") nomesPainel[n.id.name] = "writable";
      if (n.type === "VariableDeclaration") for (const d of n.declarations) nomesPainel[d.id.name] = "writable";
    }
  for (const m of s.matchAll(/window\.([A-Za-z_$][\w$]*)\s*=[^=]/g)) nomesPainel[m[1]] = "writable";
}
const navegador = {
  ...globals.browser,
  ...globals.es2024,
  YAUI: "readonly",
  YAPK: "readonly",
  qrcode: "readonly",
  turnstile: "readonly"
};

export default [
  {
    files: ["src/**/*.js"],
    ignores: ["src/telas/**"],
    languageOptions: {
      ecmaVersion: "latest",
      sourceType: "module",
      globals: { ...globals.serviceworker, ...globals.es2024 }
    },
    rules: regras
  },
  {
    files: ["paciente-inline.js"],
    languageOptions: { ecmaVersion: "latest", sourceType: "script", globals: navegador },
    rules: regras
  },
  {
    files: PAINEL,
    languageOptions: { ecmaVersion: "latest", sourceType: "script", globals: { ...navegador, ...nomesPainel } },
    rules: {
      ...regras,
      "no-redeclare": ["error", { builtinGlobals: false }],
      // o que admin.js declara no topo é usado pelos outros 3 arquivos
      "no-unused-vars": ["warn", { vars: "local", args: "none", caughtErrors: "none" }]
    }
  }
];
