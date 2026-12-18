// V31 — Restaurar uma cópia de segurança baixada pelo painel (Financeiro > Cópia de segurança).
//
// Gera um arquivo .sql com todos os dados da cópia. Ele é aplicado num banco D1 NOVO e vazio
// (nunca por cima do banco em uso sem antes baixar outra cópia), depois de o site ter aberto
// uma vez nesse banco para criar as tabelas.
//
// Uso:
//   node ferramentas/restaurar-copia.mjs copia-yasmim-AAAA-MM-DD.json [comprovantes-AAAA-MM.json ...] > restaurar.sql
//   npx wrangler d1 execute <banco> --remote --file=restaurar.sql
//
// O que NÃO volta (de propósito, por segurança): senhas e acessos dos pacientes, sessões abertas,
// convites, inscrições de aviso no celular e chaves internas. Depois de restaurar, a Yasmim envia um
// novo convite de acesso para cada paciente pelo painel.
// Comprovantes: os que estão no armazenamento de arquivos (R2) continuam lá e voltam a abrir sozinhos;
// os que estavam dentro do banco voltam a partir dos arquivos "comprovantes-AAAA-MM.json".
import fs from 'node:fs';

export function gerarSql(copia, arquivos = []) {
  if (!copia || copia.tipo !== 'copia-yasmim' || !copia.tabelas) throw new Error('Arquivo não é uma cópia de segurança do painel (copia-yasmim).');
  const dados = new Map();
  for (const a of arquivos) {
    if (!a || a.tipo !== 'copia-yasmim-comprovantes') throw new Error('Arquivo de comprovantes inválido.');
    for (const x of a.arquivos || []) if (x.dados) dados.set(Number(x.id), x.dados);
  }
  const q = v => v === null || v === undefined ? 'NULL' : typeof v === 'number' ? (Number.isFinite(v) ? String(v) : 'NULL') : typeof v === 'boolean' ? (v ? '1' : '0') : "'" + String(v).replace(/'/g, "''") + "'";
  const nomeOk = n => /^[a-z_][a-z0-9_]*$/.test(n);
  const out = ['-- Restauração da cópia gerada em ' + new Date(copia.gerado).toISOString()];
  for (const [t, linhas] of Object.entries(copia.tabelas)) {
    if (!nomeOk(t)) throw new Error('Nome de tabela inesperado: ' + t);
    out.push('DELETE FROM ' + t + ';');
    for (const r0 of linhas) {
      const r = { ...r0 };
      if (t === 'comprovantes') { r.arquivo = null; r.arquivo_b64 = r.chave ? '' : (dados.get(Number(r.id)) || ''); }
      const cols = Object.keys(r).filter(nomeOk);
      const vals = cols.map(c => c === 'arquivo' && t === 'comprovantes' ? "X''" : q(r[c]));
      out.push('INSERT INTO ' + t + '(' + cols.join(',') + ') VALUES(' + vals.join(',') + ');');
    }
  }
  return out.join('\n') + '\n';
}

if (import.meta.url === 'file://' + process.argv[1]) {
  const [principal, ...extras] = process.argv.slice(2);
  if (!principal) { console.error('Uso: node ferramentas/restaurar-copia.mjs copia.json [comprovantes-*.json ...] > restaurar.sql'); process.exit(2); }
  const ler = f => JSON.parse(fs.readFileSync(f, 'utf8'));
  process.stdout.write(gerarSql(ler(principal), extras.map(ler)));
}
