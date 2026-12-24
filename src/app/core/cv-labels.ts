import { CvLanguage, SectionKey } from '../models/cv.model';

export const SECTION_LABELS: Record<CvLanguage, Record<SectionKey, string>> = {
  es: {
    summary: 'Perfil Profesional',
    experience: 'Experiencia Laboral',
    skills: 'Habilidades Técnicas',
    education: 'Educación',
    projects: 'Proyectos',
    certifications: 'Certificaciones y Cursos',
    achievements: 'Logros y Publicaciones',
    volunteering: 'Voluntariado',
    languages: 'Idiomas',
    references: 'Referencias',
  },
  en: {
    summary: 'Professional Summary',
    experience: 'Work Experience',
    skills: 'Technical Skills',
    education: 'Education',
    projects: 'Projects',
    certifications: 'Certifications & Courses',
    achievements: 'Achievements & Publications',
    volunteering: 'Volunteering',
    languages: 'Languages',
    references: 'References',
  },
};

export const UI_TEXT = {
  location: { es: 'Ubicación', en: 'Location' },
  phone: { es: 'Teléfono', en: 'Phone' },
  email: { es: 'Email', en: 'Email' },
  linkedin: { es: 'LinkedIn', en: 'LinkedIn' },
  github: { es: 'GitHub', en: 'GitHub' },
  website: { es: 'Portafolio', en: 'Website' },
  present: { es: 'Actualidad', en: 'Present' },
  referencesOnRequest: {
    es: 'Referencias disponibles a solicitud.',
    en: 'References available upon request.',
  },
  // Estructura de Educación en dos líneas (guía de legibilidad ATS).
  title: { es: 'Título', en: 'Title' },
  institutionDates: { es: 'Institución y fechas', en: 'Institution and dates' },
};

export const MONTHS: Record<CvLanguage, string[]> = {
  es: [
    'Enero',
    'Febrero',
    'Marzo',
    'Abril',
    'Mayo',
    'Junio',
    'Julio',
    'Agosto',
    'Septiembre',
    'Octubre',
    'Noviembre',
    'Diciembre',
  ],
  en: [
    'January',
    'February',
    'March',
    'April',
    'May',
    'June',
    'July',
    'August',
    'September',
    'October',
    'November',
    'December',
  ],
};

export const ATS_CATEGORY_LABELS = {
  format: 'Formato',
  content: 'Contenido',
  quality: 'Calidad',
  optimization: 'Optimización',
} as const;

export function formatMonth(value: string, language: CvLanguage): string {
  const match = /^(\d{4})-(\d{2})$/.exec(value.trim());
  if (!match) return '';
  const year = match[1];
  const month = Number(match[2]);
  if (month < 1 || month > 12) return year;
  return `${MONTHS[language][month - 1]} ${year}`;
}

export function formatRange(
  startDate: string,
  endDate: string,
  current: boolean,
  language: CvLanguage,
): string {
  const start = formatMonth(startDate, language);
  const end = current
    ? UI_TEXT.present[language]
    : formatMonth(endDate, language);
  // Guion con espacios: "Enero 2024 - Marzo 2025", formato consistente con la
  // guía y con las recomendaciones de ATS (CareerOneStop, Workday).
  if (start && end) return `${start} - ${end}`;
  return start || end || '';
}

export function slugify(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60);
}
