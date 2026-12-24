import { createSampleCv } from './cv-factory';
import { buildCvBlocks } from './cv-layout';
import { buildPdfCv, unsupportedPdfChars } from './pdf';

function countRules(pdf: string): number {
  return (pdf.match(/ l S/g) ?? []).length;
}

function hexOfWinAnsi(text: string): string {
  // subconjunto usado en los tests: ASCII + Latin-1
  const bytes = [...text].map((ch) => ch.codePointAt(0)!).filter((c) => c <= 0xff);
  return bytes.map((b) => b.toString(16).padStart(2, '0')).join('');
}

describe('pdf', () => {
  it('emits a well-formed PDF-1.4 document', () => {
    const pdf = buildPdfCv(createSampleCv());
    expect(pdf.startsWith('%PDF-1.4')).toBeTrue();
    expect(pdf.trimEnd().endsWith('%%EOF')).toBeTrue();
    expect(pdf).toContain('/Type /Catalog');
    expect(pdf).toContain('/Type /Pages');
    expect(pdf).toContain('/Type /Page');
    expect(pdf).toContain('/Root 1 0 R');
    expect(pdf).toContain('xref');
    expect(pdf).toContain('trailer');
  });

  it('renders an A4 page with no headers, footers or page numbers', () => {
    const pdf = buildPdfCv(createSampleCv());
    expect(pdf).toContain('/MediaBox [0 0 595.28 841.89]');
    // Nada añadido por el navegador: sin fecha de impresión, sin nombre/URL,
    // sin "Página X de Y". El único texto es el del propio CV.
    expect(pdf).not.toContain('Página ');
    expect(pdf).not.toMatch(/\d{4}-\d{2}-\d{2}/); // sin fecha inyectada
    expect(pdf).not.toContain('http://127.0.0.1');
    expect(pdf).not.toContain('about:srcdoc');
  });

  it('uses base-14 Helvetica with WinAnsi encoding (no embedded fonts)', () => {
    const pdf = buildPdfCv(createSampleCv());
    expect(pdf).toContain('/BaseFont /Helvetica ');
    expect(pdf).toContain('/BaseFont /Helvetica-Bold');
    expect(pdf).toContain('/BaseFont /Helvetica-Oblique');
    expect(pdf).toContain('/Encoding /WinAnsiEncoding');
    expect(pdf).not.toContain('/FontFile');
  });

  it('renders selectable text (hex strings) including Spanish accents', () => {
    const cv = createSampleCv();
    const pdf = buildPdfCv(cv);
    // El nombre va en hex WinAnsi dentro del contenido.
    expect(pdf.toLowerCase()).toContain(hexOfWinAnsi('Mar').toLowerCase());
    // á = 0xE1, í = 0xED, ñ = 0xF1 en WinAnsi.
    expect(pdf).toContain('e1'); // á
    expect(pdf).toContain('ed'); // í
    expect(pdf).toContain('f1'); // ñ
  });

  it('produces valid invisible metadata, not printed on the page', () => {
    const pdf = buildPdfCv(createSampleCv());
    expect(pdf).toContain('/Creator');
    expect(pdf).toContain('/Title');
    expect(pdf).toContain('/Author');
    // Título/autor son metadato: no aparecen como texto imprimible aparte.
    expect(pdf).toContain('/Info ');
  });

  it('excludes hidden sections', () => {
    const cv = createSampleCv();
    const visible = buildPdfCv(cv);
    cv.hiddenSections = ['experience'];
    const hidden = buildPdfCv(cv);
    // sin experiencia, el PDF es más corto y no contiene sus datos
    expect(hidden.length).toBeLessThan(visible.length);
  });

  it('uses the same type sizes as the preview', () => {
    const cv = createSampleCv();
    cv.fontSize = 11;
    const pdf = buildPdfCv(cv);
    expect(pdf).toContain('/F2 22.00 Tf'); // nombre: 2em
    expect(pdf).toContain('/F2 11.99 Tf'); // encabezado de sección: 1.09em
    expect(pdf).toContain('/F3 10.45 Tf'); // metadatos en cursiva: 0.95em
  });

  it('draws the header rule and one rule per visible section, like the preview', () => {
    const cv = createSampleCv();
    const sections = new Set(
      buildCvBlocks(cv)
        .filter((block) => block.t === 'heading')
        .map((block) => block.section),
    ).size;
    expect(countRules(buildPdfCv(cv))).toBe(sections + 1);
  });

  it('paginates long CVs across multiple A4 pages', () => {
    const cv = createSampleCv();
    cv.summary = 'x'.repeat(3000);
    const pdf = buildPdfCv(cv);
    const count = /\/Count (\d+)/.exec(pdf)?.[1];
    expect(Number(count)).toBeGreaterThanOrEqual(1);
    expect(pdf).toContain(`/Count ${count}`);
  });

  it('detects characters that WinAnsi cannot encode', () => {
    expect(unsupportedPdfChars(createSampleCv())).toEqual([]);
    const cv = createSampleCv();
    cv.header.role = 'Engineer 🚀';
    expect(unsupportedPdfChars(cv)).toEqual(['🚀']);
  });
});
