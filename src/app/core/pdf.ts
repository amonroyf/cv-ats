import { CvData } from '../models/cv.model';
import { SECTION_LABELS } from './cv-labels';
import { ArticleKind, ContactItem, CvBlock, Run, buildCvBlocks } from './cv-layout';
import { CV_STYLE, pxToPt } from './cv-styles';
import { buildCvOutline } from './cv-outline';

/**
 * Generador de PDF nativo sin dependencias.
 *
 * Emite un PDF-1.4 escrito a mano (A4, una columna, texto seleccionable) con
 * fuentes base-14 (Helvetica / Helvetica-Bold / Helvetica-Oblique) y
 * codificación WinAnsi (cubre acentos españoles). Sin encabezado ni pie de
 * página, sin número de página, sin nada añadido por el navegador.
 *
 * La maqueta replica la vista previa: los mismos bloques (`cv-layout`) y las
 * mismas medidas (`cv-styles`) convertidas de px CSS a puntos, el mismo
 * interlineado, las mismas líneas de separación y las mismas sangrías.
 */

const PAGE_W = 595.28;
const PAGE_H = 841.89;

const M_X = pxToPt(CV_STYLE.sheet.paddingXPx);
const M_TOP = pxToPt(CV_STYLE.sheet.paddingYPx);
const M_BOTTOM = M_TOP;
const CONTENT_W = PAGE_W - M_X * 2;
const MAX_Y = PAGE_H - M_BOTTOM;
const USABLE_H = MAX_Y - M_TOP;

const LINE_HEIGHT = CV_STYLE.lineHeight;

/** Ascendente y descendente de Helvetica, en em (métricas base-14). */
const ASCENT = 0.905;
const DESCENT = 0.212;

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

// ---- Anchos base-14 Helvetica-Bold (unidades/1000) ----
const HELVETICA_BOLD_WIDTHS: Record<number, number> = {};
function setBoldWidth(codes: string, width: number): void {
  for (const ch of codes) HELVETICA_BOLD_WIDTHS[ch.codePointAt(0)!] = width;
}
setBoldWidth(' ', 278);
setBoldWidth('!', 333);
setBoldWidth('"', 474);
setBoldWidth('#', 556);
setBoldWidth('$', 556);
setBoldWidth('%', 889);
setBoldWidth('&', 722);
setBoldWidth("'", 238);
setBoldWidth('()', 333);
setBoldWidth('*', 389);
setBoldWidth('+', 584);
setBoldWidth(',', 278);
setBoldWidth('-', 333);
setBoldWidth('.', 278);
setBoldWidth('/', 278);
setBoldWidth('0123456789', 556);
setBoldWidth(':;', 333);
setBoldWidth('<', 584);
setBoldWidth('=', 584);
setBoldWidth('>', 584);
setBoldWidth('?', 611);
setBoldWidth('@', 975);
setBoldWidth('A', 722);
setBoldWidth('B', 722);
setBoldWidth('C', 722);
setBoldWidth('D', 722);
setBoldWidth('E', 667);
setBoldWidth('F', 611);
setBoldWidth('G', 778);
setBoldWidth('H', 722);
setBoldWidth('I', 278);
setBoldWidth('J', 556);
setBoldWidth('K', 722);
setBoldWidth('L', 611);
setBoldWidth('M', 833);
setBoldWidth('N', 722);
setBoldWidth('O', 778);
setBoldWidth('P', 667);
setBoldWidth('Q', 778);
setBoldWidth('R', 722);
setBoldWidth('S', 667);
setBoldWidth('T', 611);
setBoldWidth('U', 722);
setBoldWidth('V', 667);
setBoldWidth('W', 944);
setBoldWidth('X', 667);
setBoldWidth('Y', 667);
setBoldWidth('Z', 611);
setBoldWidth('[', 333);
setBoldWidth('\\', 278);
setBoldWidth(']', 333);
setBoldWidth('^', 584);
setBoldWidth('_', 556);
setBoldWidth('`', 333);
setBoldWidth('a', 556);
setBoldWidth('b', 611);
setBoldWidth('c', 556);
setBoldWidth('d', 611);
setBoldWidth('e', 556);
setBoldWidth('f', 333);
setBoldWidth('g', 611);
setBoldWidth('h', 611);
setBoldWidth('i', 278);
setBoldWidth('j', 278);
setBoldWidth('k', 556);
setBoldWidth('l', 278);
setBoldWidth('m', 889);
setBoldWidth('n', 611);
setBoldWidth('o', 611);
setBoldWidth('p', 611);
setBoldWidth('q', 611);
setBoldWidth('r', 389);
setBoldWidth('s', 556);
setBoldWidth('t', 333);
setBoldWidth('u', 611);
setBoldWidth('v', 556);
setBoldWidth('w', 778);
setBoldWidth('x', 556);
setBoldWidth('y', 556);
setBoldWidth('z', 500);
setBoldWidth('{', 389);
setBoldWidth('|', 280);
setBoldWidth('}', 389);
setBoldWidth('~', 584);
setBoldWidth('\u2022', 350);
setBoldWidth('\u00b7', 278);

