import { CvData, SectionKey } from '../models/cv.model';
import { UI_TEXT, formatRange } from './cv-labels';

/**
 * Árbol de bloques del CV: la representación única del contenido.
 *
 * Lo consumen la vista previa (HTML/CSS, `cv-document`), el PDF (`pdf`) y
 * cualquier otra salida que deba coincidir con lo que se ve en pantalla. Antes
 * cada renderizador armaba su propio texto y por eso el PDF se veía distinto.
 */
export interface Run {
  text: string;
  bold?: boolean;
  italic?: boolean;
}

export interface ContactItem {
  label: string;
  value: string;
  href: string;
}

export type ArticleKind =
  | 'job'
  | 'project'
  | 'certification'
  | 'achievement'
  | 'reference'
  | 'education';

interface BlockBase {
  /** Sección a la que pertenece el bloque. */
  section: SectionKey | 'header';
  /** Bloques con el mismo `group` forman una entrada indivisible. */
  group: number;
  /** Tipo de entrada cuando el bloque vive dentro de un `<article>`. */
  article?: ArticleKind;
}

export type CvBlock =
  | { t: 'heading'; section: SectionKey; group: number }
  | (BlockBase & { t: 'title'; runs: Run[] })
  | (BlockBase & { t: 'role'; runs: Run[] })
  | (BlockBase & { t: 'contacts'; items: ContactItem[] })
  | (BlockBase & { t: 'entry'; runs: Run[] })
  | (BlockBase & { t: 'strong'; runs: Run[] })
  | (BlockBase & { t: 'meta'; runs: Run[] })
  | (BlockBase & { t: 'para'; runs: Run[] })
  | (BlockBase & { t: 'skill'; label: string; value: string })
  | (BlockBase & { t: 'bullets'; items: string[] });

export interface BuildOptions {
  placeholders?: boolean;
}

export function normalizeUrl(value: string): string {
  const trimmed = value.trim();
  if (!trimmed) return '';
  if (/^(https?:|mailto:|tel:)/i.test(trimmed)) return trimmed;
  return `https://${trimmed.replace(/^\/+/, '')}`;
}

function contactHref(kind: 'email' | 'phone' | 'url', value: string): string {
  const trimmed = value.trim();
  if (kind === 'email') return `mailto:${trimmed}`;
  if (kind === 'phone') return `tel:${trimmed.replace(/[^\d+]/g, '')}`;
  return normalizeUrl(trimmed);
}

export function buildCvBlocks(cv: CvData, options: BuildOptions = {}): CvBlock[] {
  const lang = cv.language;
  const blocks: CvBlock[] = [];
  let group = 1;
  const nextGroup = (): number => group++;

  const placeholder = (value: string, fallback: string) =>
    value.trim() || (options.placeholders ? fallback : '');

  const fullName = placeholder(cv.header.fullName, lang === 'es' ? 'Tu Nombre' : 'Your Name');
  const role = placeholder(
    cv.header.role,
    lang === 'es' ? 'Tu título profesional' : 'Your professional title',
  );

  const contacts: ContactItem[] = [];
  const addContact = (
    label: string,
    value: string,
    kind?: 'email' | 'phone' | 'url',
  ) => {
    if (!value.trim()) return;
    contacts.push({
      label,
      value: value.trim(),
      href: kind ? contactHref(kind, value) : '',
    });
  };
  // La ubicación es texto, no una URL: evitar `https://Santiago, Chile`.
  addContact(UI_TEXT.location[lang], cv.header.location);
  addContact(UI_TEXT.phone[lang], cv.header.phone, 'phone');
  addContact(UI_TEXT.email[lang], cv.header.email, 'email');
  addContact(UI_TEXT.linkedin[lang], cv.header.linkedin, 'url');
  addContact(UI_TEXT.github[lang], cv.header.github, 'url');
  addContact(UI_TEXT.website[lang], cv.header.website, 'url');

  if (fullName) {
    blocks.push({ t: 'title', section: 'header', group: nextGroup(), runs: [{ text: fullName }] });
  }
  if (role) {
    blocks.push({ t: 'role', section: 'header', group: nextGroup(), runs: [{ text: role }] });
  }
  if (contacts.length) {
    blocks.push({ t: 'contacts', section: 'header', group: nextGroup(), items: contacts });
  }

  for (const key of cv.sectionOrder) {
    if (cv.hiddenSections.includes(key)) continue;
    const content = sectionBlocks(cv, key, nextGroup);
    if (!content.length) continue;
    blocks.push({ t: 'heading', section: key, group: nextGroup() });
    blocks.push(...content);
  }

  return blocks;
}

