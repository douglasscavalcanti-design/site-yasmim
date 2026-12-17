// Gera DOCX e PDF a partir dos arquivos Markdown de docs/.  Uso:  node docs/_gerar/gerar_docs.js
// Requer: node (pacote "docx"), LibreOffice (soffice) e poppler (pdftotext/pdfinfo).
const fs = require('fs'), path = require('path'), { execSync } = require('child_process');
const L = require('./lib.js');
const ROOT = path.resolve(__dirname, '..');
const ARQ = ['01-manual-operacional', '02-catalogo-de-funcionalidades', '03-historico-de-versoes'];
fs.mkdirSync(ROOT + '/docx', { recursive: true }); fs.mkdirSync(ROOT + '/pdf', { recursive: true });

const unesc = t => t.replace(/\\\|/g, '|');
const splitRow = l => l.trim().replace(/^\|/, '').replace(/\|$/, '').split(/(?<!\\)\|/).map(c => unesc(c.trim()));
const cellv = c => c.includes('<br>') ? c.split('<br>') : c;

function parse(file) {
  let txt = fs.readFileSync(file, 'utf8'); const fm = {};
  txt = txt.replace(/^---\n([\s\S]*?)\n---\n/, (_, y) => { y.split('\n').forEach(l => { const m = l.match(/^(\w+):\s*"?(.*?)"?$/); if (m) fm[m[1]] = m[2]; }); return ''; });
  const lines = txt.split('\n'); const body = [], E = []; let i = 0;
  const flush = (buf) => { if (buf.length) { body.push(L.p(buf.join(' '))); buf.length = 0; } };
  let para = [];
  while (i < lines.length) {
    const l = lines[i];
    if (!l.trim()) { flush(para); i++; continue; }
    let m;
    if ((m = l.match(/^(#{1,3}) (.*)$/))) { flush(para); const t = m[2].trim();
      if (m[1] === '#') { E.push({ t, l: 1 }); body.push(L.h1(t)); } else if (m[1] === '##') { E.push({ t, l: 2 }); body.push(L.h2(t)); } else body.push(L.h3(t)); i++; continue; }
    if ((m = l.match(/^!\[(.*)\]\((.*?)(?: "(.*)")?\)\s*$/))) { flush(para); const o = {}; (m[3] || '').split(/\s+/).forEach(kv => { const [k, v] = kv.split('='); if (k) o[k] = +v; });
      body.push(...L.figImage(path.resolve(ROOT, m[2]), m[1], o)); i++; continue; }
    if (/^\*Figura/.test(l)) { i++; continue; }
    if (l.startsWith('|')) { flush(para); const rows = []; while (i < lines.length && lines[i].startsWith('|')) { rows.push(lines[i]); i++; }
      const head = splitRow(rows[0]); const data = rows.slice(2).map(r => splitRow(r).map(cellv));
      const wts = head.map((h, c) => { const ls = data.map(r => String(Array.isArray(r[c]) ? r[c].join(' ') : r[c] || '').length); const avg = ls.reduce((a, b) => a + b, 0) / Math.max(1, ls.length); const hw = Math.max(...[h, ...data.map(r => (Array.isArray(r[c]) ? r[c].join(' ') : String(r[c] || '')))].map(x => Math.max(...x.replace(/\*\*/g, '').split(/\s+/).map(w => w.length), 1))); return Math.max(8, hw * 1.15, Math.min(55, Math.round(avg))); });
      body.push(...L.table(head.map(h => h), data, wts)); continue; }
    if (l.startsWith('>')) { flush(para); const q = []; while (i < lines.length && lines[i].startsWith('>')) { q.push(lines[i].replace(/^>\s?/, '')); i++; }
      const kind = (q[0].match(/\[!(\w+)\]/) || [])[1] || 'NOTE'; const title = q[1].replace(/\*\*/g, ''); const rest = q.slice(2).filter(x => x.trim());
      const fn = { WARNING: L.warn, TIP: L.tip, NOTE: (t, x) => L.box(t, x) }[kind]; body.push(...fn(title, rest)); continue; }
    if (/^- /.test(l)) { flush(para); const it = []; while (i < lines.length && /^- /.test(lines[i])) { it.push(lines[i].slice(2)); i++; } body.push(...L.bullets(it)); continue; }
    if (/^\d+\. /.test(l)) { flush(para); const it = []; while (i < lines.length && /^\d+\. /.test(lines[i])) { it.push(lines[i].replace(/^\d+\. /, '')); i++; } body.push(...L.numbered(it)); continue; }
    para.push(l.trim()); i++;
  }
  flush(para); return { fm, body, E };
}

(async () => {
  for (const nome of ARQ) {
    const { fm, body, E } = parse(`${ROOT}/${nome}.md`); let pages = {};
    for (let pass = 0; pass < 2; pass++) {
      await L.build(`${ROOT}/docx/${nome}.docx`, { titulo: fm.titulo, sub: fm.subtitulo, versao: fm.versao, data: fm.data, rodape: `${fm.titulo} · Yasmim Araújo · v${fm.versao}`, entries: E, pages, body });
      execSync(`cd "${ROOT}/docx" && soffice --headless --convert-to pdf --outdir "${ROOT}/pdf" "${nome}.docx" >/dev/null 2>&1`);
      const n = parseInt(execSync(`pdfinfo "${ROOT}/pdf/${nome}.pdf" 2>/dev/null | grep Pages | awk '{print $2}'`).toString());
      pages = {};
      for (let p = 3; p <= n; p++) { const t = execSync(`pdftotext -f ${p} -l ${p} -layout "${ROOT}/pdf/${nome}.pdf" - 2>/dev/null`).toString().split('\n').map(s => s.trim()); E.forEach(e => { if (!pages[e.t] && t.includes(e.t)) pages[e.t] = String(p); }); }
      if (pass) console.log(nome, '→', n, 'páginas; títulos sem página:', E.filter(e => !pages[e.t]).length);
    }
  }
})();
