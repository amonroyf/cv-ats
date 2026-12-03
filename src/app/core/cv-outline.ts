import { CvData, SectionKey } from '../models/cv.model';
import { SECTION_LABELS, UI_TEXT, formatRange } from './cv-labels';

/**
 * Bloques planos del CV (título, encabezados, entradas, viñetas…).
 * Se generan con la misma lógica y filtros que los renderers HTML de
 * cv-document, de modo que el TXT y el DOCX coinciden con la vista previa
 * y el PDF, sin depender del DOM (funciona también en Node).
 */
export type OutlineBlock =
  | {
      kind: 'title' | 'subtitle' | 'contact' | 'heading' | 'entry' | 'meta' | 'paragraph';
      text: string;
    }
  | { kind: 'bullet'; text: string };

function push(list: OutlineBlock[], kind: OutlineBlock['kind'], value: string): void {
  const text = value.trim();
  if (text) list.push({ kind, text } as OutlineBlock);
}

function pushBullets(list: OutlineBlock[], items: string[]): void {
  for (const item of items) push(list, 'bullet', item);
}

function dateRange(
  cv: CvData,
  startDate: string,
  endDate: string,
  current = false,
): string {
  return formatRange(startDate, endDate, current, cv.language);
}

function renderSection(cv: CvData, key: SectionKey, blocks: OutlineBlock[]): void {
  switch (key) {
    case 'summary':
      push(blocks, 'paragraph', cv.summary);
      break;

    case 'experience':
      for (const job of cv.experience) {
        if (!job.role.trim() && !job.company.trim() && !job.bullets.some((b) => b.trim()))
          continue;
        push(
          blocks,
          'entry',
          [job.company.trim(), job.role.trim()].filter(Boolean).join(' — '),
        );
        push(
          blocks,
          'meta',
          [dateRange(cv, job.startDate, job.endDate, job.current), job.location.trim()]
            .filter(Boolean)
            .join(' · '),
        );
        pushBullets(blocks, job.bullets);
      }
      break;

    case 'skills':
      for (const group of cv.skills) {
        const items = group.items.map((item) => item.trim()).filter(Boolean);
        if (!group.category.trim() || !items.length) continue;
        push(blocks, 'paragraph', `${group.category.trim()}: ${items.join(', ')}`);
      }
      break;

    case 'education':
      for (const entry of cv.education) {
        if (!entry.degree.trim() && !entry.institution.trim()) continue;
        // Dos líneas por estudio para facilitar la lectura (ATS + humano).
        if (entry.degree.trim()) {
          push(blocks, 'entry', `${UI_TEXT.title[cv.language]}: ${entry.degree.trim()}`);
        }
        const line2 = [
          entry.institution.trim(),
          dateRange(cv, entry.startDate, entry.endDate),
          entry.location.trim(),
        ].filter(Boolean);
        if (line2.length) {
          push(blocks, 'meta', `${UI_TEXT.institutionDates[cv.language]}: ${line2.join(' | ')}`);
        }
        push(blocks, 'paragraph', entry.details);
      }
      break;

    case 'projects':
      for (const entry of cv.projects) {
        if (!entry.name.trim()) continue;
        push(blocks, 'entry', entry.name);
        push(blocks, 'paragraph', entry.description);
        push(
          blocks,
          'meta',
          [entry.stack.trim(), entry.link.trim()].filter(Boolean).join(' · '),
        );
      }
      break;

    case 'certifications':
      for (const entry of cv.certifications) {
        if (!entry.name.trim()) continue;
        push(blocks, 'entry', entry.name);
        push(
          blocks,
          'meta',
          [entry.issuer.trim(), entry.year.trim(), entry.link.trim()]
            .filter(Boolean)
            .join(' · '),
        );
      }
      break;

    case 'achievements':
      for (const entry of cv.achievements) {
        if (!entry.title.trim()) continue;
        push(blocks, 'entry', entry.title);
        push(blocks, 'meta', entry.year);
        push(blocks, 'paragraph', entry.detail);
      }
      break;

    case 'volunteering':
      for (const entry of cv.volunteering) {
        if (
          !entry.role.trim() &&
          !entry.organization.trim() &&
          !entry.bullets.some((b) => b.trim())
        )
          continue;
        push(
          blocks,
          'entry',
          [entry.organization.trim(), entry.role.trim()].filter(Boolean).join(' — '),
        );
        push(blocks, 'meta', dateRange(cv, entry.startDate, entry.endDate));
        pushBullets(blocks, entry.bullets);
      }
      break;

    case 'languages':
      for (const entry of cv.languages) {
        if (!entry.name.trim()) continue;
        push(blocks, 'paragraph', `${entry.name.trim()}: ${entry.level.trim()}`);
      }
      break;

    case 'references': {
      const entries = cv.references.filter((entry) => entry.name.trim());
      if (!entries.length) {
        if (cv.referencesOnRequest) {
          push(blocks, 'paragraph', UI_TEXT.referencesOnRequest[cv.language]);
        }
        break;
      }
      for (const entry of entries) {
        push(blocks, 'entry', entry.name);
        push(
          blocks,
          'meta',
          [entry.role.trim(), entry.company.trim(), entry.contact.trim()]
            .filter(Boolean)
            .join(' · '),
        );
      }
      break;
    }
  }
}

export function buildCvOutline(cv: CvData): OutlineBlock[] {
  const blocks: OutlineBlock[] = [];
  const lang = cv.language;

  push(blocks, 'title', cv.header.fullName);
  push(blocks, 'subtitle', cv.header.role);

  const contacts: string[] = [];
  const addContact = (label: string, value: string) => {
    if (value.trim()) contacts.push(`${label}: ${value.trim()}`);
  };
  addContact(UI_TEXT.location[lang], cv.header.location);
  addContact(UI_TEXT.phone[lang], cv.header.phone);
  addContact(UI_TEXT.email[lang], cv.header.email);
  addContact(UI_TEXT.linkedin[lang], cv.header.linkedin);
  addContact(UI_TEXT.github[lang], cv.header.github);
  addContact(UI_TEXT.website[lang], cv.header.website);
  if (contacts.length) push(blocks, 'contact', contacts.join(' | '));

  for (const key of cv.sectionOrder) {
    if (cv.hiddenSections.includes(key)) continue;
    const start = blocks.length;
    renderSection(cv, key, blocks);
    if (blocks.length === start) continue; // sección vacía: sin encabezado
    blocks.splice(start, 0, { kind: 'heading', text: SECTION_LABELS[lang][key] });
  }

  return blocks;
}

/** Texto plano para la prueba de "copiar y pegar en un editor de texto". */
export function buildCvText(cv: CvData): string {
  const lines: string[] = [];
  let last: OutlineBlock['kind'] | null = null;

  for (const block of buildCvOutline(cv)) {
    const needsGap =
      lines.length > 0 &&
      last !== null &&
      (block.kind === 'heading' || (block.kind === 'entry' && last !== 'heading'));
    if (needsGap) lines.push('');
    lines.push(block.kind === 'bullet' ? `- ${block.text}` : block.text);
    last = block.kind;
  }

  return `${lines.join('\n').replace(/\n{3,}/g, '\n\n').trim()}\n`;
}
