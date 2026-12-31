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
import path from 'node:path';
import { fileURLToPath } from 'node:url';

// V68: o D1 aceita até 100 mil bytes por comando. Textos grandes (comprovantes guardados no banco)
// entram vazios e são completados em pedaços, cada um bem abaixo desse limite.
export const LIMITE_COMANDO = 100000;
const PEDACO = 30000;
// Acessos que não devem voltar numa restauração (passkeys removidas reviveriam; aparelho da Yasmim muda).
const FORA = new Set(['passkeys', 'passkey_desafios', 'admin_push', 'portal_sessoes', 'portal_contas', 'portal_convites', 'push_inscricoes', 'portal_rate', 'rate_events', 'tentativas']);
const CHAVE = { fichas_saude: 'paciente_id', config: 'k', indicacoes: 'codigo', passkey_desafios: 'hash', migracoes: 'id' };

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
    if (FORA.has(t)) continue;
    out.push('DELETE FROM ' + t + ';');
    for (const r0 of linhas) {
      const r = { ...r0 };
      if (t === 'comprovantes') { r.arquivo = null; r.arquivo_b64 = r.chave ? '' : (dados.get(Number(r.id)) || ''); }
      const cols = Object.keys(r).filter(nomeOk);
      const grandes = cols.filter(c => typeof r[c] === 'string' && r[c].length > PEDACO);
      const chave = CHAVE[t] || 'id';
      if (grandes.length && (r[chave] === undefined || r[chave] === null)) throw new Error('Texto grande demais sem identificador na tabela ' + t);
      const vals = cols.map(c => c === 'arquivo' && t === 'comprovantes' ? "X''" : grandes.includes(c) ? "''" : q(r[c]));
      out.push('INSERT INTO ' + t + '(' + cols.join(',') + ') VALUES(' + vals.join(',') + ');');
      for (const c of grandes)
        for (let i = 0; i < r[c].length; i += PEDACO)
          out.push('UPDATE ' + t + ' SET ' + c + '=' + c + '||' + q(r[c].slice(i, i + PEDACO)) + ' WHERE ' + chave + '=' + q(r[chave]) + ';');
    }
  }
  const grande = out.find(l => Buffer.byteLength(l) >= LIMITE_COMANDO);
  if (grande) throw new Error('Um comando passou do limite do banco: ' + grande.slice(0, 60));
  return out.join('\n') + '\n';
}

// V68: antes comparava com 'file://' + caminho, o que nunca bate no Windows (C:\\...): o script terminava
// sem erro e gerava um arquivo vazio. Agora compara os caminhos de verdade.
export function ehPrincipal(url, arg, sistema = process.platform) {
  if (!arg) return false;
  const win = sistema === 'win32', P = win ? path.win32 : path.posix;
  const a = P.resolve(fileURLToPath(url, { windows: win })), b = P.resolve(arg);
  return win ? a.toLowerCase() === b.toLowerCase() : a === b;
}

if (ehPrincipal(import.meta.url, process.argv[1])) {
  const [principal, ...extras] = process.argv.slice(2);
  if (!principal) { console.error('Uso: node ferramentas/restaurar-copia.mjs copia.json [comprovantes-*.json ...] > restaurar.sql'); process.exit(2); }
  const ler = f => JSON.parse(fs.readFileSync(f, 'utf8'));
  const sql = gerarSql(ler(principal), extras.map(ler));
  process.stdout.write(sql);
  console.error('Pronto: ' + sql.split('\n').filter(Boolean).length + ' comandos gerados.');
}
