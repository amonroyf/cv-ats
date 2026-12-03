import { createEmptyCv, createSampleCv } from './cv-factory';
import { BULLET_CHARS_LIMIT, buildAtsTextView } from './ats-text';
import { buildCvText } from './cv-outline';

describe('buildAtsTextView', () => {
  it('muestra el mismo texto que el TXT exportado', () => {
    const cv = createSampleCv();
    expect(buildAtsTextView(cv).text).toBe(buildCvText(cv));
  });

  it('marca las secciones visibles que quedaron vacías y no las ocultas', () => {
    const cv = createEmptyCv();
    cv.header.fullName = 'Ana Pérez';
    cv.experience = [
      {
        id: 'e1',
        role: 'Analista',
        company: 'Banco',
        location: '',
        startDate: '2020-01',
        endDate: '2021-01',
        current: false,
        bullets: ['Reduje los tiempos de cierre en 30%.'],
      },
    ];

    const emptySections = buildAtsTextView(cv)
      .issues.filter((issue) => issue.kind === 'empty')
      .map((issue) => issue.section);
    expect(emptySections).not.toContain('experience');
    expect(emptySections).toContain('summary');
    expect(emptySections).toContain('skills');

    cv.hiddenSections = ['summary', 'skills'];
    const afterHide = buildAtsTextView(cv).issues.filter((issue) => issue.kind === 'empty');
    expect(afterHide.map((issue) => issue.section)).not.toContain('summary');
    expect(afterHide.map((issue) => issue.section)).not.toContain('skills');
  });

  it('avisa de las viñetas que no caben en dos líneas', () => {
    const cv = createEmptyCv();
    cv.experience = [
      {
        id: 'e1',
        role: 'Jefa de proyecto',
        company: 'Minera',
        location: '',
        startDate: '2019-03',
        endDate: '2022-06',
        current: false,
        bullets: ['Lideré el equipo.', 'x'.repeat(BULLET_CHARS_LIMIT + 5)],
      },
    ];

    const longBullets = buildAtsTextView(cv).issues.filter(
      (issue) => issue.kind === 'long-bullet',
    );
    expect(longBullets.length).toBe(1);
    expect(longBullets[0].detail).toContain('Minera — Jefa de proyecto');
    expect(longBullets[0].detail).toContain(`${BULLET_CHARS_LIMIT + 5} caracteres`);
  });

  it('detecta fechas incompletas en experiencia y formación', () => {
    const cv = createEmptyCv();
    cv.experience = [
      {
        id: 'e1',
        role: 'Analista',
        company: 'Banco',
        location: '',
        startDate: '2020-13',
        endDate: '',
        current: true,
        bullets: [],
      },
    ];
    cv.education = [
      {
        id: 'edu1',
        degree: 'Ingeniería Comercial',
        institution: 'Universidad de Chile',
        location: '',
        startDate: '',
        endDate: '',
        details: '',
      },
    ];

    const dates = buildAtsTextView(cv).issues.filter((issue) => issue.kind === 'date');
    expect(dates.length).toBe(2);
    expect(dates[0].detail).toContain('Banco — Analista');
    expect(dates[0].detail).toContain('inicio');
    expect(dates[1].section).toBe('education');
  });

  it('no marca el término de un trabajo actual', () => {
    const cv = createSampleCv();
    const dates = buildAtsTextView(cv).issues.filter((issue) => issue.kind === 'date');
    expect(dates.length).toBe(0);
  });
});
