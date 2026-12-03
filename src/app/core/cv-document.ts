import { CvData, CvLanguage, SectionKey } from '../models/cv.model';
import { SECTION_LABELS, UI_TEXT, formatRange } from './cv-labels';

export function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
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

interface RenderOptions {
  placeholders?: boolean;
}

function renderHeader(cv: CvData, options: RenderOptions): string {
  const lang = cv.language;
  const placeholder = (value: string, fallback: string) =>
    value.trim() || (options.placeholders ? fallback : '');

  const fullName = placeholder(cv.header.fullName, lang === 'es' ? 'Tu Nombre' : 'Your Name');
  const role = placeholder(
    cv.header.role,
    lang === 'es' ? 'Tu título profesional' : 'Your professional title',
  );

  interface Contact {
    label: string;
    value: string;
    href: string;
  }
  const contacts: Contact[] = [];
  const add = (label: string, value: string, kind: 'email' | 'phone' | 'url') => {
    if (!value.trim()) return;
    contacts.push({ label, value: value.trim(), href: contactHref(kind, value) });
  };
  add(UI_TEXT.location[lang], cv.header.location, 'url');
  add(UI_TEXT.phone[lang], cv.header.phone, 'phone');
  add(UI_TEXT.email[lang], cv.header.email, 'email');
  add(UI_TEXT.linkedin[lang], cv.header.linkedin, 'url');
  add(UI_TEXT.github[lang], cv.header.github, 'url');
  add(UI_TEXT.website[lang], cv.header.website, 'url');

  const contactItems = contacts
    .map((contact) =>
      contact.href
        ? `<li><strong>${escapeHtml(contact.label)}:</strong> <a href="${escapeHtml(
            contact.href,
          )}" target="_blank" rel="noopener">${escapeHtml(contact.value)}</a></li>`
        : `<li><strong>${escapeHtml(contact.label)}:</strong> ${escapeHtml(contact.value)}</li>`,
    )
    .join('');

  if (!fullName && !role && !contactItems) return '';

  return `<header class="cv-header">
<h1>${escapeHtml(fullName)}</h1>
${role ? `<p class="cv-role">${escapeHtml(role)}</p>` : ''}
${contactItems ? `<ul class="cv-contact" aria-label="${lang === 'es' ? 'Datos de contacto' : 'Contact details'}">${contactItems}</ul>` : ''}
</header>`;
}

function jobMeta(parts: string[]): string {
  const text = parts.filter((part) => part.trim()).join(' · ');
  return text ? `<p class="job-meta">${escapeHtml(text)}</p>` : '';
}

function bullets(items: string[]): string {
  const clean = items.map((item) => item.trim()).filter(Boolean);
  if (!clean.length) return '';
  return `<ul>${clean.map((item) => `<li>${escapeHtml(item)}</li>`).join('')}</ul>`;
}

function renderSummary(cv: CvData): string {
  return cv.summary.trim() ? `<p>${escapeHtml(cv.summary.trim())}</p>` : '';
}

function renderExperience(cv: CvData): string {
  const jobs = cv.experience.filter(
    (job) => job.role.trim() || job.company.trim() || job.bullets.some((b) => b.trim()),
  );
  return jobs
    .map((job) => {
      const title = [job.company.trim(), job.role.trim()].filter(Boolean).join(' — ');
      const meta = jobMeta([
        formatRange(job.startDate, job.endDate, job.current, cv.language),
        job.location.trim(),
      ]);
      return `<article class="job">
<h3>${escapeHtml(title)}</h3>
${meta}
${bullets(job.bullets)}
</article>`;
    })
    .join('');
}

function renderSkills(cv: CvData): string {
  const groups = cv.skills.filter(
    (group) => group.category.trim() && group.items.some((item) => item.trim()),
  );
  return groups
    .map((group) => {
      const items = group.items
        .map((item) => item.trim())
        .filter(Boolean)
        .join(', ');
      return `<p><strong>${escapeHtml(group.category.trim())}:</strong> ${escapeHtml(items)}</p>`;
    })
    .join('');
}

