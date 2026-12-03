import { CvData } from '../models/cv.model';
import { buildCvOutline, OutlineBlock } from './cv-outline';

/**
 * Generador de PDF nativo sin dependencias.
 *
 * Emite un PDF-1.4 escrito a mano (A4, una columna, texto seleccionable) con
 * fuentes base-14 (Helvetica / Helvetica-Bold / Helvetica-Oblique) y
 * codificación WinAnsi (cubre acentos españoles). Sin encabezado ni pie de
 * página, sin número de página, sin nada añadido por el navegador.
 */

const PAGE_W = 595.28;
const PAGE_H = 841.89; // A4 en puntos
const MM = 72 / 25.4;
const M_TOP = 18 * MM;
const M_BOTTOM = 18 * MM;
const M_LEFT = 16 * MM;
const M_RIGHT = 16 * MM;
const CONTENT_W = PAGE_W - M_LEFT - M_RIGHT;
const MAX_Y = PAGE_H - M_BOTTOM;
const LINE_H = 1.3;
const BULLET_INDENT = 12;

const FONT = { regular: 'F1', bold: 'F2', italic: 'F3' } as const;
const BULLET = '\u2022';

// ---- Anchos base-14 Helvetica (unidades/1000) para WinAnsi imprimible ----
const HELVETICA_WIDTHS: Record<number, number> = {};
function setWidth(codes: string, width: number): void {
  for (const ch of codes) HELVETICA_WIDTHS[ch.codePointAt(0)!] = width;
}
setWidth(' ', 278);
setWidth('!', 278);
setWidth('"', 355);
setWidth('#', 556);
setWidth('$', 556);
setWidth('%', 889);
setWidth('&', 667);
setWidth("'", 191);
setWidth('()', 333);
setWidth('*', 389);
setWidth('+', 584);
setWidth(',', 278);
setWidth('-', 333);
setWidth('.', 278);
setWidth('/', 278);
setWidth('0123456789', 556);
setWidth(':;', 278);
setWidth('<=>', 584);
setWidth('?', 556);
setWidth('@', 1015);
setWidth('A', 667);
setWidth('B', 667);
setWidth('C', 722);
setWidth('D', 722);
setWidth('E', 667);
setWidth('F', 611);
setWidth('G', 778);
setWidth('H', 722);
setWidth('I', 278);
setWidth('J', 500);
setWidth('K', 667);
setWidth('L', 556);
setWidth('M', 833);
setWidth('N', 722);
setWidth('O', 778);
setWidth('P', 667);
setWidth('Q', 778);
setWidth('R', 722);
setWidth('S', 667);
setWidth('T', 611);
setWidth('U', 722);
setWidth('V', 667);
setWidth('W', 944);
setWidth('X', 667);
setWidth('Y', 667);
setWidth('Z', 611);
setWidth('[', 278);
setWidth('\\', 278);
setWidth(']', 278);
setWidth('^', 469);
setWidth('_', 556);
setWidth('`', 333);
setWidth('a', 556);
setWidth('b', 556);
setWidth('c', 500);
setWidth('d', 556);
setWidth('e', 556);
setWidth('f', 278);
setWidth('g', 556);
setWidth('h', 556);
setWidth('i', 222);
setWidth('j', 222);
setWidth('k', 500);
setWidth('l', 222);
setWidth('m', 833);
setWidth('n', 556);
setWidth('o', 556);
setWidth('p', 556);
setWidth('q', 556);
setWidth('r', 333);
setWidth('s', 500);
setWidth('t', 278);
setWidth('u', 556);
setWidth('v', 500);
setWidth('w', 722);
setWidth('x', 500);
setWidth('y', 500);
setWidth('z', 500);
setWidth('{', 334);
setWidth('|', 260);
setWidth('}', 334);
setWidth('~', 584);
setWidth('\u00a1', 278); // ¡
setWidth('\u00bf', 556); // ¿
setWidth('\u00b7', 278); // ·
setWidth('\u2013', 556); // –
setWidth('\u2014', 1000); // —
setWidth('\u2022', 350); // •
setWidth('\u00ab', 556); // «
setWidth('\u00bb', 556); // »
setWidth('\u2026', 1000); // …
setWidth('\u00ba', 333); // º
setWidth('\u00aa', 556); // ª

