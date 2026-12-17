const fs = require('fs');
const D = require('docx');
const { Document, Packer, Paragraph, TextRun, HeadingLevel, Table, TableRow, TableCell, WidthType, ShadingType, BorderStyle,
  AlignmentType, ImageRun, Footer, Header, PageNumber, LevelFormat, PageBreak, PositionalTab, PositionalTabAlignment,
  PositionalTabRelativeTo, PositionalTabLeader } = D;

const GREEN = '2F4A2B', GOLD = 'B8975A', INK = '1E2A1C', SOFT = 'F3EEE2', GREY = '666666';
const W = 9638; // largura útil A4 com margens de 2 cm

let numCount = 0;
const numConfigs = [{ reference: 'bul', levels: [{ level: 0, format: LevelFormat.BULLET, text: '•', alignment: AlignmentType.LEFT, style: { paragraph: { indent: { left: 540, hanging: 270 } } } }] }];

// **negrito** simples
function runs(text, opt = {}) {
  const out = [];
  String(text).split(/(\*\*[^*]+\*\*)/).forEach(part => {
    if (!part) return;
    if (part.startsWith('**')) out.push(new TextRun({ text: part.slice(2, -2), bold: true, ...opt }));
    else out.push(new TextRun({ text: part, ...opt }));
  });
  return out;
}
const p = (t, o = {}) => new Paragraph({ children: runs(t, o.run), spacing: { after: 120, line: 300 }, alignment: o.align, keepNext: o.keepNext, ...(o.para || {}) });
const h1 = t => new Paragraph({ heading: HeadingLevel.HEADING_1, pageBreakBefore: true, children: [new TextRun(t)] });
const h2 = t => new Paragraph({ heading: HeadingLevel.HEADING_2, children: [new TextRun(t)] });
const h3 = t => new Paragraph({ heading: HeadingLevel.HEADING_3, children: [new TextRun(t)] });
const bullets = arr => arr.map(t => new Paragraph({ numbering: { reference: 'bul', level: 0 }, children: runs(t), spacing: { after: 60, line: 290 } }));
function numbered(arr) {
  const ref = 'num' + (++numCount);
  numConfigs.push({ reference: ref, levels: [{ level: 0, format: LevelFormat.DECIMAL, text: '%1.', alignment: AlignmentType.LEFT, style: { paragraph: { indent: { left: 540, hanging: 340 } }, run: { bold: true, color: GREEN } } }] });
  return arr.map(t => new Paragraph({ numbering: { reference: ref, level: 0 }, children: runs(t), spacing: { after: 70, line: 290 } }));
}
const bd = (c = 'CFC7B2') => ({ style: BorderStyle.SINGLE, size: 4, color: c });
const borders = { top: bd(), bottom: bd(), left: bd(), right: bd() };
function cell(t, w, o = {}) {
  const paras = (Array.isArray(t) ? t : [t]).map(x => new Paragraph({ children: runs(x, { size: 19, bold: o.bold, color: o.color }), spacing: { after: 40, line: 260 } }));
  return new TableCell({ width: { size: w, type: WidthType.DXA }, borders, margins: { top: 70, bottom: 70, left: 110, right: 110 },
    shading: o.fill ? { fill: o.fill, type: ShadingType.CLEAR, color: 'auto' } : undefined, children: paras, verticalAlign: D.VerticalAlign.TOP });
}
function table(head, rows, widths) {
  const tot = widths.reduce((a, b) => a + b, 0);
  const k = W / tot; widths = widths.map(x => Math.round(x * k)); widths[widths.length - 1] += W - widths.reduce((a, b) => a + b, 0);
  return [new Table({ width: { size: W, type: WidthType.DXA }, columnWidths: widths,
    rows: [new TableRow({ tableHeader: true, cantSplit: true, children: head.map((h, i) => cell(h, widths[i], { bold: true, fill: GREEN, color: 'FFFFFF' })) }),
      ...rows.map((r, ri) => new TableRow({ cantSplit: true, children: r.map((c, i) => cell(c, widths[i], { fill: ri % 2 ? 'FAF7EF' : undefined })) }))] }),
    new Paragraph({ spacing: { after: 120 }, children: [] })];
}
function box(title, lines, fill = 'FBF3DC', edge = GOLD) {
  const kids = [new Paragraph({ children: [new TextRun({ text: title, bold: true, color: GREEN, size: 21 })], spacing: { after: 60 } }),
    ...(Array.isArray(lines) ? lines : [lines]).map(l => new Paragraph({ children: runs(l, { size: 20 }), spacing: { after: 50, line: 280 } }))];
  return [new Table({ width: { size: W, type: WidthType.DXA }, columnWidths: [W], rows: [new TableRow({ cantSplit: true, children: [new TableCell({ width: { size: W, type: WidthType.DXA },
    borders: { top: bd(fill), bottom: bd(fill), right: bd(fill), left: { style: BorderStyle.SINGLE, size: 24, color: edge } }, margins: { top: 100, bottom: 100, left: 180, right: 140 },
    shading: { fill, type: ShadingType.CLEAR, color: 'auto' }, children: kids })] })] }), new Paragraph({ spacing: { after: 120 }, children: [] })];
}
const care = l => box('Cuidados importantes', l);
const warn = (t, l) => box(t, l, 'F8E3DF', 'A33B2B');
const tip = (t, l) => box(t, l, 'E6EFE0', GREEN);

