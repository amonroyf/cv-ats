import { createSampleCv } from './cv-factory';
import { buildCvOutline, buildCvText } from './cv-outline';

describe('cv-outline', () => {
  it('exports plain text with section labels and bullets', () => {
    const text = buildCvText(createSampleCv());
    expect(text).toContain('Experiencia Laboral');
    expect(text).toContain('Perfil Profesional');
    expect(text).toContain('- Lideré la modernización');
    expect(text).not.toContain('<');
    expect(text.endsWith('\n')).toBeTrue();
  });

  it('respects hidden sections in the text export', () => {
    const cv = createSampleCv();
    cv.hiddenSections = ['skills'];
    expect(buildCvText(cv)).not.toContain('Habilidades Técnicas');
  });

  it('builds ordered blocks that mirror the rendered document', () => {
    const blocks = buildCvOutline(createSampleCv());
    const kinds = blocks.map((block) => block.kind);
    expect(kinds[0]).toBe('title');
    expect(kinds).toContain('heading');
    expect(kinds).toContain('bullet');
    expect(kinds).toContain('entry');
    // El encabezado de sección precede a su primera entrada.
    const firstHeading = kinds.indexOf('heading');
    expect(kinds.indexOf('entry')).toBeGreaterThan(firstHeading);
  });
});
