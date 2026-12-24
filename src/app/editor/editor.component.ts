import {
  ChangeDetectionStrategy,
  Component,
  DOCUMENT,
  HostListener,
  computed,
  inject,
  signal,
} from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { AnalyticsService } from '../core/analytics.service';
import { AtsService } from '../core/ats.service';
import { CvStoreService } from '../core/cv-store.service';
import { ExportService } from '../core/export.service';
import { SECTION_LABELS } from '../core/cv-labels';
import { createEmptyCv, uid } from '../core/cv-factory';
import { unsupportedPdfChars } from '../core/pdf';
import { moveItem } from '../core/list-utils';
import {
  Achievement,
  Certification,
  CvData,
  CvHeader,
  CvLanguage,
  Education,
  Experience,
  LanguageItem,
  Project,
  Reference,
  SECTION_KEYS,
  SectionKey,
  SkillGroup,
  Volunteer,
} from '../models/cv.model';
import { AtsPanelComponent } from '../ats/ats-panel.component';
import { AtsTextComponent } from '../ats/ats-text.component';
import { CvPreviewComponent } from '../preview/cv-preview.component';

type Tab = 'preview' | 'ats' | 'text';

@Component({
  selector: 'app-editor',
  imports: [FormsModule, RouterLink, CvPreviewComponent, AtsPanelComponent, AtsTextComponent],
  templateUrl: './editor.component.html',
  styleUrl: './editor.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class EditorComponent {
  readonly store = inject(CvStoreService);
  private readonly document = inject(DOCUMENT);
  private readonly ats = inject(AtsService);
  private readonly exporter = inject(ExportService);
  private readonly analytics = inject(AnalyticsService);

  readonly tab = signal<Tab>('preview');
  readonly zoom = signal(0.85);
  readonly draftsOpen = signal(false);
  readonly drafts = this.store.drafts;
  readonly jobDescription = signal('');
  readonly dragSource = signal<{
    kind: 'card' | 'bullet';
    list: string;
    index: number;
    bulletIndex?: number;
  } | null>(null);
  readonly dragOver = signal<string | null>(null);

  readonly cv = computed<CvData>(() => this.store.cv() ?? createEmptyCv());
  readonly report = computed(() => this.ats.analyze(this.cv()));
  readonly summaryLength = computed(() => this.cv().summary.trim().length);
  readonly saveLabel = computed(() => {
    switch (this.store.saveState()) {
      case 'saving':
        return 'Guardando…';
      case 'error':
        return 'Error al guardar';
      default:
        return 'Guardado en este navegador';
    }
  });

  constructor() {
    this.store.ensureDraft();
  }

  // ---------- Documento ----------
  renameDocument(value: string): void {
    this.store.renameDraft(value);
  }

  setLanguage(language: CvLanguage): void {
    this.store.update((draft) => {
      draft.language = language;
    });
  }

  setFontSize(size: number): void {
    this.store.update((draft) => {
      draft.fontSize = size;
    });
  }

  updateHeader(field: keyof CvHeader, value: string): void {
    this.store.update((draft) => {
      draft.header[field] = value;
    });
  }

  setSummary(value: string): void {
    this.store.update((draft) => {
      draft.summary = value;
    });
  }

  // ---------- Secciones ----------
  sectionLabel(key: SectionKey): string {
    return SECTION_LABELS.es[key];
  }

  isHidden(key: SectionKey): boolean {
    return this.cv().hiddenSections.includes(key);
  }

  toggleSection(key: SectionKey): void {
    this.store.update((draft) => {
      draft.hiddenSections = draft.hiddenSections.includes(key)
        ? draft.hiddenSections.filter((item) => item !== key)
        : [...draft.hiddenSections, key];
    });
  }

  moveSection(key: SectionKey, delta: number): void {
    this.store.update((draft) => {
      const index = draft.sectionOrder.indexOf(key);
      const target = index + delta;
      if (index < 0 || target < 0 || target >= draft.sectionOrder.length) return;
      [draft.sectionOrder[index], draft.sectionOrder[target]] = [
        draft.sectionOrder[target],
        draft.sectionOrder[index],
      ];
    });
  }

  sectionCount(key: SectionKey): number {
    const cv = this.cv();
    switch (key) {
      case 'summary':
        return cv.summary.trim() ? 1 : 0;
      case 'experience':
        return cv.experience.length;
      case 'skills':
        return cv.skills.length;
      case 'education':
        return cv.education.length;
      case 'projects':
        return cv.projects.length;
      case 'certifications':
        return cv.certifications.length;
      case 'achievements':
        return cv.achievements.length;
      case 'volunteering':
        return cv.volunteering.length;
      case 'languages':
        return cv.languages.length;
      case 'references':
        return cv.referencesOnRequest ? Math.max(1, cv.references.length) : cv.references.length;
    }
  }

  // ---------- Experiencia ----------
  addExperience(): void {
    this.store.update((draft) => {
      const item: Experience = {
        id: uid(),
        role: '',
        company: '',
        location: '',
        startDate: '',
        endDate: '',
        current: false,
        bullets: [],
      };
      draft.experience.push(item);
    });
  }

  removeExperience(index: number): void {
    this.store.update((draft) => {
      draft.experience.splice(index, 1);
    });
  }

  patchExperience(index: number, patch: Partial<Experience>): void {
    this.store.update((draft) => {
      const item = draft.experience[index];
      if (item) Object.assign(item, patch);
    });
  }


  // ---------- Educación ----------
  addEducation(): void {
    this.store.update((draft) => {
      const item: Education = {
        id: uid(),
        degree: '',
        institution: '',
        location: '',
        startDate: '',
        endDate: '',
        details: '',
      };
      draft.education.push(item);
    });
  }

  removeEducation(index: number): void {
    this.store.update((draft) => {
      draft.education.splice(index, 1);
    });
  }

  patchEducation(index: number, patch: Partial<Education>): void {
    this.store.update((draft) => {
      const item = draft.education[index];
      if (item) Object.assign(item, patch);
    });
  }

  // ---------- Habilidades ----------
  addSkillGroup(): void {
    this.store.update((draft) => {
      const item: SkillGroup = { id: uid(), category: '', items: [] };
      draft.skills.push(item);
    });
  }

  removeSkillGroup(index: number): void {
    this.store.update((draft) => {
      draft.skills.splice(index, 1);
    });
  }

  patchSkillGroup(index: number, patch: Partial<SkillGroup>): void {
    this.store.update((draft) => {
      const item = draft.skills[index];
      if (item) Object.assign(item, patch);
    });
  }

  setSkillItems(index: number, value: string): void {
    this.patchSkillGroup(index, {
      items: value.split(',').map((item) => item.trim()),
    });
  }

  skillItemsText(items: string[]): string {
    return items.join(', ');
  }

  // ---------- Proyectos ----------
  addProject(): void {
    this.store.update((draft) => {
      const item: Project = { id: uid(), name: '', description: '', stack: '', link: '' };
      draft.projects.push(item);
    });
  }

  removeProject(index: number): void {
    this.store.update((draft) => {
      draft.projects.splice(index, 1);
    });
  }

  patchProject(index: number, patch: Partial<Project>): void {
    this.store.update((draft) => {
      const item = draft.projects[index];
      if (item) Object.assign(item, patch);
    });
  }

  // ---------- Certificaciones ----------
  addCertification(): void {
    this.store.update((draft) => {
      const item: Certification = { id: uid(), name: '', issuer: '', year: '', link: '' };
      draft.certifications.push(item);
    });
  }

  removeCertification(index: number): void {
    this.store.update((draft) => {
      draft.certifications.splice(index, 1);
    });
  }

  patchCertification(index: number, patch: Partial<Certification>): void {
    this.store.update((draft) => {
      const item = draft.certifications[index];
      if (item) Object.assign(item, patch);
    });
  }

  // ---------- Logros ----------
  addAchievement(): void {
    this.store.update((draft) => {
      const item: Achievement = { id: uid(), title: '', detail: '', year: '' };
      draft.achievements.push(item);
    });
  }

  removeAchievement(index: number): void {
    this.store.update((draft) => {
      draft.achievements.splice(index, 1);
    });
  }

  patchAchievement(index: number, patch: Partial<Achievement>): void {
    this.store.update((draft) => {
      const item = draft.achievements[index];
      if (item) Object.assign(item, patch);
    });
  }

  // ---------- Voluntariado ----------
  addVolunteer(): void {
    this.store.update((draft) => {
      const item: Volunteer = {
        id: uid(),
        role: '',
        organization: '',
        startDate: '',
        endDate: '',
        bullets: [],
      };
      draft.volunteering.push(item);
    });
  }

  removeVolunteer(index: number): void {
    this.store.update((draft) => {
      draft.volunteering.splice(index, 1);
    });
  }

  patchVolunteer(index: number, patch: Partial<Volunteer>): void {
    this.store.update((draft) => {
      const item = draft.volunteering[index];
      if (item) Object.assign(item, patch);
    });
  }

  // ---------- Idiomas ----------
  addLanguage(): void {
    this.store.update((draft) => {
      const item: LanguageItem = { id: uid(), name: '', level: '' };
      draft.languages.push(item);
    });
  }

  removeLanguage(index: number): void {
    this.store.update((draft) => {
      draft.languages.splice(index, 1);
    });
  }

  patchLanguage(index: number, patch: Partial<LanguageItem>): void {
    this.store.update((draft) => {
      const item = draft.languages[index];
      if (item) Object.assign(item, patch);
    });
  }

  // ---------- Referencias ----------
  addReference(): void {
    this.store.update((draft) => {
      const item: Reference = { id: uid(), name: '', role: '', company: '', contact: '' };
      draft.references.push(item);
    });
  }

  removeReference(index: number): void {
    this.store.update((draft) => {
      draft.references.splice(index, 1);
    });
  }

  patchReference(index: number, patch: Partial<Reference>): void {
    this.store.update((draft) => {
      const item = draft.references[index];
      if (item) Object.assign(item, patch);
    });
  }

  setReferencesOnRequest(value: boolean): void {
    this.store.update((draft) => {
      draft.referencesOnRequest = value;
    });
  }

  isDragging(list: string, index: number, kind: 'card' | 'bullet' = 'card'): boolean {
    const source = this.dragSource();
    return !!source && source.kind === kind && source.list === list && source.index === index;
  }

  isDropTarget(list: string, index: number): boolean {
    return this.dragOver() === `${list}:${index}`;
  }

  // ---------- Arrastrar y soltar (solo dentro de una sección) ----------
  onDragStart(
    event: DragEvent,
    kind: 'card' | 'bullet',
    list: string,
    index: number,
    bulletIndex?: number,
  ): void {
    const source = { kind, list, index, bulletIndex };
    this.dragSource.set(source);
    if (event.dataTransfer) {
      event.dataTransfer.effectAllowed = 'move';
      event.dataTransfer.setData('text/plain', JSON.stringify(source));
    }
  }

  allowDrop(event: DragEvent, key: string): void {
    event.preventDefault();
    this.dragOver.set(key);
  }

  clearDropTarget(): void {
    this.dragOver.set(null);
  }

  onDrop(
    event: DragEvent,
    kind: 'card' | 'bullet',
    list: string,
    index: number,
    bulletIndex?: number,
  ): void {
    event.preventDefault();
    this.dragOver.set(null);

    let source = this.dragSource();
    const raw = event.dataTransfer?.getData('text/plain');
    if (!source && raw) {
      try {
        source = JSON.parse(raw) as typeof source;
      } catch {
        source = null;
      }
    }
    this.dragSource.set(null);
    if (!source || source.kind !== kind || source.list !== list) return;

    if (kind === 'card') {
      this.reorderCards(list, source.index, index);
    } else if (source.bulletIndex !== undefined && bulletIndex !== undefined) {
      this.reorderBullets(list, source.index, source.bulletIndex, bulletIndex);
    }
  }

  private reorderCards(list: string, from: number, to: number): void {
    this.store.update((draft) => {
      const arrays = draft as unknown as Record<string, unknown[]>;
      const target = arrays[list];
      if (target) moveItem(target, from, to);
    });
  }

  private reorderBullets(list: string, card: number, from: number, to: number): void {
    this.store.update((draft) => {
      const arrays = draft as unknown as Record<string, Array<{ bullets: string[] }>>;
      const item = arrays[list]?.[card];
      if (item) moveItem(item.bullets, from, to);
    });
  }

  moveCard(list: string, index: number, delta: number): void {
    this.reorderCards(list, index, index + delta);
  }

  moveBullet(list: string, card: number, index: number, delta: number): void {
    this.reorderBullets(list, card, index, index + delta);
  }

  setBulletAt(list: string, card: number, index: number, value: string): void {
    this.store.update((draft) => {
      const arrays = draft as unknown as Record<string, Array<{ bullets: string[] }>>;
      const item = arrays[list]?.[card];
      if (item) item.bullets[index] = value;
    });
  }

  addBullet(list: string, card: number): void {
    this.store.update((draft) => {
      const arrays = draft as unknown as Record<string, Array<{ bullets: string[] }>>;
      arrays[list]?.[card]?.bullets.push('');
    });
  }

  removeBullet(list: string, card: number, index: number): void {
    this.store.update((draft) => {
      const arrays = draft as unknown as Record<string, Array<{ bullets: string[] }>>;
      arrays[list]?.[card]?.bullets.splice(index, 1);
    });
  }

  bulletKey(card: unknown, index: number): string {
    return `${index}-${(card as { id?: string })?.id ?? index}`;
  }

  // ---------- Deshacer / rehacer ----------
  undo(): void {
    this.store.undo();
  }

  redo(): void {
    this.store.redo();
  }

  @HostListener('document:keydown', ['$event'])
  onKeydown(event: KeyboardEvent): void {
    if (this.draftsOpen()) {
      if (event.key === 'Escape') {
        event.preventDefault();
        this.draftsOpen.set(false);
      } else if (event.key === 'Tab') {
        this.trapFocus(event);
      }
      return;
    }

    const target = event.target as HTMLElement | null;
    const typing =
      !!target &&
      (target.tagName === 'INPUT' ||
        target.tagName === 'TEXTAREA' ||
        target.tagName === 'SELECT' ||
        target.isContentEditable);
    if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'z' && !typing) {
      event.preventDefault();
      if (event.shiftKey) this.store.redo();
      else this.store.undo();
    }
  }

  private trapFocus(event: KeyboardEvent): void {
    const modal = this.document.getElementById('drafts-modal');
    if (!modal) return;
    const focusables = Array.from(
      modal.querySelectorAll<HTMLElement>('button, input, [href], [tabindex]:not([tabindex="-1"])'),
    ).filter((element) => element.offsetParent !== null);
    if (!focusables.length) return;

    const first = focusables[0];
    const last = focusables[focusables.length - 1];
    if (event.shiftKey && this.document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && this.document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  }

  openDrafts(): void {
    this.draftsOpen.set(true);
    setTimeout(() => this.document.getElementById('drafts-modal')?.focus(), 0);
  }

  jumpTo(target: 'form' | 'preview'): void {
    const id = target === 'form' ? 'form-pane' : 'preview-pane';
    this.document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  // ---------- Pestañas ----------
  selectTab(tab: Tab): void {
    this.tab.set(tab);
    if (tab === 'ats') {
      this.analytics.track({ name: 'ats_viewed', params: { range: this.report().level } });
    } else if (tab === 'text') {
      this.analytics.track({ name: 'ats_text_viewed' });
    }
  }

  onJobCompared(coverage: '0-25' | '26-50' | '51-75' | '76-100'): void {
    this.analytics.track({ name: 'job_compared', params: { coverage_range: coverage } });
  }

  // ---------- Exportación ----------
  downloadPdf(): void {
    const cv = this.cv();
    const unsupported = unsupportedPdfChars(cv);
    if (unsupported.length) {
      const preview = unsupported.slice(0, 8).join(' ');
      const more = unsupported.length > 8 ? '…' : '';
      const proceed = confirm(
        `El PDF usa codificación WinAnsi y no puede representar estos caracteres: ${preview}${more}. ` +
          'Se descargarán como "?". ¿Deseas continuar?',
      );
      if (!proceed) return;
    }
    this.exporter.downloadPdf(cv);
    this.analytics.track({ name: 'cv_downloaded', params: { format: 'pdf' } });
  }

  downloadHtml(): void {
    this.exporter.downloadHtml(this.cv());
    this.analytics.track({ name: 'cv_downloaded', params: { format: 'html' } });
  }

  downloadDocx(): void {
    this.exporter.downloadDocx(this.cv());
    this.analytics.track({ name: 'cv_downloaded', params: { format: 'docx' } });
  }

  downloadTxt(): void {
    this.exporter.downloadTxt(this.cv());
    this.analytics.track({ name: 'cv_downloaded', params: { format: 'txt' } });
  }

  downloadJson(): void {
    this.exporter.downloadJson(this.cv());
    this.analytics.track({ name: 'cv_downloaded', params: { format: 'json' } });
  }

  // ---------- Borradores ----------
  openDraft(id: string): void {
    this.store.loadDraft(id);
    this.draftsOpen.set(false);
  }

  renameDraftPrompt(id: string): void {
    if (this.cv().id !== id) this.store.loadDraft(id);
    const draft = this.store.drafts().find((item) => item.id === id);
    const name = prompt('Nuevo nombre para este CV:', draft?.docName ?? '');
    if (name !== null) this.store.renameDraft(name);
  }

  newDraft(sample = false): void {
    this.store.newDraft(sample);
    this.draftsOpen.set(false);
    this.analytics.track({ name: 'cv_created', params: { sample } });
  }

  duplicateDraft(id: string): void {
    if (this.cv().id !== id) this.store.loadDraft(id);
    this.store.duplicateDraft();
    this.draftsOpen.set(false);
  }

  deleteDraft(id: string): void {
    const draft = this.store.drafts().find((item) => item.id === id);
    const name = draft?.docName ?? 'este CV';
    if (!confirm(`¿Eliminar "${name}"? Esta acción no se puede deshacer.`)) return;
    this.store.deleteDraft(id);
  }

  async importFile(event: Event): Promise<void> {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    if (!file) return;
    try {
      const text = await this.exporter.readJsonFile(file);
      const imported = this.store.importCv(text);
      if (!imported) {
        alert('El archivo no es un JSON de CV válido para esta aplicación.');
      } else {
        this.draftsOpen.set(false);
      }
    } catch {
      alert('No se pudo leer el archivo. Intenta de nuevo.');
    } finally {
      input.value = '';
    }
  }

  formatDraftDate(iso: string): string {
    const date = new Date(iso);
    if (Number.isNaN(date.getTime())) return '';
    return date.toLocaleString('es-CO', { dateStyle: 'medium', timeStyle: 'short' });
  }
}
