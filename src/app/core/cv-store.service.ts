import { Injectable, signal } from '@angular/core';
import { CvData, DraftMeta, SECTION_KEYS, SectionKey } from '../models/cv.model';
import { createEmptyCv, createSampleCv, uid } from './cv-factory';

const INDEX_KEY = 'cv-ats:v1:drafts';
const ACTIVE_KEY = 'cv-ats:v1:active';
const CV_KEY = (id: string) => `cv-ats:v1:cv:${id}`;

function readJson<T>(key: string): T | null {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : null;
  } catch {
    return null;
  }
}

function writeJson(key: string, value: unknown): boolean {
  try {
    localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}

function asRecord(value: unknown): Record<string, unknown> {
  return value !== null && typeof value === 'object'
    ? (value as Record<string, unknown>)
    : {};
}

function asRecords(value: unknown): Record<string, unknown>[] {
  return Array.isArray(value)
    ? value.filter((item) => item !== null && typeof item === 'object')
    : [];
}

function asText(value: unknown): string {
  return typeof value === 'string' ? value : '';
}

function asStringArray(value: unknown): string[] {
  return Array.isArray(value)
    ? value.filter((item): item is string => typeof item === 'string')
    : [];
}

function asId(value: unknown): string {
  return typeof value === 'string' && value ? value : uid();
}

function sanitizeCv(raw: unknown): CvData | null {
  if (!raw || typeof raw !== 'object') return null;
  const candidate = asRecord(raw);
  if (!candidate['header'] || typeof candidate['header'] !== 'object') return null;

  const base = createEmptyCv(asText(candidate['docName']).trim() || 'Mi CV');
  const hidden = Array.isArray(candidate['hiddenSections'])
    ? candidate['hiddenSections'].filter((key): key is SectionKey =>
        SECTION_KEYS.includes(key as SectionKey),
      )
    : [];
  const header = asRecord(candidate['header']);
  const size = Number(candidate['fontSize']);

  return {
    schemaVersion: 1,
    id: asId(candidate['id']),
    docName: base.docName,
    createdAt: asText(candidate['createdAt']) || base.createdAt,
    updatedAt: new Date().toISOString(),
    language: candidate['language'] === 'en' ? 'en' : 'es',
    // Mínimo 10 pt: por debajo los ATS y los lectores humanos lo penalizan.
    fontSize:
      Number.isFinite(size) && size >= 9.5 && size <= 12
        ? Math.min(12, Math.max(10, size))
        : 11,
    header: {
      fullName: asText(header['fullName']),
      role: asText(header['role']),
      location: asText(header['location']),
      phone: asText(header['phone']),
      email: asText(header['email']),
      linkedin: asText(header['linkedin']),
      github: asText(header['github']),
      website: asText(header['website']),
    },
    summary: asText(candidate['summary']),
    experience: asRecords(candidate['experience']).map((item) => ({
      id: asId(item['id']),
      role: asText(item['role']),
      company: asText(item['company']),
      location: asText(item['location']),
      startDate: asText(item['startDate']),
      endDate: asText(item['endDate']),
      current: item['current'] === true,
      bullets: asStringArray(item['bullets']),
    })),
    skills: asRecords(candidate['skills']).map((item) => ({
      id: asId(item['id']),
      category: asText(item['category']),
      items: asStringArray(item['items']),
    })),
    education: asRecords(candidate['education']).map((item) => ({
      id: asId(item['id']),
      degree: asText(item['degree']),
      institution: asText(item['institution']),
      location: asText(item['location']),
      startDate: asText(item['startDate']),
      endDate: asText(item['endDate']),
      details: asText(item['details']),
    })),
    projects: asRecords(candidate['projects']).map((item) => ({
      id: asId(item['id']),
      name: asText(item['name']),
      description: asText(item['description']),
      stack: asText(item['stack']),
      link: asText(item['link']),
    })),
    certifications: asRecords(candidate['certifications']).map((item) => ({
      id: asId(item['id']),
      name: asText(item['name']),
      issuer: asText(item['issuer']),
      year: asText(item['year']),
      link: asText(item['link']),
    })),
    achievements: asRecords(candidate['achievements']).map((item) => ({
      id: asId(item['id']),
      title: asText(item['title']),
      detail: asText(item['detail']),
      year: asText(item['year']),
    })),
    volunteering: asRecords(candidate['volunteering']).map((item) => ({
      id: asId(item['id']),
      role: asText(item['role']),
      organization: asText(item['organization']),
      startDate: asText(item['startDate']),
      endDate: asText(item['endDate']),
      bullets: asStringArray(item['bullets']),
    })),
    languages: asRecords(candidate['languages']).map((item) => ({
      id: asId(item['id']),
      name: asText(item['name']),
      level: asText(item['level']),
    })),
    references: asRecords(candidate['references']).map((item) => ({
      id: asId(item['id']),
      name: asText(item['name']),
      role: asText(item['role']),
      company: asText(item['company']),
      contact: asText(item['contact']),
    })),
    referencesOnRequest: candidate['referencesOnRequest'] !== false,
    sectionOrder: [...SECTION_KEYS],
    hiddenSections: hidden,
  };
}

@Injectable({ providedIn: 'root' })
export class CvStoreService {
  readonly cv = signal<CvData | null>(null);
  readonly drafts = signal<DraftMeta[]>([]);
  readonly saveState = signal<'saved' | 'saving' | 'error'>('saved');

  private saveTimer: ReturnType<typeof setTimeout> | null = null;
  private undoStack: CvData[] = [];
  private redoStack: CvData[] = [];
  private lastChangeAt = 0;

  readonly canUndo = signal(false);
  readonly canRedo = signal(false);

  constructor() {
    this.drafts.set(this.readIndex());
    const activeId = this.readActiveId();
    const initial =
      (activeId && this.drafts().find((draft) => draft.id === activeId)?.id) ||
      this.drafts()[0]?.id;
    if (initial) this.loadDraft(initial);

    if (typeof window !== 'undefined') {
      window.addEventListener('beforeunload', () => this.persistNow());
    }
  }

  ensureDraft(): CvData {
    const current = this.cv();
    if (current) return current;
    return this.newDraft(false);
  }

  newDraft(sample = false): CvData {
    this.persistNow();
    this.clearHistory();
    const draft = sample ? createSampleCv() : createEmptyCv(this.nextName());
    this.cv.set(draft);
    this.upsertDraftMeta(draft);
    this.setActive(draft.id);
    this.persistNow();
    return draft;
  }

  loadDraft(id: string): CvData | null {
    const stored = readJson<unknown>(CV_KEY(id));
    const cv = sanitizeCv(stored);
    if (!cv) return null;
    this.clearHistory();
    cv.id = id;
    this.cv.set(cv);
    this.setActive(id);
    if (!this.drafts().some((draft) => draft.id === id)) {
      this.upsertDraftMeta(cv);
    }
    this.saveState.set('saved');
    return cv;
  }

  renameDraft(name: string): void {
    if (!this.cv()) return;
    this.update((draft) => {
      draft.docName = name;
    });
  }

  duplicateDraft(): CvData | null {
    const current = this.cv();
    if (!current) return null;
    this.persistNow();
    const copy: CvData = structuredClone(current);
    copy.id = uid();
    copy.docName = `${current.docName} (copia)`;
    copy.createdAt = new Date().toISOString();
    copy.updatedAt = copy.createdAt;
    this.cv.set(copy);
    this.upsertDraftMeta(copy);
    this.setActive(copy.id);
    this.persistNow();
    return copy;
  }

  deleteDraft(id: string): void {
    try {
      localStorage.removeItem(CV_KEY(id));
    } catch {
      // ignore storage errors
    }
    const remaining = this.drafts().filter((draft) => draft.id !== id);
    this.drafts.set(remaining);
    writeJson(INDEX_KEY, remaining);
    if (this.cv()?.id === id) {
      if (remaining.length) {
        this.loadDraft(remaining[0].id);
      } else {
        this.cv.set(null);
        this.newDraft(false);
      }
    }
  }

  importCv(raw: string): CvData | null {
    let parsed: unknown;
    try {
      parsed = JSON.parse(raw);
    } catch {
      return null;
    }
    const payload = parsed as { cv?: unknown };
    const cv = sanitizeCv(payload && typeof payload === 'object' && 'cv' in payload ? payload.cv : parsed);
    if (!cv) return null;
    this.persistNow();
    this.clearHistory();
    cv.id = uid();
    cv.docName = cv.docName || 'CV importado';
    this.cv.set(cv);
    this.upsertDraftMeta(cv);
    this.setActive(cv.id);
    this.persistNow();
    return cv;
  }

  update(mutator: (draft: CvData) => void): void {
    const current = this.cv();
    if (!current) return;

    const now = Date.now();
    if (now - this.lastChangeAt > 500) {
      this.undoStack.push(structuredClone(current));
      if (this.undoStack.length > 20) this.undoStack.shift();
      this.redoStack = [];
      this.lastChangeAt = now;
      this.syncHistory();
    }

    const draft = structuredClone(current);
    mutator(draft);
    draft.updatedAt = new Date().toISOString();
    this.cv.set(draft);
    this.upsertDraftMeta(draft);
    this.saveState.set('saving');
    if (this.saveTimer) clearTimeout(this.saveTimer);
    this.saveTimer = setTimeout(() => this.persistNow(), 250);
  }

  undo(): void {
    const current = this.cv();
    const previous = this.undoStack.pop();
    if (!current || !previous) return;
    this.redoStack.push(structuredClone(current));
    this.lastChangeAt = 0;
    this.cv.set(previous);
    this.upsertDraftMeta(previous);
    this.persistNow();
    this.syncHistory();
  }

  redo(): void {
    const current = this.cv();
    const next = this.redoStack.pop();
    if (!current || !next) return;
    this.undoStack.push(structuredClone(current));
    this.lastChangeAt = 0;
    this.cv.set(next);
    this.upsertDraftMeta(next);
    this.persistNow();
    this.syncHistory();
  }

  persistNow(): void {
    if (this.saveTimer) {
      clearTimeout(this.saveTimer);
      this.saveTimer = null;
    }
    const current = this.cv();
    if (!current) return;
    const ok = writeJson(CV_KEY(current.id), current);
    this.saveState.set(ok ? 'saved' : 'error');
    if (ok) {
      this.upsertDraftMeta(current);
      this.setActive(current.id);
    }
  }

  private clearHistory(): void {
    this.undoStack = [];
    this.redoStack = [];
    this.lastChangeAt = 0;
    this.syncHistory();
  }

  private syncHistory(): void {
    this.canUndo.set(this.undoStack.length > 0);
    this.canRedo.set(this.redoStack.length > 0);
  }

  private nextName(): string {
    const names = new Set(this.drafts().map((draft) => draft.docName));
    if (!names.has('Mi CV')) return 'Mi CV';
    let index = 2;
    while (names.has(`Mi CV ${index}`)) index += 1;
    return `Mi CV ${index}`;
  }

  private upsertDraftMeta(cv: CvData): void {
    const meta: DraftMeta = {
      id: cv.id,
      docName: cv.docName.trim() || 'Sin título',
      updatedAt: cv.updatedAt,
    };
    const others = this.drafts().filter((draft) => draft.id !== cv.id);
    const next = [meta, ...others].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
    this.drafts.set(next);
    writeJson(INDEX_KEY, next);
  }

  private readIndex(): DraftMeta[] {
    const stored = readJson<unknown>(INDEX_KEY);
    if (!Array.isArray(stored)) return [];
    return stored.filter(
      (item): item is DraftMeta =>
        !!item &&
        typeof item === 'object' &&
        typeof (item as DraftMeta).id === 'string' &&
        typeof (item as DraftMeta).docName === 'string',
    );
  }

  private readActiveId(): string | null {
    try {
      return localStorage.getItem(ACTIVE_KEY);
    } catch {
      return null;
    }
  }

  private setActive(id: string): void {
    try {
      localStorage.setItem(ACTIVE_KEY, id);
    } catch {
      // ignore storage errors
    }
  }
}