function pngSize(f) { const b = fs.readFileSync(f); return [b.readUInt32BE(16), b.readUInt32BE(20)]; }
// imagem com legenda (a tabela numerada vem do próprio Markdown)
function figImage(file, title, opt = {}) {
  const [w, h] = pngSize(file); const maxW = opt.maxW || 620, maxH = opt.maxH || 560; const s = Math.min(maxW / w, maxH / h);
  return [new Paragraph({ alignment: AlignmentType.CENTER, keepNext: true, spacing: { before: 80, after: 60 },
    children: [new ImageRun({ type: 'png', data: fs.readFileSync(file), transformation: { width: Math.round(w * s), height: Math.round(h * s) }, altText: { title, description: title, name: file.split('/').pop() } })] }),
    new Paragraph({ alignment: AlignmentType.CENTER, spacing: { after: 80 }, keepNext: true,
      children: [new TextRun({ text: `Figura – ${title}. `, italics: true, size: 18, color: GREY }), new TextRun({ text: 'Dados de exemplo (pessoas fictícias); a tela é real.', italics: true, size: 18, color: GREY })] })];
}

function styles() {
  const hs = (size, color, before, after, extra = {}) => ({ run: { font: 'Georgia', size, bold: true, color }, paragraph: { spacing: { before, after }, keepNext: true, ...extra } });
  return { default: { document: { run: { font: 'Arial', size: 21, color: INK } } },
    paragraphStyles: [
      { id: 'Heading1', name: 'Heading 1', basedOn: 'Normal', next: 'Normal', quickFormat: true, run: { font: 'Georgia', size: 36, bold: true, color: GREEN }, paragraph: { spacing: { before: 0, after: 200 }, keepNext: true, outlineLevel: 0, border: { bottom: { style: BorderStyle.SINGLE, size: 8, color: GOLD, space: 6 } } } },
      { id: 'Heading2', name: 'Heading 2', basedOn: 'Normal', next: 'Normal', quickFormat: true, run: { font: 'Georgia', size: 27, bold: true, color: GREEN }, paragraph: { spacing: { before: 300, after: 120 }, keepNext: true, outlineLevel: 1 } },
      { id: 'Heading3', name: 'Heading 3', basedOn: 'Normal', next: 'Normal', quickFormat: true, run: { font: 'Arial', size: 23, bold: true, color: '8A6D32' }, paragraph: { spacing: { before: 240, after: 100 }, keepNext: true, outlineLevel: 2 } },
    ] };
}

