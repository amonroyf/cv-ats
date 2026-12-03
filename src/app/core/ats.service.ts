import { Injectable } from '@angular/core';
import {
  AtsCategory,
  AtsCategoryKey,
  AtsCheck,
  AtsReport,
  AtsStatus,
  CvData,
} from '../models/cv.model';
import { ATS_CATEGORY_LABELS } from './cv-labels';
import { cvPlainText } from './cv-document';

export interface JobMatch {
  keywords: string[];
  matched: string[];
  missing: string[];
  coverage: number;
}

const JOB_STOPWORDS = new Set([
  'de', 'del', 'la', 'el', 'los', 'las', 'una', 'uno', 'que', 'con', 'para', 'por',
  'como', 'más', 'muy', 'sobre', 'entre', 'desde', 'hasta', 'durante', 'según',
  'experiencia', 'experiencias', 'conocimientos', 'habilidades', 'capacidad',
  'persona', 'perfil', 'cargo', 'puesto', 'funciones', 'tareas', 'responsabilidades',
  'requisitos', 'requerimientos', 'buscamos', 'ofrecemos', 'postulante', 'candidato',
  'empresa', 'equipo', 'trabajo', 'laboral', 'años', 'año', 'deseo', 'debe', 'será',
  'the', 'and', 'for', 'with', 'from', 'this', 'that', 'have', 'has', 'our', 'your',
  'you', 'are', 'will', 'into', 'about', 'role', 'position', 'required', 'requirements',
  'skills', 'ability', 'experience', 'years', 'team', 'work', 'company', 'job',
  'candidate', 'profile', 'responsibilities', 'knowledge', 'looking', 'need',
  'bueno', 'buena', 'buenos', 'buenas', 'mejor', 'mejores',
]);

function containsWord(text: string, word: string): boolean {
  const variants = new Set<string>([word]);
  if (word.endsWith('s')) variants.add(word.slice(0, -1));
  // "desarrolladora" y "desarrollador" se tratan como la misma palabra clave.
  if (word.length > 5 && word.endsWith('a')) variants.add(word.slice(0, -1));
  if (word.length > 5 && (word.endsWith('o') || word.endsWith('or'))) variants.add(word + 'a');
  return [...variants].some((variant) => {
    const escaped = variant.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    return new RegExp(`(^|[^a-z0-9])${escaped}($|[^a-z0-9])`).test(text);
  });
}

const ACTION_VERBS = new Set([
  'lidere',
  'disene',
  'implemente',
  'desarrolle',
  'construi',
  'integre',
  'corregi',
  'escribi',
  'optimice',
  'automatice',
  'documente',
  'coordine',
  'instrumente',
  'acompané',
  'acompane',
  'gestione',
  'migre',
  'reduje',
  'logre',
  'aumente',
  'mejore',
  'cree',
  'defini',
  'ejecute',
  'valide',
  'analice',
  'administre',
  'configure',
  'despliegue',
  'mantuve',
  'negocie',
  'presente',
  'capacite',
  'dirigi',
  'planifique',
  'supervise',
  'transforme',
  'modernice',
  'estandarice',
  'impulse',
  'promovi',
  'refactorice',
  'resolvi',
  'propuse',
  'rediseñe',
  'redisené',
  'redisené',
  'garantice',
  'fortaleci',
  'incorpore',
  'reestructure',
  'reduje',
  'genere',
  'lidere',
  'modele',
  'orqueste',
  'priorice',
  'redistribui',
  'sostuve',
  'traduje',
  'unifique',
  'agilice',
  'amplie',
  'consolide',
  'depure',
  'fortaleci',
  'guie',
  'optimice',
  'reduje',
  'sistematice',
  'verifique',
  'led',
  'designed',
  'implemented',
  'developed',
  'built',
  'integrated',
  'fixed',
  'wrote',
  'optimized',
  'automated',
  'documented',
  'coordinated',
  'managed',
  'migrated',
  'reduced',
  'increased',
  'improved',
  'created',
  'defined',
  'executed',
  'validated',
  'analyzed',
  'configured',
  'deployed',
  'maintained',
  'negotiated',
  'presented',
  'trained',
  'directed',
  'planned',
  'supervised',
  'transformed',
  'modernized',
  'standardized',
  'drove',
  'delivered',
  'launched',
  'mentored',
  'streamlined',
  'spearheaded',
  'achieved',
  'architected',
  'orchestrated',
  'scaled',
  'secured',
  'shipped',
]);