// Ancho base del carácter base para vocales/tildes españolas.
const ACCENT_BASE: Record<string, string> = {
  'á': 'a', 'à': 'a', 'â': 'a', 'ä': 'a', 'ã': 'a', 'å': 'a',
  'é': 'e', 'è': 'e', 'ê': 'e', 'ë': 'e',
  'í': 'i', 'ì': 'i', 'î': 'i', 'ï': 'i',
  'ó': 'o', 'ò': 'o', 'ô': 'o', 'ö': 'o', 'õ': 'o',
  'ú': 'u', 'ù': 'u', 'û': 'u', 'ü': 'u',
  'ñ': 'n', 'ç': 'c',
  'Á': 'A', 'À': 'A', 'Â': 'A', 'Ä': 'A', 'Ã': 'A', 'Å': 'A',
  'É': 'E', 'È': 'E', 'Ê': 'E', 'Ë': 'E',
  'Í': 'I', 'Ì': 'I', 'Î': 'I', 'Ï': 'I',
  'Ó': 'O', 'Ò': 'O', 'Ô': 'O', 'Ö': 'O', 'Õ': 'O',
  'Ú': 'U', 'Ù': 'U', 'Û': 'U', 'Ü': 'U',
  'Ñ': 'N', 'Ç': 'C',
};

function widthOfChar(ch: string, code: number, bold = false): number {
  const table = bold ? HELVETICA_BOLD_WIDTHS : HELVETICA_WIDTHS;
  const direct = table[code];
  if (direct !== undefined) return direct;
  const base = ACCENT_BASE[ch];
  if (base) {
    const baseCode = base.codePointAt(0)!;
    const baseWidth = table[baseCode];
    if (baseWidth !== undefined) return baseWidth;
    return HELVETICA_WIDTHS[baseCode] ?? 500;
  }
  // Signos y viñetas que solo están tabulados en la variante regular.
  if (bold) {
    const regular = HELVETICA_WIDTHS[code];
    if (regular !== undefined) return regular;
  }
  return bold ? 560 : 500;
}

