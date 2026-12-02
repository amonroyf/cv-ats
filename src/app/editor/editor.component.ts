import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { AtsService } from '../core/ats.service';
import { CvStoreService } from '../core/cv-store.service';
import { ExportService } from '../core/export.service';
import { SECTION_LABELS } from '../core/cv-labels';
import { createEmptyCv, uid } from '../core/cv-factory';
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
import { CvPreviewComponent } from '../preview/cv-preview.component';

type Tab = 'preview' | 'ats';

@Component({
  selector: 'app-editor',
  imports: [FormsModule, RouterLink, CvPreviewComponent, AtsPanelComponent],
  templateUrl: './editor.component.html',
  styleUrl: './editor.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class EditorComponent {
  readonly store = inject(CvStoreService);
  private readonly ats = inject(AtsService);
  private readonly exporter = inject(ExportService);

  readonly tab = signal<Tab>('preview');
  readonly zoom = signal(0.85);
  readonly draftsOpen = signal(false);
  readonly drafts = this.store.drafts;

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

  sectionIndex(key: SectionKey): number {
    return this.cv().sectionOrder.indexOf(key);
  }

  isFirst(key: SectionKey): boolean {
    return this.sectionIndex(key) === 0;
  }

  isLast(key: SectionKey): boolean {
    return this.sectionIndex(key) === SECTION_KEYS.length - 1;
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

  bulletsText(bullets: string[]): string {
    return bullets.join('\n');
  }

  setBullets(index: number, value: string): void {
    this.patchExperience(index, { bullets: value.split('\n') });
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

  setVolunteerBullets(index: number, value: string): void {
    this.patchVolunteer(index, { bullets: value.split('\n') });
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

  // ---------- Exportación ----------
  downloadPdf(): void {
    this.exporter.downloadPdf(this.cv());
  }

  downloadHtml(): void {
    this.exporter.downloadHtml(this.cv());
  }

  downloadJson(): void {
    this.exporter.downloadJson(this.cv());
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