const WEAK_PHRASES = [
  'responsable de',
  'encargado de',
  'encargada de',
  'a cargo de',
  'ayude a',
  'apoye en',
  'participe en',
  'colabore en',
  'funciones incluian',
  'responsible for',
  'duties included',
  'helped with',
  'worked on',
  'assisted with',
  'in charge of',
  'tasked with',
];

const SENSITIVE_PATTERNS: RegExp[] = [
  /\bedad\s*[:=]/, /\bfecha de nacimiento\b/, /\bestado civil\b/, /\bcedula\b/,
  /\bcedula de ciudadania\b/, /\bdni\b/, /\bdate of birth\b/, /\bmarital status\b/,
  /\bnacionalidad\b/, /\bnationality\b/, /\breligion\b/, /\breligión\b/,
  /\bnumero de identificacion\b/, /\bnumero de identificación\b/,
];

// Siglas frecuentes y su término completo (ES/EN) para la sugerencia de
// "escribe el término completo la primera vez" de las guías ATS 2025-26.
const ACRONYMS: Record<string, string[]> = {
  seo: ['search engine optimization', 'optimización de motores de búsqueda'],
  crm: ['customer relationship management', 'gestión de relaciones con el cliente'],
  kpi: ['key performance indicator', 'indicador clave de desempeño'],
  roi: ['return on investment', 'retorno de la inversión'],
  erp: ['enterprise resource planning', 'planificación de recursos empresariales'],
  ux: ['user experience', 'experiencia de usuario'],
  ui: ['user interface', 'interfaz de usuario'],
  saas: ['software as a service', 'software como servicio'],
  api: ['application programming interface', 'interfaz de programación de aplicaciones'],
  sdk: ['software development kit', 'kit de desarrollo de software'],
  sla: ['service level agreement', 'acuerdo de nivel de servicio'],
  okr: ['objectives and key results', 'objetivos y resultados clave'],
  b2b: ['business to business'],
  b2c: ['business to consumer'],
  ml: ['machine learning', 'aprendizaje automático'],
  nlp: ['natural language processing', 'procesamiento de lenguaje natural'],
  bi: ['business intelligence', 'inteligencia de negocios'],
};

export function normalizeText(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();
}

function bulletSegments(cv: CvData): string[] {
  return cv.experience.flatMap((job) => job.bullets.map((b) => b.trim())).filter(Boolean);
}

function firstWord(value: string): string {
  const match = /[A-Za-zÁÉÍÓÚÜÑáéíóúüñ]+/.exec(value);
  return match ? normalizeText(match[0]) : '';
}

function clamp(value: number, min = 0, max = 1): number {
  return Math.min(max, Math.max(min, value));
}

function applyVisibility(cv: CvData): CvData {
  const shown = (key: CvData['sectionOrder'][number]) => !cv.hiddenSections.includes(key);
  return {
    ...cv,
    summary: shown('summary') ? cv.summary : '',
    experience: shown('experience') ? cv.experience : [],
    skills: shown('skills') ? cv.skills : [],
    education: shown('education') ? cv.education : [],
    projects: shown('projects') ? cv.projects : [],
    certifications: shown('certifications') ? cv.certifications : [],
    achievements: shown('achievements') ? cv.achievements : [],
    volunteering: shown('volunteering') ? cv.volunteering : [],
    languages: shown('languages') ? cv.languages : [],
    references: shown('references') ? cv.references : [],
  };
}