// Ancho base del carácter base para vocales/tildes españolas.
const ACCENT_BASE: Record<string, string> = {
  á: 'a', à: 'a', â: 'a', ä: 'a', ã: 'a', å: 'a',
  é: 'e', è: 'e', ê: 'e', ë: 'e',
  í: 'i', ì: 'i', î: 'i', ï: 'i',
  ó: 'o', ò: 'o', ô: 'o', ö: 'o', õ: 'o',
  ú: 'u', ù: 'u', û: 'u', ü: 'u',
  ñ: 'n', ç: 'c',
  Á: 'A', À: 'A', Â: 'A', Ä: 'A', Ã: 'A', Å: 'A',
  É: 'E', È: 'E', Ê: 'E', Ë: 'E',
  Í: 'I', Ì: 'I', Î: 'I', Ï: 'I',
  Ó: 'O', Ò: 'O', Ô: 'O', Ö: 'O', Õ: 'O',
  Ú: 'U', Ù: 'U', Û: 'U', Ü: 'U',
  Ñ: 'N', Ç: 'C',
};

function widthOfChar(ch: string, code: number): number {
  const direct = HELVETICA_WIDTHS[code];
  if (direct !== undefined) return direct;
  const base = ACCENT_BASE[ch];
  if (base) return HELVETICA_WIDTHS[base.codePointAt(0)!] ?? 500;
  return 500;
}

// ---- Codificación WinAnsi (Windows-1252) ----
const WIN_ANSI_EXTRA: Record<string, number> = {
  '\u20ac': 0x80, '\u201a': 0x82, '\u0192': 0x83, '\u201e': 0x84, '\u2026': 0x85,
  '\u2020': 0x86, '\u2021': 0x87, '\u02c6': 0x88, '\u2030': 0x89, '\u0160': 0x8a,
  '\u2039': 0x8b, '\u0152': 0x8c, '\u017d': 0x8e, '\u2018': 0x91, '\u2019': 0x92,
  '\u201c': 0x93, '\u201d': 0x94, '\u2022': 0x95, '\u2013': 0x96, '\u2014': 0x97,
  '\u02dc': 0x98, '\u2122': 0x99, '\u0161': 0x9a, '\u203a': 0x9b, '\u0153': 0x9c,
  '\u017e': 0x9e, '\u0178': 0x9f, '\u00a0': 0xa0, '\u00b7': 0xb7,
};

function toWinAnsiBytes(text: string): number[] {
  const out: number[] = [];
  for (const ch of text) {
    const code = ch.codePointAt(0)!;
    if (code === 9 || code === 10 || code === 13) { out.push(32); continue; }
    if (code < 32) continue;
    if (code >= 32 && code <= 126) { out.push(code); continue; }
    if (code >= 0xa0 && code <= 0xff) { out.push(code); continue; } // Latin-1 = WinAnsi aquí
    const extra = WIN_ANSI_EXTRA[ch.toLowerCase()] ?? WIN_ANSI_EXTRA[ch];
    if (extra !== undefined) { out.push(extra); continue; }
    out.push(63); // '?'
  }
  return out;
}

function textWidth(text: string, size: number, bold = false): number {
  let units = 0;
  for (const ch of text) {
    const code = ch.codePointAt(0)!;
    const w = widthOfChar(ch, code);
    units += w;
  }
  // Corresponder a WinAnsi: lo que no sea mapeable ocupa ~500.
  const width = (units * size) / 1000;
  return bold ? width * 1.04 : width; // Helvetica-Bold es algo más ancha
}

function hexOf(bytes: number[]): string {
  return bytes.map((b) => b.toString(16).padStart(2, '0')).join('');
}

// ---- Ajuste de línea (sin guionado; token largo se parte) ----
function wrapText(text: string, size: number, maxWidth: number, bold = false): string[] {
  const words = text.replace(/\s+/g, ' ').trim().split(' ');
  const lines: string[] = [];
  let line = '';

  const pushWord = (word: string): void => {
    const candidate = line ? `${line} ${word}` : word;
    if (textWidth(candidate, size, bold) <= maxWidth) { line = candidate; return; }
    if (line) { lines.push(line); line = ''; }
    if (textWidth(word, size, bold) <= maxWidth) { line = word; return; }
    // palabra más larga que la línea: cortar por caracteres
    let chunk = '';
    for (const ch of word) {
      if (textWidth(chunk + ch, size, bold) > maxWidth && chunk) { lines.push(chunk); chunk = ch; }
      else chunk += ch;
    }
    line = chunk;
  };

  for (const word of words) pushWord(word);
  if (line) lines.push(line);
  return lines.length ? lines : [''];
}

