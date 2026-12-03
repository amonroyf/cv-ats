import { AtsService } from './ats.service';
import { createEmptyCv, createSampleCv } from './cv-factory';

describe('AtsService', () => {
  let service: AtsService;

  beforeEach(() => {
    service = new AtsService();
  });

  it('uses the agreed weights (35 + 35 + 20 + 10)', () => {
    const report = service.analyze(createSampleCv());
    const totals = Object.fromEntries(
      report.categories.map((category) => [category.key, category.total]),
    );
    expect(totals).toEqual({
      format: 35,
      content: 35,
      quality: 20,
      optimization: 10,
    });
    expect(report.checks.reduce((sum, check) => sum + check.weight, 0)).toBe(100);
  });

  it('scores a complete sample CV as ATS compatible', () => {
    const report = service.analyze(createSampleCv());
    expect(report.score).toBeGreaterThanOrEqual(85);
    expect(report.level).toBe('good');
    expect(report.checks.filter((check) => check.status === 'fail')).toEqual([]);
  });

  it('scores a blank CV low and flags missing contact data', () => {
    const report = service.analyze(createEmptyCv());
    expect(report.score).toBeLessThan(60);
    expect(report.level).toBe('low');
    const contact = report.checks.find((check) => check.id === 'content-contact');
    expect(contact?.status).toBe('fail');
    expect(contact?.earned).toBe(0);
  });

  it('gives partial credit when only some contact fields exist', () => {
    const cv = createEmptyCv();
    cv.header.email = 'persona@example.com';
    cv.header.phone = '3001234567';
    const report = service.analyze(cv);
    const contact = report.checks.find((check) => check.id === 'content-contact');
    expect(contact?.earned).toBe(4);
    expect(contact?.status).toBe('warn');
  });

  it('penalizes weak phrases and sensitive personal data', () => {
    const cv = createSampleCv();
    cv.experience[0].bullets = [
      'Responsable de atender las solicitudes de clientes.',
      'Ayudé a mejorar el proceso de facturación.',
      'Participe en reuniones semanales con el equipo.',
    ];
    cv.summary = 'Estado civil: soltera. Edad: 30 años. ' + cv.summary;
    const report = service.analyze(cv);
    expect(
      report.checks.find((check) => check.id === 'quality-weak-phrases')?.status,
    ).toBe('fail');
    expect(
      report.checks.find((check) => check.id === 'quality-sensitive')?.status,
    ).toBe('fail');
  });

  it('extracts missing keywords from a pasted job description', () => {
    const cv = createSampleCv();
    const description =
      'Buscamos una persona con experiencia en Java, Spring Boot, PostgreSQL y React. ' +
      'Requisitos: trabajo en equipo y buenas habilidades de comunicación.';
    const match = service.compareJob(cv, description);

    expect(match).not.toBeNull();
    expect(match!.keywords).toContain('java');
    expect(match!.keywords).toContain('spring');
    expect(match!.keywords).toContain('postgresql');
    expect(match!.keywords).toContain('react');
    expect(match!.keywords).not.toContain('experiencia');
    expect(match!.keywords).not.toContain('equipo');
    expect(match!.matched).toContain('java');
    expect(match!.missing).toContain('react');
    expect(match!.coverage).toBeGreaterThan(0);
    expect(match!.coverage).toBeLessThan(100);
  });

  it('matches gender variants of the same keyword', () => {
    const cv = createSampleCv();
    const match = service.compareJob(cv, 'Buscamos desarrollador senior.');
    expect(match!.matched).toContain('desarrollador');
  });

  it('returns no match for an empty job description', () => {
    expect(service.compareJob(createSampleCv(), '   ')).toBeNull();
  });

  it('does not match keywords that only exist in hidden sections', () => {
    const cv = createSampleCv();
    cv.skills[0].items.push('Kubernetes');
    const description = 'Necesitamos Kubernetes en el equipo.';

    expect(service.compareJob(cv, description)!.matched).toContain('kubernetes');
    cv.hiddenSections = ['skills'];
    expect(service.compareJob(cv, description)!.missing).toContain('kubernetes');
  });

  it('flags a CV that is too long for two pages', () => {
    const cv = createSampleCv();
    cv.summary = 'x'.repeat(6000);
    const report = service.analyze(cv);
    expect(
      report.checks.find((check) => check.id === 'quality-length')?.status,
    ).toBe('fail');
  });

  it('does not score content from hidden sections', () => {
    const cv = createSampleCv();
    cv.hiddenSections = ['experience', 'skills'];
    const report = service.analyze(cv);
    expect(
      report.checks.find((check) => check.id === 'content-experience-dates')?.status,
    ).toBe('fail');
    expect(
      report.checks.find((check) => check.id === 'opt-skills-breadth')?.status,
    ).toBe('fail');
    expect(report.score).toBeLessThan(85);
  });

  it('detects job-title keywords repeated outside the headline', () => {
    const cv = createSampleCv();
    cv.header.role = 'Ingeniera de Datos';
    cv.summary = cv.summary.replace('Desarrolladora Full Stack Senior', 'Profesional');
    const report = service.analyze(cv);
    const keywords = report.checks.find((check) => check.id === 'opt-role-keywords');
    expect(keywords?.status).not.toBe('pass');
  });

  it('flags experience that is not in reverse chronological order', () => {
    const cv = createSampleCv();
    const report = service.analyze(cv);
    expect(report.checks.find((check) => check.id === 'content-chronological')?.status).toBe(
      'pass',
    );

    // Se invierte el orden: el empleo más antiguo queda primero.
    cv.experience.reverse();
    const reordered = service.analyze(cv);
    expect(
      reordered.checks.find((check) => check.id === 'content-chronological')?.status,
    ).toBe('fail');
  });

  it('suggests spelling out acronyms on first use', () => {
    const cv = createSampleCv();
    cv.summary = `${cv.summary} Manejo diario de SEO y CRM.`;
    const report = service.analyze(cv);
    const acronyms = report.checks.find((check) => check.id === 'opt-acronyms');
    expect(acronyms?.status).toBe('warn');
    expect(acronyms?.earned).toBeLessThan(acronyms!.weight);

    cv.summary = `${cv.summary} Optimización de motores de búsqueda (SEO), gestión de relaciones con el cliente (CRM) e interfaz de programación de aplicaciones (API).`;
    const expanded = service.analyze(cv);
    expect(expanded.checks.find((check) => check.id === 'opt-acronyms')?.status).toBe('pass');
  });

  it('requires at least 10 pt of font size', () => {
    const cv = createSampleCv();
    cv.fontSize = 9.5;
    const report = service.analyze(cv);
    expect(report.checks.find((check) => check.id === 'format-font')?.status).toBe('fail');
    cv.fontSize = 10;
    expect(service.analyze(cv).checks.find((check) => check.id === 'format-font')?.status).toBe(
      'pass',
    );
  });
});
