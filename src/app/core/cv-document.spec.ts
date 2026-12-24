import { createSampleCv } from './cv-factory';
import { buildCvDocument, escapeHtml, renderCvBody } from './cv-document';

describe('cv-document', () => {
  it('escapes user input before injecting it into the preview', () => {
    expect(escapeHtml('<script>alert("x")</script>')).toBe(
      '&lt;script&gt;alert(&quot;x&quot;)&lt;/script&gt;',
    );

    const cv = createSampleCv();
    cv.header.fullName = '<img src=x onerror=alert(1)>';
    const body = renderCvBody(cv);
    expect(body).not.toContain('<img');
    expect(body).toContain('&lt;img');
  });

  it('renders sections in the configured order', () => {
    const cv = createSampleCv();
    cv.sectionOrder = ['education', 'summary', 'experience', 'skills'];
    const body = renderCvBody(cv);
    const education = body.indexOf('cv-section-education');
    const summary = body.indexOf('cv-section-summary');
    const experience = body.indexOf('cv-section-experience');
    expect(education).toBeGreaterThan(-1);
    expect(education).toBeLessThan(summary);
    expect(summary).toBeLessThan(experience);
  });

  it('does not render hidden sections', () => {
    const cv = createSampleCv();
    cv.hiddenSections = ['skills'];
    const body = renderCvBody(cv);
    expect(body).not.toContain('Habilidades Técnicas');
    expect(body).toContain('Experiencia Laboral');
  });

  it('falls back to placeholders only for the preview', () => {
    const cv = createSampleCv();
    cv.header.fullName = '';
    expect(renderCvBody(cv, { placeholders: true })).toContain('Tu Nombre');
    expect(renderCvBody(cv)).not.toContain('Tu Nombre');
  });

  it('builds a standalone HTML document with the selected language and font size', () => {
    const cv = createSampleCv();
    cv.language = 'en';
    cv.fontSize = 10.5;
    const html = buildCvDocument(cv);
    expect(html).toContain('<html lang="en">');
    expect(html).toContain('--cv-font-size:10.5pt');
    expect(html).toContain('Work Experience');
    expect(html).toContain('<!DOCTYPE html>');
    expect(html).toContain('@page { size: A4; margin: 20mm; }');
  });

  it('renders location as plain text, not as a bogus URL', () => {
    const body = renderCvBody(createSampleCv());
    expect(body).toContain('<strong>Ubicación:</strong> Santiago, Chile');
    expect(body).not.toContain('href="https://Santiago, Chile"');
    expect(body).toContain('href="mailto:camila.fuentes@example.com"');
  });
});