// ---- Unidades a renderizar ----
interface RLine { text: string; font: string; size: number; x: number; }
interface RUnit { lines: RLine[]; before: number; after: number; ruleAfter?: boolean; }

function unitFromText(
  text: string,
  font: string,
  size: number,
  before: number,
  after: number,
  maxWidth: number = CONTENT_W,
  indent = 0,
): RUnit {
  return {
    before,
    after,
    lines: wrapText(text, size, maxWidth - indent, font === FONT.bold).map((t) => ({
      text: t, font, size, x: M_LEFT + indent,
    })),
  };
}

function blocksToUnits(cv: CvData): RUnit[] {
  const size = cv.fontSize;
  const units: RUnit[] = [];
  const blocks: OutlineBlock[] = buildCvOutline(cv);

  let entry: RUnit | null = null;
  const flushEntry = (): void => { if (entry) { units.push(entry); entry = null; } };
  const appendToEntry = (line: RLine): void => {
    if (entry) entry.lines.push(line); else units.push({ lines: [line], before: 0, after: 3 });
  };

  for (const block of blocks) {
    switch (block.kind) {
      case 'title':
        flushEntry();
        units.push(unitFromText(block.text, FONT.bold, size * 1.9, 0, 4));
        break;
      case 'subtitle':
        flushEntry();
        units.push(unitFromText(block.text, FONT.bold, size * 1.1, 0, 3));
        break;
      case 'contact':
        flushEntry();
        units.push(unitFromText(block.text, FONT.regular, size * 0.9, 0, 8));
        break;
      case 'heading': {
        flushEntry();
        const u = unitFromText(block.text.toUpperCase(), FONT.bold, size * 1.05, 8, 3);
        u.ruleAfter = true;
        units.push(u);
        break;
      }
      case 'entry': {
        flushEntry();
        entry = unitFromText(block.text, FONT.bold, size * 1.045, 4, 1);
        break;
      }
      case 'meta': {
        const line: RLine = { text: block.text, font: FONT.italic, size: size * 0.95, x: M_LEFT };
        appendToEntry(line);
        break;
      }
      case 'paragraph': {
        if (entry) {
          const wrapped = wrapText(block.text, size, CONTENT_W, false).map((t) => ({
            text: t, font: FONT.regular, size, x: M_LEFT,
          }));
          entry.lines.push(...wrapped);
        } else {
          units.push(unitFromText(block.text, FONT.regular, size, 0, 4));
        }
        break;
      }
      case 'bullet': {
        const wrapped = wrapText(block.text, size, CONTENT_W - BULLET_INDENT, false);
        const lines: RLine[] = wrapped.map((t, i) => ({
          text: i === 0 ? `${BULLET} ${t}` : t,
          font: FONT.regular,
          size,
          x: M_LEFT + BULLET_INDENT,
        }));
        // la viñeta ocupa su propia sangría; primera línea a la izquierda
        if (lines.length) lines[0].x = M_LEFT;
        if (entry) entry.lines.push(...lines); else units.push({ lines, before: 0, after: 1 });
        break;
      }
    }
  }
  flushEntry();
  return units;
}

// ---- Paginación ----
type Op =
  | { type: 'text'; bytes: number[]; font: string; size: number; x: number; y: number }
  | { type: 'rule'; x: number; y: number; w: number };

function paginate(units: RUnit[]): Op[][] {
  const pages: Op[][] = [[]];
  let cur = pages[0];
  let cursor = M_TOP; // coordenada top-down desde el borde superior de la página

  const newPage = (): void => { pages.push([]); cur = pages[pages.length - 1]; cursor = M_TOP; };

  const unitHeight = (u: RUnit): number =>
    u.before + u.lines.reduce((sum, line) => sum + line.size * LINE_H, 0) + u.after + (u.ruleAfter ? 4 : 0);

  for (const unit of units) {
    const h = unitHeight(unit);
    // No partir una entrada entre páginas si cabe en una página limpia.
    if (cursor + h > MAX_Y && cursor > M_TOP && h <= MAX_Y - M_TOP) newPage();
    if (cursor > M_TOP) cursor += unit.before;

    for (const line of unit.lines) {
      const lineH = line.size * LINE_H;
      if (cursor + lineH > MAX_Y && cursor > M_TOP) newPage();
      cursor += lineH;
      const baseline = PAGE_H - cursor + line.size * 0.28;
      cur.push({ type: 'text', bytes: toWinAnsiBytes(line.text), font: line.font, size: line.size, x: line.x, y: baseline });
    }

    if (unit.ruleAfter) {
      cur.push({ type: 'rule', x: M_LEFT, y: PAGE_H - cursor - 1, w: CONTENT_W });
      cursor += 4;
    }
    cursor += unit.after;
  }

  return pages;
}