// Sumário estático com números de página (preenchidos na 2ª passagem)
function toc(entries, pages) {
  return entries.map(e => new Paragraph({ spacing: { after: e.l === 1 ? 70 : 30 }, indent: { left: e.l === 1 ? 0 : 360 },
    tabStops: [{ type: D.TabStopType.RIGHT, position: W, leader: D.LeaderType.DOT }],
    children: [new TextRun({ text: e.t, bold: e.l === 1, size: e.l === 1 ? 21 : 19 }), new TextRun({ text: '\t' + (pages[e.t] || '0'), size: e.l === 1 ? 21 : 19 })] }));
}

function cover(titulo, sub, versao, data) {
  const P = (t, o) => new Paragraph({ alignment: AlignmentType.LEFT, ...o, children: [new TextRun(t)] });
  return [
    new Paragraph({ spacing: { before: 1800, after: 120 }, children: [new TextRun({ text: 'YASMIM ARAÚJO', font: 'Georgia', size: 30, color: GOLD, characterSpacing: 120 })] }),
    new Paragraph({ spacing: { after: 700 }, border: { bottom: { style: BorderStyle.SINGLE, size: 12, color: GOLD, space: 8 } }, children: [new TextRun({ text: 'PRÁTICAS INTEGRATIVAS', size: 20, color: GREY, characterSpacing: 80 })] }),
    new Paragraph({ spacing: { after: 240 }, children: [new TextRun({ text: titulo, font: 'Georgia', size: 56, bold: true, color: GREEN })] }),
    new Paragraph({ spacing: { after: 900 }, children: [new TextRun({ text: sub, size: 26, color: INK })] }),
    new Paragraph({ spacing: { after: 80 }, children: [new TextRun({ text: 'Versão documentada: ', bold: true }), new TextRun(versao)] }),
    new Paragraph({ spacing: { after: 80 }, children: [new TextRun({ text: 'Data: ', bold: true }), new TextRun(data || '')] }),
    new Paragraph({ spacing: { after: 80 }, children: [new TextRun({ text: 'Público: ', bold: true }), new TextRun('proprietária da plataforma (uso interno; não publicar)')] }),
    new Paragraph({ spacing: { before: 1200 }, children: [new TextRun({ text: 'Documento confidencial. Contém instruções de administração. Não contém senhas, chaves Pix ou códigos de acesso. As imagens usam dados de exemplo (pessoas fictícias).', size: 17, color: GREY, italics: true })] }),
  ];
}

async function build(file, { titulo, sub, versao, data, rodape, entries, pages, body }) {
  const sec = (children, extra = {}) => ({ properties: { page: { size: { width: 11906, height: 16838 }, margin: { top: 1134, bottom: 1134, left: 1134, right: 1134 } }, ...extra }, children });
  const foot = new Footer({ children: [new Paragraph({ tabStops: [{ type: D.TabStopType.RIGHT, position: W }], border: { top: { style: BorderStyle.SINGLE, size: 4, color: 'CFC7B2', space: 6 } },
    children: [new TextRun({ text: rodape, size: 16, color: GREY }), new TextRun({ text: '\tPágina ', size: 16, color: GREY }), new TextRun({ children: [PageNumber.CURRENT], size: 16, color: GREY })] })] });
  const doc = new Document({ creator: 'Documentação operacional', title: titulo, styles: styles(), numbering: { config: numConfigs },
    sections: [
      { ...sec(cover(titulo, sub, versao, data)) },
      { ...sec([new Paragraph({ heading: HeadingLevel.HEADING_1, children: [new TextRun('Sumário')] }), ...toc(entries, pages)]), footers: { default: foot } },
      { ...sec(body), footers: { default: foot } },
    ] });
  fs.writeFileSync(file, await Packer.toBuffer(doc));
}
module.exports = { D, p, h1, h2, h3, bullets, numbered, table, box, care, warn, tip, figImage, build, runs, GREEN, GOLD };