function measureText(text: string, size: number, bold = false): number {
  let units = 0;
  for (const ch of text) units += widthOfChar(ch, ch.codePointAt(0)!, bold);
  return (units * size) / 1000;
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

function winAnsiByte(ch: string): number | undefined {
  const code = ch.codePointAt(0)!;
  if (code === 9 || code === 10 || code === 13) return 32;
  if (code < 32) return undefined;
  if (code >= 32 && code <= 126) return code;
  if (code >= 0xa0 && code <= 0xff) return code; // Latin-1 = WinAnsi aquí
  return WIN_ANSI_EXTRA[ch] ?? WIN_ANSI_EXTRA[ch.toLowerCase()];
}

function toWinAnsiBytes(text: string): number[] {
  const out: number[] = [];
  for (const ch of text) {
    const byte = winAnsiByte(ch);
    out.push(byte ?? 63); // '?' para caracteres fuera de WinAnsi
  }
  return out;
}

/** Caracteres visibles del CV que WinAnsi no puede representar (se volverían '?'). */
export function unsupportedPdfChars(cv: CvData): string[] {
  const found = new Set<string>();
  for (const block of buildCvOutline(cv)) {
    for (const ch of block.text) {
      if (winAnsiByte(ch) === undefined) found.add(ch);
    }
  }
  return [...found];
}

function hexOf(bytes: number[]): string {
  return bytes.map((b) => b.toString(16).padStart(2, '0')).join('');
}

// ---- Ajuste de línea con tramos en negrita/cursiva ----
interface Token {
  text: string;
  bold: boolean;
  italic: boolean;
  spaceBefore: boolean;
}

interface PlacedRun {
  text: string;
  bold: boolean;
  italic: boolean;
  x: number;
}

interface Line {
  runs: PlacedRun[];
  size: number;
  spacing: number;
}

function tokenize(runs: Run[]): Token[] {
  const tokens: Token[] = [];
  let pendingSpace = false;

  for (const run of runs) {
    for (const chunk of run.text.split(/(\s+)/)) {
      if (!chunk) continue;
      if (/^\s+$/.test(chunk)) {
        pendingSpace = true;
        continue;
      }
      tokens.push({
        text: chunk,
        bold: !!run.bold,
        italic: !!run.italic,
        spaceBefore: tokens.length > 0 && pendingSpace,
      });
      pendingSpace = false;
    }
  }

  return tokens;
}

function layoutRuns(runs: Run[], size: number, maxWidth: number, spacing = 0): Line[] {
  const tokens = tokenize(runs);
  const spaceWidth = measureText(' ', size);
  const lines: Line[] = [];
  let current: PlacedRun[] = [];
  let width = 0;

  const flush = (): void => {
    if (!current.length) return;
    lines.push({ runs: current, size, spacing });
    current = [];
    width = 0;
  };

  const widthOf = (text: string, bold: boolean): number =>
    measureText(text, size, bold) + spacing * Math.max(0, [...text].length - 1);

  for (const token of tokens) {
    const tokenWidth = widthOf(token.text, token.bold);
    const gap = current.length && token.spaceBefore ? spaceWidth : 0;

    if (width + gap + tokenWidth <= maxWidth) {
      // El espacio va dentro del texto para que al copiar o al leerlo con un
      // ATS aparezca la separación real entre palabras.
      current.push({
        text: gap > 0 ? ` ${token.text}` : token.text,
        bold: token.bold,
        italic: token.italic,
        x: width,
      });
      width += gap + tokenWidth;
      continue;
    }

    flush();

    if (tokenWidth <= maxWidth) {
      current.push({ text: token.text, bold: token.bold, italic: token.italic, x: 0 });
      width = tokenWidth;
      continue;
    }

    // Palabra más larga que la línea: cortar por caracteres.
    let chunk = '';
    for (const char of token.text) {
      const candidate = chunk + char;
      if (widthOf(candidate, token.bold) > maxWidth && chunk) {
        lines.push({
          runs: [{ text: chunk, bold: token.bold, italic: token.italic, x: 0 }],
          size,
          spacing,
        });
        chunk = char;
      } else {
        chunk = candidate;
      }
    }
    if (chunk) {
      current.push({ text: chunk, bold: token.bold, italic: token.italic, x: 0 });
      width = widthOf(chunk, token.bold);
    }
  }

  flush();
  return lines.length ? lines : [{ runs: [{ text: '', bold: false, italic: false, x: 0 }], size, spacing }];
}

// ---- Unidades de maqueta ----
interface Unit {
  lines: Line[];
  lineHeight: number;
  /** Espacio antes de la unidad (se colapsa con el de la anterior). */
  before: number;
  after: number;
  group: number;
  /** Línea divisoria: relleno antes y grosor (el margen va en `after`). */
  rule?: { gap: number; thickness: number };
  /** No dejar el bloque solo al final de una página. */
  keepWithNext?: boolean;
}

interface UnitOptions {
  before: number;
  after: number;
  group: number;
  keepWithNext?: boolean;
  spacing?: number;
  lineHeight?: number;
  transform?: (text: string) => string;
  rule?: Unit['rule'];
}

function textUnit(runs: Run[], size: number, options: UnitOptions): Unit {
  const transform = options.transform;
  const prepared: Run[] = transform
    ? runs.map((run) => ({ ...run, text: transform(run.text) }))
    : runs;
  return {
    lines: layoutRuns(prepared, size, CONTENT_W, options.spacing ?? 0),
    lineHeight: options.lineHeight ?? LINE_HEIGHT,
    before: options.before,
    after: options.after,
    group: options.group,
    rule: options.rule,
    keepWithNext: options.keepWithNext,
  };
}

function contactsUnit(items: ContactItem[], size: number, group: number): Unit {
  const gap = pxToPt(CV_STYLE.header.contactGapPx);
  const spaceWidth = measureText(' ', size);
  const lines: Line[] = [];
  let current: PlacedRun[] = [];
  let cursor = 0;

  for (const item of items) {
    const label = `${item.label}:`;
    const labelWidth = measureText(label, size, true);
    const valueWidth = measureText(item.value, size);
    const itemWidth = labelWidth + spaceWidth + valueWidth;

    if (itemWidth > CONTENT_W) {
      if (current.length) {
        lines.push({ runs: current, size, spacing: 0 });
        current = [];
        cursor = 0;
      }
      lines.push(...layoutRuns([{ text: label, bold: true }, { text: item.value }], size, CONTENT_W));
      continue;
    }

    const startX = current.length ? cursor + gap : 0;
    if (current.length && startX + itemWidth > CONTENT_W) {
      lines.push({ runs: current, size, spacing: 0 });
      current = [];
      cursor = 0;
    }

    const offset = current.length ? cursor + gap : 0;
    current.push({ text: label, bold: true, italic: false, x: offset });
    current.push({ text: ` ${item.value}`, bold: false, italic: false, x: offset + labelWidth });
    cursor = offset + itemWidth;
  }

  if (current.length) lines.push({ runs: current, size, spacing: 0 });

  // La vista previa separa las filas de contacto con un gap vertical.
  const rowGap = lines.length > 1 ? pxToPt(CV_STYLE.header.contactRowGapPx) : 0;

  return {
    lines,
    lineHeight: LINE_HEIGHT + rowGap / size,
    before: 0,
    group,
    // La vista previa dibuja la línea del encabezado con este relleno y margen.
    after: pxToPt(CV_STYLE.header.marginBottomPx),
    rule: {
      gap: pxToPt(CV_STYLE.header.paddingBottomPx),
      thickness: pxToPt(CV_STYLE.header.rulePx),
    },
  };
}

function skillUnit(label: string, value: string, size: number, group: number): Unit {
  // La vista previa muestra el <p> por defecto: 1em de margen y el valor
  // justo después de la etiqueta.
  return {
    lines: layoutRuns([{ text: `${label}:`, bold: true }, { text: ` ${value}` }], size, CONTENT_W),
    lineHeight: LINE_HEIGHT,
    before: size,
    after: size,
    group,
  };
}

function bulletUnit(text: string, size: number, group: number, firstItem: boolean): Unit {
  const indent = pxToPt(CV_STYLE.list.textIndentPx);
  const marker = pxToPt(CV_STYLE.list.markerPx);
  const itemGap = pxToPt(CV_STYLE.list.itemGapPx);

  const lines = layoutRuns([{ text }], size, CONTENT_W - indent);
  lines.forEach((line, index) => {
    line.runs = line.runs.map((run) => ({ ...run, x: run.x + indent }));
    if (index === 0) {
      line.runs.unshift({ text: BULLET, bold: false, italic: false, x: marker });
    }
  });

  return {
    lines,
    lineHeight: LINE_HEIGHT,
    before: firstItem ? pxToPt(CV_STYLE.list.beforePx) : 0,
    after: itemGap,
    group,
  };
}

function articleGap(kind?: ArticleKind): number {
  if (!kind) return 0;
  if (kind === 'job') return pxToPt(CV_STYLE.article.jobGapPx);
  // La vista previa no separa los estudios: sus <article> no llevan margen.
  if (kind === 'education') return 0;
  return pxToPt(CV_STYLE.article.cardGapPx);
}

function blockArticle(block: CvBlock): ArticleKind | undefined {
  return 'article' in block ? block.article : undefined;
}

/** El peso lo define el tipo de bloque (título, entrada, encabezado). */
function boldRuns(runs: Run[]): Run[] {
  return runs.map((run) => ({ ...run, bold: true }));
}

function blocksToUnits(cv: CvData): Unit[] {
  const base = cv.fontSize;
  const blocks = buildCvBlocks(cv);
  const units: Unit[] = [];
  let seenSection = false;

  for (let index = 0; index < blocks.length; index++) {
    const block = blocks[index];
    const next = blocks[index + 1];
    const closesArticle = !next || next.group !== block.group;
    const trailing = closesArticle ? articleGap(blockArticle(block)) : 0;

    switch (block.t) {
      case 'title': {
        units.push(
          textUnit(boldRuns(block.runs), base * CV_STYLE.header.titleEm, {
            before: 0,
            after: pxToPt(CV_STYLE.header.titleAfterPx),
            group: block.group,
            lineHeight: CV_STYLE.header.titleLineHeight,
            spacing: pxToPt(CV_STYLE.header.titleSpacingPx),
          }),
        );
        break;
      }

      case 'role': {
        units.push(
          textUnit(boldRuns(block.runs), base * CV_STYLE.header.roleEm, {
            before: 0,
            after: pxToPt(CV_STYLE.header.roleAfterPx),
            group: block.group,
          }),
        );
        break;
      }

      case 'contacts': {
        units.push(contactsUnit(block.items, base * CV_STYLE.header.contactEm, block.group));
        break;
      }

      case 'heading': {
        units.push(
          textUnit(
            boldRuns([{ text: SECTION_LABELS[cv.language][block.section] }]),
            base * CV_STYLE.section.titleEm,
            {
              before: seenSection ? pxToPt(CV_STYLE.section.marginBottomPx) : 0,
              after: pxToPt(CV_STYLE.section.titleMarginBottomPx),
              group: block.group,
              spacing: pxToPt(CV_STYLE.section.titleSpacingPx),
              transform: (text) => text.toUpperCase(),
              keepWithNext: true,
              rule: {
                gap: pxToPt(CV_STYLE.section.titlePaddingPx),
                thickness: pxToPt(CV_STYLE.section.titleRulePx),
              },
            },
          ),
        );
        seenSection = true;
        break;
      }

      case 'entry':
      case 'strong': {
        const isEntry = block.t === 'entry';
        // Los <article> de proyectos y referencias llevan <p> con 2px; los de
        // educación usan el margen por defecto del navegador (1em).
        const spaced = isEntry || (!!block.article && block.article !== 'education');
        units.push(
          textUnit(boldRuns(block.runs), isEntry ? base * CV_STYLE.article.entryEm : base, {
            before: spaced ? pxToPt(CV_STYLE.article.bodyBeforePx) : base,
            after: isEntry
              ? pxToPt(CV_STYLE.article.entryAfterPx)
              : spaced
                ? pxToPt(CV_STYLE.article.bodyAfterPx)
                : base,
            group: block.group,
          }),
        );
        break;
      }

      case 'meta': {
        units.push(
          textUnit(
            block.runs.map((run) => ({ ...run, italic: true })),
            base * CV_STYLE.article.metaEm,
            {
              before: 0,
              after: pxToPt(CV_STYLE.article.metaAfterPx),
              group: block.group,
            },
          ),
        );
        break;
      }

      case 'para': {
        const article = blockArticle(block);
        const spaced = !!article && article !== 'education';
        units.push(
          textUnit(block.runs, base, {
            before: spaced ? pxToPt(CV_STYLE.article.bodyBeforePx) : base,
            after: spaced ? pxToPt(CV_STYLE.article.bodyAfterPx) : base,
            group: block.group,
          }),
        );
        break;
      }

      case 'skill': {
        units.push(skillUnit(block.label, block.value, base, block.group));
        break;
      }

      case 'bullets': {
        block.items.forEach((item, itemIndex) => {
          units.push(bulletUnit(item, base, block.group, itemIndex === 0));
        });
        break;
      }
    }

    if (trailing > 0 && units.length) {
      const last = units[units.length - 1];
      last.after = Math.max(last.after, trailing);
    }
  }

  return units;
}

// ---- Paginación ----
type Op =
  | { type: 'text'; bytes: number[]; font: string; size: number; spacing: number; x: number; y: number }
  | { type: 'rule'; x: number; y: number; w: number; thickness: number };

function unitHeight(unit: Unit): number {
  const text = unit.lines.reduce((sum, line) => sum + unit.lineHeight * line.size, 0);
  const rule = unit.rule ? unit.rule.gap + unit.rule.thickness : 0;
  return unit.before + text + rule + unit.after;
}

function paginate(units: Unit[]): Op[][] {
  const pages: Op[][] = [[]];
  let cur = pages[0];
  let cursor = M_TOP;
  let previous: Unit | null = null;

  const groupHeights = new Map<number, number>();
  for (const unit of units) {
    if (groupHeights.has(unit.group)) continue;
    let total = 0;
    let before: Unit | null = null;
    for (const candidate of units) {
      if (candidate.group !== unit.group) continue;
      if (before) total += Math.max(before.after, candidate.before);
      total += unitHeight(candidate);
      before = candidate;
    }
    groupHeights.set(unit.group, total);
  }

  const newPage = (): void => {
    pages.push([]);
    cur = pages[pages.length - 1];
    cursor = M_TOP;
  };

  for (let index = 0; index < units.length; index++) {
    const unit = units[index];
    const nextUnit = units[index + 1];
    const height = unitHeight(unit);
    let gap = previous && cursor > M_TOP ? Math.max(previous.after, unit.before) : 0;

    // No partir una entrada si cabe completa en una página limpia.
    if (previous && previous.group !== unit.group) {
      const groupHeight = groupHeights.get(unit.group) ?? height;
      if (groupHeight <= USABLE_H && cursor > M_TOP && cursor + gap + groupHeight > MAX_Y) {
        newPage();
        gap = 0;
      }
    }

    // Un encabezado de sección no se queda solo al pie de la página.
    if (unit.keepWithNext && nextUnit && cursor > M_TOP) {
      const withNext =
        gap + height + Math.max(unit.after, nextUnit.before) + unitHeight(nextUnit);
      if (cursor + withNext > MAX_Y) {
        newPage();
        gap = 0;
      }
    }

    if (cursor > M_TOP && cursor + gap + height > MAX_Y) {
      newPage();
      gap = 0;
    }

    cursor += gap;

    for (const line of unit.lines) {
      const lineBox = unit.lineHeight * line.size;
      if (cursor > M_TOP && cursor + lineBox > MAX_Y) newPage();
      const halfLeading = (lineBox - (ASCENT + DESCENT) * line.size) / 2;
      const baseline = cursor + halfLeading + ASCENT * line.size;
      for (const run of line.runs) {
        if (!run.text) continue;
        cur.push({
          type: 'text',
          bytes: toWinAnsiBytes(run.text),
          font: run.bold ? FONT.bold : run.italic ? FONT.italic : FONT.regular,
          size: line.size,
          spacing: line.spacing,
          x: M_X + run.x,
          y: PAGE_H - baseline,
        });
      }
      cursor += lineBox;
    }

    if (unit.rule) {
      cursor += unit.rule.gap;
      cur.push({
        type: 'rule',
        x: M_X,
        y: PAGE_H - cursor - unit.rule.thickness,
        w: CONTENT_W,
        thickness: unit.rule.thickness,
      });
      cursor += unit.rule.thickness;
    }

    // `unit.after` no se suma aquí: se colapsa con el margen de la unidad
    // siguiente en el hueco `gap` de arriba, igual que en CSS.
    previous = unit;
  }

  return pages;
}

function opToPdf(op: Op): string {
  if (op.type === 'rule') {
    return `0 0 0 RG ${op.thickness.toFixed(2)} w ${op.x.toFixed(2)} ${op.y.toFixed(
      2,
    )} m ${(op.x + op.w).toFixed(2)} ${op.y.toFixed(2)} l S`;
  }
  return `BT /${op.font} ${op.size.toFixed(2)} Tf ${op.spacing.toFixed(
    3,
  )} Tc 0 0 0 rg 1 0 0 1 ${op.x.toFixed(2)} ${op.y.toFixed(2)} Tm <${hexOf(op.bytes)}> Tj ET`;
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
    `<< /Title ${pdfString(title)} /Author ${pdfString(name)} /Creator ${pdfString(
      'ATS CV Studio',
    )} /Producer ${pdfString('ATS CV Studio')} >>`,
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
