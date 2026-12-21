// Conferência automática do código do servidor (src/): acusa nomes que não existem e importações sobrando.
import globals from "globals";
export default [
  {
    files: ["src/**/*.js"],
    languageOptions: {
      ecmaVersion: "latest",
      sourceType: "module",
      globals: { ...globals.serviceworker, ...globals.es2024 }
    },
    rules: {
      "no-undef": "error",
      "no-unused-vars": ["warn", { args: "none", caughtErrors: "none", varsIgnorePattern: "^_" }],
      "no-redeclare": "error",
      "no-const-assign": "error",
      "no-import-assign": "error",
      "no-dupe-keys": "error",
      "no-unreachable": "error"
    }
  }
];