function renderEducation(cv: CvData): string {
  const lang = cv.language;
  const entries = cv.education.filter(
    (entry) => entry.degree.trim() || entry.institution.trim(),
  );
  return entries
    .map((entry) => {
      const dates = formatRange(entry.startDate, entry.endDate, false, lang);
      const line2 = [entry.institution.trim(), dates, entry.location.trim()]
        .filter(Boolean)
        .join(' | ');
      return `<article>
${entry.degree.trim() ? `<p><strong>${escapeHtml(UI_TEXT.title[lang])}: ${escapeHtml(entry.degree.trim())}</strong></p>` : ''}
${line2 ? `<p>${escapeHtml(UI_TEXT.institutionDates[lang])}: ${escapeHtml(line2)}</p>` : ''}
${entry.details.trim() ? `<p>${escapeHtml(entry.details.trim())}</p>` : ''}
</article>`;
    })
    .join('');
}

function renderProjects(cv: CvData): string {
  const entries = cv.projects.filter((entry) => entry.name.trim());
  return entries
    .map((entry) => {
      const meta = [entry.stack.trim(), entry.link.trim()].filter(Boolean).join(' · ');
      return `<article class="project">
<h3>${escapeHtml(entry.name.trim())}</h3>
${entry.description.trim() ? `<p>${escapeHtml(entry.description.trim())}</p>` : ''}
${meta ? `<p class="job-meta">${escapeHtml(meta)}</p>` : ''}
</article>`;
    })
    .join('');
}

function renderCertifications(cv: CvData): string {
  const entries = cv.certifications.filter((entry) => entry.name.trim());
  return entries
    .map((entry) => {
      const meta = [entry.issuer.trim(), entry.year.trim(), entry.link.trim()]
        .filter(Boolean)
        .join(' · ');
      return `<article class="certification">
<h3>${escapeHtml(entry.name.trim())}</h3>
${meta ? `<p class="job-meta">${escapeHtml(meta)}</p>` : ''}
</article>`;
    })
    .join('');
}

function renderAchievements(cv: CvData): string {
  const entries = cv.achievements.filter((entry) => entry.title.trim());
  return entries
    .map((entry) => {
      return `<article class="achievement">
<h3>${escapeHtml(entry.title.trim())}</h3>
${entry.year.trim() ? `<p class="job-meta">${escapeHtml(entry.year.trim())}</p>` : ''}
${entry.detail.trim() ? `<p>${escapeHtml(entry.detail.trim())}</p>` : ''}
</article>`;
    })
    .join('');
}

function renderVolunteering(cv: CvData): string {
  const entries = cv.volunteering.filter(
    (entry) =>
      entry.role.trim() || entry.organization.trim() || entry.bullets.some((b) => b.trim()),
  );
  return entries
    .map((entry) => {
      const title = [entry.organization.trim(), entry.role.trim()].filter(Boolean).join(' — ');
      const meta = jobMeta([formatRange(entry.startDate, entry.endDate, false, cv.language)]);
      return `<article class="job">
<h3>${escapeHtml(title)}</h3>
${meta}
${bullets(entry.bullets)}
</article>`;
    })
    .join('');
}

function renderLanguages(cv: CvData): string {
  const entries = cv.languages.filter((entry) => entry.name.trim());
  return entries
    .map((entry) => {
      return `<p><strong>${escapeHtml(entry.name.trim())}:</strong> ${escapeHtml(
        entry.level.trim(),
      )}</p>`;
    })
    .join('');
}

function renderReferences(cv: CvData): string {
  const entries = cv.references.filter((entry) => entry.name.trim());
  if (!entries.length) {
    return cv.referencesOnRequest
      ? `<p>${escapeHtml(UI_TEXT.referencesOnRequest[cv.language])}</p>`
      : '';
  }
  return entries
    .map((entry) => {
      const meta = [entry.role.trim(), entry.company.trim(), entry.contact.trim()]
        .filter(Boolean)
        .join(' · ');
      return `<article class="reference">
<p><strong>${escapeHtml(entry.name.trim())}</strong></p>
${meta ? `<p>${escapeHtml(meta)}</p>` : ''}
</article>`;
    })
    .join('');
}