function statusFor(fraction: number): AtsStatus {
  if (fraction >= 0.999) return 'pass';
  if (fraction > 0) return 'warn';
  return 'fail';
}

interface CheckInput {
  id: string;
  category: AtsCategoryKey;
  weight: number;
  fraction: number;
  label: string;
  hint: string;
  status?: AtsStatus;
}

@Injectable({ providedIn: 'root' })
export class AtsService {
  analyze(cv: CvData): AtsReport {
    const checks: AtsCheck[] = [];
    const add = (input: CheckInput) => {
      const fraction = clamp(input.fraction);
      checks.push({
        id: input.id,
        category: input.category,
        weight: input.weight,
        earned: Number((input.weight * fraction).toFixed(2)),
        status: input.status ?? statusFor(fraction),
        label: input.label,
        hint: input.hint,
      });
    };

    const view = applyVisibility(cv);
    const bullets = bulletSegments(view);
    const allText = normalizeText(cvPlainText(view));
    const jobText = normalizeText(
      [
        view.summary,
        ...view.experience.flatMap((job) => [job.role, job.company, ...job.bullets]),
        ...view.skills.flatMap((group) => [group.category, ...group.items]),
        ...view.projects.flatMap((project) => [project.name, project.description, project.stack]),
        ...view.certifications.map((item) => item.name),
      ].join(' '),
    );
    const summaryLength = view.summary.trim().length;
    // Guías ATS 2025-26: la experiencia debe ir de más reciente a más antiguo.
    const datedExperience = view.experience.filter((job) =>
      /^\d{4}-\d{2}$/.test(job.startDate),
    );
    let orderedPairs = 0;
    for (let i = 1; i < datedExperience.length; i++) {
      if (datedExperience[i].startDate <= datedExperience[i - 1].startDate) orderedPairs++;
    }

    // ---------- Formato (35) ----------
    add({
      id: 'format-columns',
      category: 'format',
      weight: 10,
      fraction: 1,
      label: 'Plantilla de una sola columna',
      hint: 'La plantilla usa una columna, sin tablas ni bloques laterales: los ATS leen el texto en el orden correcto.',
    });
    add({
      id: 'format-no-visuals',
      category: 'format',
      weight: 5,
      fraction: 1,
      label: 'Sin foto, íconos ni gráficos',
      hint: 'El diseño no incluye foto, íconos ni barras de nivel, elementos que suelen romper el parseo.',
    });
    add({
      id: 'format-font',
      category: 'format',
      weight: 5,
      fraction:
        cv.fontSize >= 10 && cv.fontSize <= 12 ? 1 : cv.fontSize > 12 ? 0.5 : 0,
      label: 'Tamaño de letra legible (10–12 pt)',
      hint: 'Usa entre 10 y 12 pt: las guías ATS actuales desaconsejan fuentes menores a 10 pt.',
    });
    const datedEntries = [...view.experience, ...view.education];
    const validDates = datedEntries.filter((entry) =>
      /^\d{4}-\d{2}$/.test(entry.startDate),
    );
    add({
      id: 'format-dates',
      category: 'format',
      weight: 10,
      fraction: datedEntries.length ? validDates.length / datedEntries.length : 0,
      label: 'Fechas completas y consistentes',
      hint: 'Cada puesto y cada estudio debe tener fecha de inicio en formato mes/año. Las fechas completas ordenan tu trayectoria para el ATS.',
    });
    add({
      id: 'format-pdf',
      category: 'format',
      weight: 5,
      fraction: 1,
      label: 'PDF de texto y márgenes A4',
      hint: 'El PDF se genera localmente con texto seleccionable, márgenes A4 y sin encabezados/pies; nunca lo escanees como imagen.',
    });

    // ---------- Contenido (35) ----------
    const emailOk = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cv.header.email.trim());
    const phoneOk = (cv.header.phone.match(/\d/g) ?? []).length >= 7;
    const contactPoints =
      (emailOk ? 2 : 0) +
      (phoneOk ? 2 : 0) +
      (cv.header.location.trim() ? 2 : 0) +
      (cv.header.linkedin.trim() ? 2 : 0);
    add({
      id: 'content-contact',
      category: 'content',
      weight: 8,
      fraction: contactPoints / 8,
      label: 'Datos de contacto completos',
      hint: 'Incluye email válido, teléfono, ciudad y LinkedIn. El ATS y el reclutador deben poder contactarte sin buscar en otras fuentes.',
    });
    add({
      id: 'content-title',
      category: 'content',
      weight: 3,
      fraction: cv.header.role.trim().length >= 3 ? 1 : 0,
      label: 'Titular profesional claro',
      hint: 'Escribe debajo de tu nombre el cargo al que apuntas, con las palabras que usa la vacante.',
    });
    add({
      id: 'content-summary',
      category: 'content',
      weight: 3,
      fraction:
        summaryLength >= 300 && summaryLength <= 900
          ? 1
          : summaryLength >= 150 && summaryLength <= 1100
            ? 0.5
            : 0,
      label: 'Perfil de 3 a 5 líneas',
      hint: 'Resume en 300–900 caracteres tu experiencia, especialidad y mayor logro. Evita párrafos que ocupen media página.',
    });
    add({
      id: 'content-experience-dates',
      category: 'content',
      weight: 4,
      fraction: view.experience.length
        ? view.experience.filter((job) => /^\d{4}-\d{2}$/.test(job.startDate)).length /
          view.experience.length
        : 0,
      label: 'Experiencia con fecha de inicio',
      hint: 'Agrega al menos un empleo con mes y año de inicio. Sin fechas, el ATS no puede calcular tu trayectoria.',
    });
    const verbCount = bullets.filter((bullet) => ACTION_VERBS.has(firstWord(bullet))).length;
    add({
      id: 'content-action-verbs',
      category: 'content',
      weight: 5,
      fraction: bullets.length ? verbCount / bullets.length : 0,
      label: 'Bullets con verbos de acción',
      hint: 'Empieza cada logro con un verbo en pasado: lideré, implementé, reduje, diseñé. Evita “responsable de”.',
    });
    const quantified = bullets.filter((bullet) => /\d|%/.test(bullet)).length;
    add({
      id: 'content-metrics',
      category: 'content',
      weight: 4,
      fraction: bullets.length ? clamp(quantified / bullets.length / 0.3) : 0,
      label: 'Logros cuantificados',
      hint: 'Incluye números, porcentajes o tiempos en al menos un tercio de tus bullets: “reduje 42%”, “12.000 usuarios”.',
    });
    add({
      id: 'content-education',
      category: 'content',
      weight: 3,
      fraction: view.education.some(
        (entry) => entry.degree.trim() && entry.institution.trim(),
      )
        ? 1
        : 0,
      label: 'Formación académica',
      hint: 'Añade título e institución. Si no tienes título, incluye la formación técnica o los cursos más relevantes.',
    });
    add({
      id: 'content-skills',
      category: 'content',
      weight: 2,
      fraction: view.skills.some(
        (group) => group.category.trim() && group.items.filter((item) => item.trim()).length >= 3,
      )
        ? 1
        : 0,
      label: 'Habilidades agrupadas por categoría',
      hint: 'Organiza las tecnologías en grupos (Backend, Frontend, Bases de datos) en lugar de una lista suelta.',
    });
    add({
      id: 'content-chronological',
      category: 'content',
      weight: 3,
      fraction:
        datedExperience.length < 2
          ? 1
          : orderedPairs / (datedExperience.length - 1),
      label: 'Experiencia de más reciente a más antigua',
      hint: 'Ordena los empleos en orden cronológico inverso: los ATS leen las fechas de arriba hacia abajo para calcular tu trayectoria.',
    });

