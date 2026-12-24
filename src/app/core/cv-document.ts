import { CvData, CvLanguage, SectionKey } from '../models/cv.model';
import { SECTION_LABELS } from './cv-labels';
import { CV_STYLE } from './cv-styles';
import { ArticleKind, CvBlock, buildCvBlocks } from './cv-layout';

export { normalizeUrl } from './cv-layout';

/**
 * Renderizador HTML/CSS de la hoja de vida (vista previa y HTML exportado).
 *
 * El contenido viene de `cv-layout` y las medidas de `cv-styles`: el PDF
 * (`pdf.ts`) usa exactamente los mismos bloques y las mismas medidas, así que
 * la hoja descargada coincide con la que se ve en pantalla.
 */

export function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

interface RenderOptions {
  placeholders?: boolean;
}

const ARTICLE_CLASS: Record<ArticleKind, string> = {
  job: ' class="job"',
  project: ' class="project"',
  certification: ' class="certification"',
  achievement: ' class="achievement"',
  reference: ' class="reference"',
  education: '',
};

function textOf(runs: { text: string }[]): string {
  return runs.map((run) => escapeHtml(run.text)).join('');
}

function blockHtml(block: CvBlock): string {
  switch (block.t) {
    case 'entry':
      return `<h3>${textOf(block.runs)}</h3>`;
    case 'strong':
      return `<p><strong>${textOf(block.runs)}</strong></p>`;
    case 'meta':
      return `<p class="job-meta">${textOf(block.runs)}</p>`;
    case 'para':
      return `<p>${textOf(block.runs)}</p>`;
    case 'skill':
      return `<p><strong>${escapeHtml(block.label)}:</strong> ${escapeHtml(block.value)}</p>`;
    case 'bullets':
      return `<ul>${block.items.map((item) => `<li>${escapeHtml(item)}</li>`).join('')}</ul>`;
    default:
      return '';
  }
}

function articleOf(block: CvBlock): ArticleKind | undefined {
  return 'article' in block ? block.article : undefined;
}

function contentHtml(blocks: CvBlock[]): string {
  const parts: string[] = [];
  let openGroup: number | null = null;

  for (const block of blocks) {
    const article = articleOf(block);
    if (openGroup !== null && (block.group !== openGroup || !article)) {
      parts.push('</article>');
      openGroup = null;
    }
    if (article && openGroup === null) {
      parts.push(`<article${ARTICLE_CLASS[article]}>`);
      openGroup = block.group;
    }
    parts.push(blockHtml(block));
  }
  if (openGroup !== null) parts.push('</article>');
  return parts.join('\n');
}

function renderHeader(blocks: CvBlock[], language: CvLanguage): string {
  const title = blocks.find((block) => block.t === 'title');
  const role = blocks.find((block) => block.t === 'role');
  const contacts = blocks.find((block) => block.t === 'contacts');
  const items = contacts && contacts.t === 'contacts' ? contacts.items : [];

  const contactItems = items
    .map((item) => {
      const value = escapeHtml(item.value);
      const linked = item.href
        ? `<a href="${escapeHtml(item.href)}" target="_blank" rel="noopener">${value}</a>`
        : value;
      return `<li><strong>${escapeHtml(item.label)}:</strong> ${linked}</li>`;
    })
    .join('');

  if (!title && !role && !contactItems) return '';

  const aria = language === 'es' ? 'Datos de contacto' : 'Contact details';
  return `<header class="cv-header">
${title ? `<h1>${textOf(title.runs)}</h1>` : ''}
${role ? `<p class="cv-role">${textOf(role.runs)}</p>` : ''}
${contactItems ? `<ul class="cv-contact" aria-label="${aria}">${contactItems}</ul>` : ''}
</header>`;
}

function renderSections(blocks: CvBlock[], language: CvLanguage): string {
  const out: string[] = [];
  let section: SectionKey | null = null;
  let current: CvBlock[] = [];

  const flush = (): void => {
    if (section && current.length) {
      const id = `cv-section-${section}`;
      out.push(
        `<section class="cv-section" aria-labelledby="${id}">
<h2 id="${id}">${escapeHtml(SECTION_LABELS[language][section])}</h2>
${contentHtml(current)}
</section>`,
      );
    }
    section = null;
    current = [];
  };

  for (const block of blocks) {
    if (block.t === 'heading') {
      flush();
      section = block.section;
      continue;
    }
    if (block.section === 'header') continue;
    if (block.section !== section) {
      flush();
      section = block.section;
    }
    current.push(block);
  }
  flush();
  return out.join('\n');
}

export function renderCvBody(cv: CvData, options: RenderOptions = {}): string {
  const blocks = buildCvBlocks(cv, options);
  const header = renderHeader(
    blocks.filter((block) => block.section === 'header'),
    cv.language,
  );
  const sections = renderSections(blocks, cv.language);
  return `${header}
<main>
${sections}
</main>`;
}

export function hasSectionContent(cv: CvData, key: SectionKey): boolean {
  return buildCvBlocks(cv).some((block) => block.section === key && block.t !== 'heading');
}