const RENDERERS: Record<SectionKey, (cv: CvData) => string> = {
  summary: renderSummary,
  experience: renderExperience,
  skills: renderSkills,
  education: renderEducation,
  projects: renderProjects,
  certifications: renderCertifications,
  achievements: renderAchievements,
  volunteering: renderVolunteering,
  languages: renderLanguages,
  references: renderReferences,
};

export function hasSectionContent(cv: CvData, key: SectionKey): boolean {
  return RENDERERS[key](cv).trim().length > 0;
}

export function renderCvBody(cv: CvData, options: RenderOptions = {}): string {
  const header = renderHeader(cv, options);
  const sections = cv.sectionOrder
    .filter((key) => !cv.hiddenSections.includes(key))
    .map((key) => {
      const content = RENDERERS[key](cv);
      if (!content.trim()) return '';
      const label = SECTION_LABELS[cv.language][key];
      const id = `cv-section-${key}`;
      return `<section class="cv-section" aria-labelledby="${id}">
<h2 id="${id}">${escapeHtml(label)}</h2>
${content}
</section>`;
    })
    .join('\n');

  return `${header}
<main>
${sections}
</main>`;
}

function documentCss(scope: string, preview: boolean): string {
  const p = (selector: string) => (preview ? `${scope} ${selector}` : selector);
  const self = scope;

  const sheetRules = preview
    ? `${scope}{width:794px;max-width:100%;min-height:1123px;margin:0 auto;padding:68px 60px;background:#fff;box-shadow:0 1px 2px rgba(17,17,17,.08),0 12px 32px rgba(17,17,17,.08);}`
    : '';

  const common = `
${self}{
  font-family: Arial, Helvetica, "Segoe UI", sans-serif;
  font-size: var(--cv-font-size, 11pt);
  line-height: 1.45;
  color: #111;
  background: #fff;
}
${p('.cv-header')}{border-bottom:2px solid #111;padding-bottom:10px;margin-bottom:18px;}
${p('.cv-header h1')}{font-size:2em;margin:0 0 4px 0;letter-spacing:.3px;line-height:1.15;}
${p('.cv-header .cv-role')}{font-size:1.18em;font-weight:bold;margin:0 0 8px 0;}
${p('.cv-header .cv-contact')}{font-size:.9em;margin:0;list-style:none;padding:0;display:flex;flex-wrap:wrap;gap:4px 14px;}
${p('.cv-header .cv-contact li')}{white-space:normal;overflow-wrap:anywhere;}
${p('.cv-header .cv-contact a')}{color:#111;text-decoration:none;}
${p('.cv-section')}{margin-bottom:18px;}
${p('.cv-section > h2')}{font-size:1.09em;text-transform:uppercase;letter-spacing:.6px;border-bottom:1px solid #111;padding-bottom:3px;margin:0 0 10px 0;}
${p('article.job')}{margin-bottom:14px;break-inside:avoid;}
${p('article.job > h3')}{font-size:1.045em;margin:0 0 2px 0;}
${p('.job-meta')}{font-size:.95em;font-style:italic;margin:0 0 6px 0;}
${p('article.job ul')}{margin:4px 0 0 18px;padding:0;}
${p('article.job li')}{margin-bottom:4px;}
${p('article.project, article.certification, article.achievement, article.reference')}{margin-bottom:12px;break-inside:avoid;}
${p('article.project > h3, article.certification > h3, article.achievement > h3')}{font-size:1.045em;margin:0 0 2px 0;}
${p('article.project p, article.certification p, article.achievement p, article.reference p')}{margin:2px 0;}
${p('.skills p, .languages p')}{margin:4px 0;}
${p('.skills strong')}{display:inline-block;min-width:190px;}
${p('.education article')}{margin-bottom:8px;}
${p('.education article p')}{margin:2px 0;}
${p('.languages p')}{margin:4px 0;}
${p('a')}{color:#111;text-decoration:none;overflow-wrap:anywhere;}
${p('strong')}{font-weight:bold;}
${p('ul')}{padding-left:20px;}
`;

  if (preview) {
    return `${sheetRules}\n${common}`;
  }

  const print = `
@page { size: A4; margin: 18mm 16mm; }
@media print {
  ${self}{margin:0;padding:0;max-width:100%;font-size:calc(var(--cv-font-size,11pt) - 0.5pt);line-height:1.3;}
  ${p('.cv-header')}{padding-bottom:8px;margin-bottom:12px;}
  ${p('.cv-header h1')}{font-size:1.9em;margin-bottom:2px;}
  ${p('.cv-header .cv-role')}{font-size:1.1em;margin-bottom:6px;}
  ${p('.cv-header .cv-contact')}{font-size:.9em;}
  ${p('.cv-section')}{margin-bottom:12px;}
  ${p('.cv-section > h2')}{font-size:1.05em;margin-bottom:6px;padding-bottom:2px;}
  ${p('article.job')}{margin-bottom:10px;break-inside:avoid;}
  ${p('article.job ul')}{margin-top:2px;}
  ${p('article.job li')}{margin-bottom:2px;}
  ${p('.job-meta')}{margin-bottom:4px;}
  ${p('article.project, article.certification, article.achievement, article.reference')}{margin-bottom:8px;}
  ${p('a')}{color:#111;text-decoration:none;}
}
`;

  return `html,body{margin:0;padding:0;}
${self}{max-width:820px;margin:32px auto;padding:0 24px;}
${common}
${print}`;
}

