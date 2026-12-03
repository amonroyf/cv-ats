import { CvData, SectionKey } from '../models/cv.model';
import { SECTION_LABELS } from './cv-labels';
import { buildCvBlocks } from './cv-layout';
import { buildCvText } from './cv-outline';

/**
 * Vista "Texto para ATS": el CV en texto plano, en orden de lectura, tal como
 * lo recibe un parser, más avisos sobre lo que en pantalla se ve bien pero en
 * texto plano se pierde (secciones vacías, viñetas muy largas, fechas a medias).
 *
 * Usa las mismas funciones que el TXT exportado (`buildCvText`), así que lo que
 * se ve aquí es exactamente el archivo que lee la máquina.
 */

/** A ~11 pt una línea del CV ronda los 105 caracteres; dos líneas, ~210. */
export const BULLET_CHARS_LIMIT = 220;

export type AtsTextIssueKind = 'empty' | 'long-bullet' | 'date';

export interface AtsTextIssue {
  kind: AtsTextIssueKind;
  section: SectionKey;
  detail: string;
  hint: string;
}

export interface AtsTextView {
  text: string;
  chars: number;
  lines: number;
  issues: AtsTextIssue[];
}

const MONTH_RE = /^\d{4}-(0[1-9]|1[0-2])$/;

const HINTS: Record<AtsTextIssueKind, string> = {
  empty:
    'Ocúltala en el editor o escríbela: el encabezado queda en el orden fijo del CV y el ATS no encuentra nada debajo.',
  'long-bullet':
    'Pártela en dos viñetas: al pasar a texto plano una viñeta larga se lee como un párrafo y el reclutador la salta.',
  date: 'Usa mes y año en todas las fechas; el ATS calcula tu trayectoria con ellas y no con el texto libre.',
};

function clip(value: string, max = 90): string {
  const clean = value.replace(/\s+/g, ' ').trim();
  return clean.length > max ? `${clean.slice(0, max - 1).trimEnd()}…` : clean;
}

function entryLabel(parts: string[], fallback: string): string {
  const label = parts
    .map((part) => part.trim())
    .filter(Boolean)
    .join(' — ');
  return label || fallback;
}

export function buildAtsTextView(cv: CvData): AtsTextView {
  const text = buildCvText(cv);
  const issues: AtsTextIssue[] = [];
  const lang = cv.language;

  // ---------- Secciones visibles sin contenido ----------
  const blocks = buildCvBlocks(cv);
  for (const key of cv.sectionOrder) {
    if (cv.hiddenSections.includes(key)) continue;
    const hasContent = blocks.some((block) => block.section === key && block.t !== 'heading');
    if (hasContent) continue;
    issues.push({
      kind: 'empty',
      section: key,
      detail: `«${SECTION_LABELS[lang][key]}» está visible pero sin contenido.`,
      hint: HINTS.empty,
    });
  }

  // ---------- Viñetas que no caben en dos líneas ----------
  const bulletGroups: { section: SectionKey; label: string; bullets: string[] }[] = [
    ...cv.experience.map((job) => ({
      section: 'experience' as SectionKey,
      label: entryLabel([job.company, job.role], 'Experiencia sin título'),
      bullets: job.bullets,
    })),
    ...cv.volunteering.map((entry) => ({
      section: 'volunteering' as SectionKey,
      label: entryLabel([entry.organization, entry.role], 'Voluntariado sin título'),
      bullets: entry.bullets,
    })),
  ];
  for (const group of bulletGroups) {
    for (const bullet of group.bullets) {
      const clean = bullet.trim();
      if (clean.length <= BULLET_CHARS_LIMIT) continue;
      issues.push({
        kind: 'long-bullet',
        section: group.section,
        detail: `${group.label}: «${clip(clean)}» · ${clean.length} caracteres.`,
        hint: HINTS['long-bullet'],
      });
    }
  }

  // ---------- Fechas incompletas ----------
  const dateIssue = (section: SectionKey, label: string, what: string) =>
    issues.push({
      kind: 'date',
      section,
      detail: `${label}: falta ${what}.`,
      hint: HINTS.date,
    });

  for (const job of cv.experience) {
    if (!job.role.trim() && !job.company.trim()) continue;
    const label = entryLabel([job.company, job.role], 'Experiencia sin título');
    if (!MONTH_RE.test(job.startDate.trim())) {
      dateIssue('experience', label, 'el mes y año de inicio');
    } else if (!job.current && !MONTH_RE.test(job.endDate.trim())) {
      dateIssue('experience', label, 'el mes y año de término (o marca “Trabajo actual”)');
    }
  }
  for (const entry of cv.education) {
    if (!entry.degree.trim() && !entry.institution.trim()) continue;
    if (MONTH_RE.test(entry.startDate.trim())) continue;
    const label = entryLabel([entry.degree, entry.institution], 'Estudio sin título');
    dateIssue('education', label, 'el mes y año de inicio');
  }
  for (const entry of cv.volunteering) {
    if (!entry.organization.trim() && !entry.role.trim()) continue;
    if (MONTH_RE.test(entry.startDate.trim())) continue;
    const label = entryLabel([entry.organization, entry.role], 'Voluntariado sin título');
    dateIssue('volunteering', label, 'el mes y año de inicio');
  }

  return {
    text,
    chars: text.length,
    lines: text ? text.split('\n').length : 0,
    issues,
  };
}