function sectionBlocks(cv: CvData, section: SectionKey, nextGroup: () => number): CvBlock[] {
  const lang = cv.language;
  const blocks: CvBlock[] = [];
  const push = (block: CvBlock): void => {
    blocks.push(block);
  };

  switch (section) {
    case 'summary': {
      const summary = cv.summary.trim();
      if (summary) push({ t: 'para', section, group: nextGroup(), runs: [{ text: summary }] });
      break;
    }

    case 'experience': {
      for (const job of cv.experience) {
        if (!job.role.trim() && !job.company.trim() && !job.bullets.some((b) => b.trim())) continue;
        const group = nextGroup();
        const title = [job.company.trim(), job.role.trim()].filter(Boolean).join(' — ');
        push({ t: 'entry', section, group, article: 'job', runs: [{ text: title }] });
        const meta = [
          formatRange(job.startDate, job.endDate, job.current, lang),
          job.location.trim(),
        ]
          .filter(Boolean)
          .join(' · ');
        if (meta) push({ t: 'meta', section, group, article: 'job', runs: [{ text: meta }] });
        const items = job.bullets.map((item) => item.trim()).filter(Boolean);
        if (items.length) push({ t: 'bullets', section, group, article: 'job', items });
      }
      break;
    }

    case 'skills': {
      for (const entry of cv.skills) {
        const items = entry.items.map((item) => item.trim()).filter(Boolean);
        if (!entry.category.trim() || !items.length) continue;
        push({
          t: 'skill',
          section,
          group: nextGroup(),
          label: entry.category.trim(),
          value: items.join(', '),
        });
      }
      break;
    }

    case 'education': {
      for (const entry of cv.education) {
        if (!entry.degree.trim() && !entry.institution.trim()) continue;
        const group = nextGroup();
        if (entry.degree.trim()) {
          push({
            t: 'strong',
            section,
            group,
            article: 'education',
            runs: [{ text: `${UI_TEXT.title[lang]}: ${entry.degree.trim()}` }],
          });
        }
        const line2 = [
          entry.institution.trim(),
          formatRange(entry.startDate, entry.endDate, false, lang),
          entry.location.trim(),
        ].filter(Boolean);
        if (line2.length) {
          push({
            t: 'para',
            section,
            group,
            article: 'education',
            runs: [{ text: `${UI_TEXT.institutionDates[lang]}: ${line2.join(' | ')}` }],
          });
        }
        if (entry.details.trim()) {
          push({
            t: 'para',
            section,
            group,
            article: 'education',
            runs: [{ text: entry.details.trim() }],
          });
        }
      }
      break;
    }

    case 'projects': {
      for (const entry of cv.projects) {
        if (!entry.name.trim()) continue;
        const group = nextGroup();
        push({ t: 'entry', section, group, article: 'project', runs: [{ text: entry.name.trim() }] });
        if (entry.description.trim()) {
          push({
            t: 'para',
            section,
            group,
            article: 'project',
            runs: [{ text: entry.description.trim() }],
          });
        }
        const meta = [entry.stack.trim(), entry.link.trim()].filter(Boolean).join(' · ');
        if (meta) push({ t: 'meta', section, group, article: 'project', runs: [{ text: meta }] });
      }
      break;
    }

    case 'certifications': {
      for (const entry of cv.certifications) {
        if (!entry.name.trim()) continue;
        const group = nextGroup();
        push({
          t: 'entry',
          section,
          group,
          article: 'certification',
          runs: [{ text: entry.name.trim() }],
        });
        const meta = [entry.issuer.trim(), entry.year.trim(), entry.link.trim()]
          .filter(Boolean)
          .join(' · ');
        if (meta) {
          push({ t: 'meta', section, group, article: 'certification', runs: [{ text: meta }] });
        }
      }
      break;
    }

    case 'achievements': {
      for (const entry of cv.achievements) {
        if (!entry.title.trim()) continue;
        const group = nextGroup();
        push({
          t: 'entry',
          section,
          group,
          article: 'achievement',
          runs: [{ text: entry.title.trim() }],
        });
        if (entry.year.trim()) {
          push({ t: 'meta', section, group, article: 'achievement', runs: [{ text: entry.year.trim() }] });
        }
        if (entry.detail.trim()) {
          push({
            t: 'para',
            section,
            group,
            article: 'achievement',
            runs: [{ text: entry.detail.trim() }],
          });
        }
      }
      break;
    }

    case 'volunteering': {
      for (const entry of cv.volunteering) {
        if (
          !entry.role.trim() &&
          !entry.organization.trim() &&
          !entry.bullets.some((b) => b.trim())
        )
          continue;
        const group = nextGroup();
        const title = [entry.organization.trim(), entry.role.trim()].filter(Boolean).join(' — ');
        push({ t: 'entry', section, group, article: 'job', runs: [{ text: title }] });
        const meta = formatRange(entry.startDate, entry.endDate, false, lang);
        if (meta) push({ t: 'meta', section, group, article: 'job', runs: [{ text: meta }] });
        const items = entry.bullets.map((item) => item.trim()).filter(Boolean);
        if (items.length) push({ t: 'bullets', section, group, article: 'job', items });
      }
      break;
    }

    case 'languages': {
      for (const entry of cv.languages) {
        if (!entry.name.trim()) continue;
        push({
          t: 'skill',
          section,
          group: nextGroup(),
          label: entry.name.trim(),
          value: entry.level.trim(),
        });
      }
      break;
    }

    case 'references': {
      const entries = cv.references.filter((entry) => entry.name.trim());
      if (!entries.length) {
        if (cv.referencesOnRequest) {
          push({
            t: 'para',
            section,
            group: nextGroup(),
            runs: [{ text: UI_TEXT.referencesOnRequest[lang] }],
          });
        }
        break;
      }
      for (const entry of entries) {
        const group = nextGroup();
        push({
          t: 'strong',
          section,
          group,
          article: 'reference',
          runs: [{ text: entry.name.trim() }],
        });
        const meta = [entry.role.trim(), entry.company.trim(), entry.contact.trim()]
          .filter(Boolean)
          .join(' · ');
        if (meta) {
          push({ t: 'para', section, group, article: 'reference', runs: [{ text: meta }] });
        }
      }
      break;
    }
  }

  return blocks;
}