    // ---------- Calidad (20) ----------
    const textLength = cvPlainText(view).length;
    const maxCharsForTwoPages = Math.round((4200 * 11) / cv.fontSize);
    add({
      id: 'quality-length',
      category: 'quality',
      weight: 5,
      fraction:
        textLength >= 800 && textLength <= maxCharsForTwoPages
          ? 1
          : textLength >= 500 && textLength <= maxCharsForTwoPages * 1.35
            ? 0.5
            : 0,
      label: 'Extensión de 1 a 2 páginas',
      hint: 'Apunta a 1–2 páginas. Si tienes menos de 5 años de experiencia, una sola página suele ser suficiente.',
    });
    const bulletLengths = bullets.map((bullet) => bullet.length);
    const maxBullet = bulletLengths.length ? Math.max(...bulletLengths) : 0;
    const avgBullet = bulletLengths.length
      ? bulletLengths.reduce((sum, length) => sum + length, 0) / bulletLengths.length
      : 0;
    add({
      id: 'quality-bullets',
      category: 'quality',
      weight: 4,
      fraction:
        !bulletLengths.length
          ? 0
          : maxBullet > 320
            ? 0.25
            : maxBullet > 260 || avgBullet > 210 || avgBullet < 40
              ? 0.5
              : 1,
      label: 'Bullets de 1 a 2 líneas',
      hint: 'Cada logro debe caber en una o dos líneas. Divide los bullets largos y elimina contexto que no aporte.',
    });
    const weakHits = WEAK_PHRASES.filter((phrase) => allText.includes(normalizeText(phrase))).length;
    add({
      id: 'quality-weak-phrases',
      category: 'quality',
      weight: 4,
      fraction: weakHits === 0 ? 1 : weakHits <= 2 ? 0.5 : 0,
      label: 'Sin frases débiles',
      hint: 'Reemplaza “responsable de”, “ayudé con” o “participe en” por un verbo de acción con resultado.',
    });
    const sensitiveHits = SENSITIVE_PATTERNS.filter((pattern) => pattern.test(allText)).length;
    add({
      id: 'quality-sensitive',
      category: 'quality',
      weight: 3,
      fraction: sensitiveHits === 0 ? 1 : 0,
      label: 'Sin datos personales sensibles',
      hint: 'No incluyas edad, estado civil, documento de identidad, nacionalidad ni religión: no suman y pueden generar sesgos.',
    });
    const cleanupTargets = [view.summary, ...bullets];
    const cleanupHits = cleanupTargets.filter(
      (text) => /\s{2,}/.test(text) || /\s[,.;:]/.test(text) || /\.\./.test(text) || /,,/.test(text),
    ).length;
    const shouting = cleanupTargets.some((text) =>
      text
        .split(/\s+/)
        .some((word) => /^[A-ZÁÉÍÓÚÜÑ]{6,}$/.test(word)),
    );
    add({
      id: 'quality-cleanup',
      category: 'quality',
      weight: 4,
      fraction: cleanupHits === 0 && !shouting ? 1 : cleanupHits <= 2 ? 0.5 : 0,
      label: 'Texto limpio y consistente',
      hint: 'Revisa espacios dobles, puntuación suelta y palabras enteras en mayúsculas. El detalle también comunica rigor.',
    });