function opToPdf(op: Op): string {
  if (op.type === 'rule') {
    return `0 0 0 RG 0.5 w ${op.x.toFixed(2)} ${op.y.toFixed(2)} m ${(op.x + op.w).toFixed(2)} ${op.y.toFixed(2)} l S`;
  }
  return `BT /${op.font} ${op.size.toFixed(2)} Tf 1 0 0 1 ${op.x.toFixed(2)} ${op.y.toFixed(2)} Tm <${hexOf(op.bytes)}> Tj ET`;
}

// ---- Ensamblado del PDF ----
// Los strings de metadatos (Info) van en UTF-16BE con BOM (PDFDocEncoding no
// cubre todo); los strings del contenido usan WinAnsi porque eso es la fuente.
function pdfString(text: string): string {
  const units: number[] = [0xfeff]; // BOM UTF-16BE
  for (const ch of text) {
    const cp = ch.codePointAt(0)!;
    if (cp > 0xffff) {
      const v = cp - 0x10000;
      units.push(0xd800 + (v >> 10), 0xdc00 + (v & 0x3ff));
    } else {
      units.push(cp);
    }
  }
  return `<${units.map((u) => u.toString(16).padStart(4, '0')).join('')}>`;
}

export function buildPdfCv(cv: CvData): string {
  const name = cv.header.fullName.trim() || cv.docName.trim() || 'CV';
  const role = cv.header.role.trim();
  const title = role ? `${name} — ${role}` : name;

  const pages = paginate(blocksToUnits(cv));
  const pageCount = pages.length;

  const objects: string[] = [];
  const F1 = 3; // Helvetica
  const F2 = 4; // Helvetica-Bold
  const F3 = 5; // Helvetica-Oblique

  // 1 = Catalog, 2 = Pages, 3-5 = fonts
  objects.push('<< /Type /Catalog /Pages 2 0 R >>');
  const kids: number[] = [];
  const pageObjs: string[] = [];
  const contentObjs: string[] = [];

  let objNum = 6;
  for (let i = 0; i < pageCount; i++) {
    const pageObjNum = objNum;
    const contentObjNum = objNum + 1;
    kids.push(pageObjNum);
    const stream = pages[i].map(opToPdf).join('\n');
    pageObjs.push(
      `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${PAGE_W} ${PAGE_H}] ` +
        `/Resources << /Font << /F1 ${F1} 0 R /F2 ${F2} 0 R /F3 ${F3} 0 R >> >> ` +
        `/Contents ${contentObjNum} 0 R >>`,
    );
    contentObjs.push(`<< /Length ${stream.length} >>\nstream\n${stream}\nendstream`);
    objNum += 2;
  }

  const infoObjNum = objNum;
  const ordered: string[] = [
    objects[0],
    `<< /Type /Pages /Kids [${kids.map((k) => `${k} 0 R`).join(' ')}] /Count ${pageCount} >>`,
    `<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>`,
    `<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>`,
    `<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Oblique /Encoding /WinAnsiEncoding >>`,
  ];
  for (let i = 0; i < pageCount; i++) ordered.push(pageObjs[i], contentObjs[i]);
  ordered.push(
    `<< /Title ${pdfString(title)} /Author ${pdfString(name)} /Creator ${pdfString('ATS CV Studio')} /Producer ${pdfString('ATS CV Studio')} >>`,
  );

  // Serializar + xref
  let pdf = '%PDF-1.4\n';
  const offsets: number[] = [];
  ordered.forEach((body, index) => {
    offsets.push(pdf.length);
    pdf += `${index + 1} 0 obj\n${body}\nendobj\n`;
  });

  const xrefStart = pdf.length;
  const total = ordered.length + 1;
  pdf += `xref\n0 ${total}\n0000000000 65535 f \n`;
  for (const offset of offsets) pdf += `${offset.toString().padStart(10, '0')} 00000 n \n`;
  pdf += `trailer\n<< /Size ${total} /Root 1 0 R /Info ${infoObjNum} 0 R >>\nstartxref\n${xrefStart}\n%%EOF`;

  return pdf;
}