function documentCss(scope: string, preview: boolean): string {
  const p = (selector: string) => (preview ? `${scope} ${selector}` : selector);
  const self = scope;
  const s = CV_STYLE;

  const sheetRules = preview
    ? `${scope}{width:${s.sheet.widthPx}px;max-width:100%;min-height:1123px;margin:0 auto;padding:${s.sheet.paddingYPx}px ${s.sheet.paddingXPx}px;background:#fff;box-shadow:0 1px 2px rgba(17,17,17,.08),0 12px 32px rgba(17,17,17,.08);}`
    : '';

  const common = `
${self}{
  font-family: ${s.fontFamily};
  font-size: var(--cv-font-size, 11pt);
  line-height: ${s.lineHeight};
  color: ${s.ink};
  background: #fff;
}
${p('.cv-header')}{border-bottom:${s.header.rulePx}px solid ${s.ink};padding-bottom:${s.header.paddingBottomPx}px;margin-bottom:${s.header.marginBottomPx}px;}
${p('.cv-header h1')}{font-size:${s.header.titleEm}em;margin:0 0 ${s.header.titleAfterPx}px 0;letter-spacing:${s.header.titleSpacingPx}px;line-height:${s.header.titleLineHeight};}
${p('.cv-header .cv-role')}{font-size:${s.header.roleEm}em;font-weight:bold;margin:0 0 ${s.header.roleAfterPx}px 0;}
${p('.cv-header .cv-contact')}{font-size:${s.header.contactEm}em;margin:0;list-style:none;padding:0;display:flex;flex-wrap:wrap;gap:${s.header.contactRowGapPx}px ${s.header.contactGapPx}px;}
${p('.cv-header .cv-contact li')}{white-space:normal;overflow-wrap:anywhere;}
${p('.cv-header .cv-contact a')}{color:${s.ink};text-decoration:none;}
${p('.cv-section')}{margin-bottom:${s.section.marginBottomPx}px;}
${p('.cv-section > h2')}{font-size:${s.section.titleEm}em;text-transform:uppercase;letter-spacing:${s.section.titleSpacingPx}px;border-bottom:${s.section.titleRulePx}px solid ${s.ink};padding-bottom:${s.section.titlePaddingPx}px;margin:0 0 ${s.section.titleMarginBottomPx}px 0;}
${p('article.job')}{margin-bottom:${s.article.jobGapPx}px;break-inside:avoid;}
${p('article.job > h3')}{font-size:${s.article.entryEm}em;margin:0 0 ${s.article.entryAfterPx}px 0;}
${p('.job-meta')}{font-size:${s.article.metaEm}em;font-style:italic;margin:0 0 ${s.article.metaAfterPx}px 0;}
${p('article.job ul')}{margin:${s.list.beforePx}px 0 0 ${s.list.marginPx}px;padding:0;}
${p('article.job ul li')}{list-style:disc outside;}
${p('article.job li')}{margin-bottom:${s.list.itemGapPx}px;}
${p('article.project, article.certification, article.achievement, article.reference')}{margin-bottom:${s.article.cardGapPx}px;break-inside:avoid;}
${p('article.project > h3, article.certification > h3, article.achievement > h3')}{font-size:${s.article.entryEm}em;margin:0 0 ${s.article.entryAfterPx}px 0;}
${p('article.project p, article.certification p, article.achievement p, article.reference p')}{margin:${s.article.bodyBeforePx}px 0;}
${p('a')}{color:${s.ink};text-decoration:none;overflow-wrap:anywhere;}
${p('strong')}{font-weight:bold;}
${p('ul')}{padding-left:20px;}
`;

  if (preview) {
    return `${sheetRules}\n${common}`;
  }

  const print = `
@page { size: A4; margin: 20mm; }
@media print {
  ${self}{margin:0;padding:0;max-width:100%;font-size:calc(var(--cv-font-size,11pt) - 0.5pt);line-height:${s.lineHeight};}
  ${p('.cv-header')}{padding-bottom:${s.header.paddingBottomPx}px;margin-bottom:${s.article.cardGapPx}px;}
  ${p('.cv-header h1')}{font-size:1.9em;margin-bottom:${s.article.bodyBeforePx}px;}
  ${p('.cv-header .cv-role')}{font-size:1.1em;margin-bottom:${s.article.metaAfterPx}px;}
  ${p('.cv-section')}{margin-bottom:${s.article.cardGapPx}px;}
  ${p('.cv-section > h2')}{font-size:${s.article.entryEm + 0.005}em;margin-bottom:${s.article.metaAfterPx}px;padding-bottom:${s.article.bodyBeforePx}px;}
  ${p('article.job')}{margin-bottom:${s.article.bodyBeforePx + 8}px;break-inside:avoid;}
  ${p('article.job ul')}{margin-top:${s.article.bodyBeforePx}px;}
  ${p('article.job li')}{margin-bottom:${s.article.bodyBeforePx}px;}
  ${p('.job-meta')}{margin-bottom:${s.article.bodyBeforePx * 2}px;}
  ${p('article.project, article.certification, article.achievement, article.reference')}{margin-bottom:${s.article.educationGapPx}px;}
  ${p('a')}{color:${s.ink};text-decoration:none;}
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
  const title = cv.header.role.trim() ? `${name} — ${cv.header.role.trim()}` : name;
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