    // ---------- Optimización (10) ----------
    add({
      id: 'opt-titles',
      category: 'optimization',
      weight: 3,
      fraction: 1,
      label: 'Títulos de sección estándar',
      hint: 'La plantilla usa títulos reconocibles (“Experiencia Laboral”, “Educación”), no nombres creativos que el ATS no entiende.',
    });
    const stopwords = new Set(['de', 'del', 'la', 'el', 'y', 'en', 'para', 'con', 'the', 'and', 'of']);
    const roleTokens = normalizeText(cv.header.role)
      .split(/[^a-z0-9+#.]+/)
      .filter((token) => token.length >= 3 && !stopwords.has(token));
    const matchedTokens = roleTokens.filter((token) => jobText.includes(token)).length;
    add({
      id: 'opt-role-keywords',
      category: 'optimization',
      weight: 3,
      fraction: roleTokens.length ? matchedTokens / roleTokens.length : 0,
      label: 'Palabras clave del cargo en el contenido',
      hint: 'Repite de forma natural las palabras del titular dentro del perfil, la experiencia y las habilidades.',
    });
    const skillCount = view.skills.reduce(
      (sum, group) => sum + group.items.filter((item) => item.trim()).length,
      0,
    );
    add({
      id: 'opt-skills-breadth',
      category: 'optimization',
      weight: 2,
      fraction: skillCount >= 8 ? 1 : skillCount >= 5 ? 0.5 : 0,
      label: 'Suficientes habilidades relevantes',
      hint: 'Incluye al menos 8 tecnologías o competencias, priorizando las que aparecen en la oferta de trabajo.',
    });
    // Guías ATS 2025-26: escribe el término completo con la sigla entre
    // paréntesis la primera vez para que el ATS encuentre ambas búsquedas.
    const rawText = cvPlainText(view);
    const foundAcronyms = Object.keys(ACRONYMS).filter((acronym) =>
      new RegExp(`\\b${acronym}s?\\b`, 'i').test(rawText),
    );
    const expandedAcronyms = foundAcronyms.filter((acronym) =>
      ACRONYMS[acronym].some((full) => allText.includes(normalizeText(full))),
    );
    add({
      id: 'opt-acronyms',
      category: 'optimization',
      weight: 2,
      fraction:
        foundAcronyms.length === 0
          ? 1
          : 0.5 + 0.5 * (expandedAcronyms.length / foundAcronyms.length),
      label: 'Siglas explicadas entre paréntesis',
      hint: 'La primera vez que uses una sigla, escribe el término completo seguido de la sigla: “interfaz de programación de aplicaciones (API)”. Así el ATS encuentra las dos búsquedas.',
    });

    const categories: AtsCategory[] = (
      ['format', 'content', 'quality', 'optimization'] as AtsCategoryKey[]
    ).map((key) => {
      const categoryChecks = checks.filter((check) => check.category === key);
      const earned = categoryChecks.reduce((sum, check) => sum + check.earned, 0);
      const total = categoryChecks.reduce((sum, check) => sum + check.weight, 0);
      return {
        key,
        label: ATS_CATEGORY_LABELS[key],
        earned: Number(earned.toFixed(2)),
        total,
        score: total ? Math.round((earned / total) * 100) : 0,
      };
    });

    const score = Math.round(checks.reduce((sum, check) => sum + check.earned, 0));
    return {
      score,
      level: score >= 85 ? 'good' : score >= 60 ? 'mid' : 'low',
      categories,
      checks,
    };
  }

  compareJob(cv: CvData, jobDescription: string): JobMatch | null {
    if (!jobDescription.trim()) return null;

    const frequencies = new Map<string, number>();
    for (const token of normalizeText(jobDescription).split(/[^a-z0-9]+/)) {
      if (token.length < 4 || JOB_STOPWORDS.has(token)) continue;
      frequencies.set(token, (frequencies.get(token) ?? 0) + 1);
    }
    const keywords = [...frequencies.entries()]
      .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
      .slice(0, 24)
      .map(([word]) => word);

    const visibleText = normalizeText(cvPlainText(applyVisibility(cv)));
    const matched = keywords.filter((word) => containsWord(visibleText, word));
    const missing = keywords.filter((word) => !containsWord(visibleText, word));
    return {
      keywords,
      matched,
      missing,
      coverage: keywords.length
        ? Math.round((matched.length / keywords.length) * 100)
        : 0,
    };
  }

}