export function buildCvCss(preview = false): string {
  return documentCss(preview ? '.cv-sheet' : 'body', preview);
}

export function buildCvDocument(cv: CvData): string {
  const lang: CvLanguage = cv.language;
  const name = cv.header.fullName.trim() || cv.docName.trim() || 'CV';
  const title = cv.header.role.trim()
    ? `${name} — ${cv.header.role.trim()}`
    : name;
  return `<!DOCTYPE html>
<html lang="${lang}">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<meta name="author" content="${escapeHtml(name)}">
<meta name="description" content="${escapeHtml(title)}">
<meta name="robots" content="index, follow">
<title>${escapeHtml(title)}</title>
<style>:root{--cv-font-size:${cv.fontSize}pt}</style>
<style>${buildCvCss(false)}</style>
</head>
<body>
${renderCvBody(cv)}
</body>
</html>`;
}

export function cvPlainText(cv: CvData): string {
  const parts: string[] = [
    cv.header.fullName,
    cv.header.role,
    cv.header.location,
    cv.header.phone,
    cv.header.email,
    cv.header.linkedin,
    cv.header.github,
    cv.summary,
  ];
  for (const job of cv.experience) {
    parts.push(job.role, job.company, job.location, ...job.bullets);
  }
  for (const group of cv.skills) {
    parts.push(group.category, ...group.items);
  }
  for (const item of cv.education) {
    parts.push(item.degree, item.institution, item.details);
  }
  for (const item of cv.projects) {
    parts.push(item.name, item.description, item.stack);
  }
  for (const item of cv.certifications) {
    parts.push(item.name, item.issuer, item.year);
  }
  for (const item of cv.achievements) {
    parts.push(item.title, item.detail);
  }
  for (const item of cv.volunteering) {
    parts.push(item.role, item.organization, ...item.bullets);
  }
  for (const item of cv.languages) {
    parts.push(item.name, item.level);
  }
  for (const item of cv.references) {
    parts.push(item.name, item.role, item.company);
  }
  return parts
    .filter((part) => part && part.trim())
    .join('\n')
    .trim();
}
