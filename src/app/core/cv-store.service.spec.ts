import { CvStoreService } from './cv-store.service';
import { createSampleCv } from './cv-factory';
import { SECTION_KEYS } from '../models/cv.model';

describe('CvStoreService', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('creates a draft, persists it and restores it on a new instance', () => {
    const store = new CvStoreService();
    const cv = store.ensureDraft();
    store.update((draft) => {
      draft.header.fullName = 'Ana Torres';
      draft.header.email = 'ana@example.com';
    });
    store.persistNow();

    const reloaded = new CvStoreService();
    const restored = reloaded.cv();
    expect(restored?.id).toBe(cv.id);
    expect(restored?.header.fullName).toBe('Ana Torres');
    expect(restored?.header.email).toBe('ana@example.com');
    expect(reloaded.drafts().length).toBe(1);
  });

  it('keeps an index of drafts and can switch between them', () => {
    const store = new CvStoreService();
    store.ensureDraft();
    store.update((draft) => {
      draft.docName = 'CV Backend';
    });
    store.persistNow();

    const second = store.newDraft(false);
    store.update((draft) => {
      draft.header.fullName = 'Segundo CV';
    });
    store.persistNow();

    expect(store.drafts().length).toBe(2);
    expect(store.cv()?.id).toBe(second.id);

    const first = store.drafts().find((draft) => draft.docName === 'CV Backend');
    expect(first).toBeTruthy();
    store.loadDraft(first!.id);
    expect(store.cv()?.docName).toBe('CV Backend');
  });

  it('duplicates a draft with a new id and name', () => {
    const store = new CvStoreService();
    const original = store.ensureDraft();
    store.update((draft) => {
      draft.header.fullName = 'Original';
    });
    store.persistNow();

    const copy = store.duplicateDraft();
    expect(copy).toBeTruthy();
    expect(copy!.id).not.toBe(original.id);
    expect(copy!.docName).toContain('(copia)');
    expect(store.drafts().length).toBe(2);
  });

  it('deletes a draft and creates a fresh one when none remains', () => {
    const store = new CvStoreService();
    const only = store.ensureDraft();
    store.persistNow();
    store.deleteDraft(only.id);

    expect(store.drafts().length).toBe(1);
    expect(store.cv()?.id).not.toBe(only.id);
  });

  it('imports a valid JSON export and rejects invalid files', () => {
    const store = new CvStoreService();
    store.ensureDraft();
    const sample = createSampleCv('CV importado');

    const imported = store.importCv(
      JSON.stringify({ app: 'cv-ats-studio', version: 1, cv: sample }),
    );
    expect(imported).toBeTruthy();
    expect(store.cv()?.header.fullName).toBe(sample.header.fullName);
    expect(store.drafts().length).toBe(2);

    expect(store.importCv('no es json')).toBeNull();
    expect(store.importCv(JSON.stringify({ hello: 'world' }))).toBeNull();
  });

  it('coerces malformed imported entries instead of crashing', () => {
    const store = new CvStoreService();
    store.ensureDraft();
    const imported = store.importCv(
      JSON.stringify({
        header: { fullName: 42, email: 'ok@example.com' },
        experience: [null, 7, { role: 123, bullets: [null, 'Logro válido', 5] }],
        sectionOrder: ['summary', 'inventada'],
        fontSize: 99,
      }),
    );

    expect(imported).toBeTruthy();
    expect(imported!.header.fullName).toBe('');
    expect(imported!.header.email).toBe('ok@example.com');
    expect(imported!.experience.length).toBe(1);
    expect(imported!.experience[0].role).toBe('');
    expect(imported!.experience[0].bullets).toEqual(['Logro válido']);
    expect(imported!.fontSize).toBe(11);
    expect(imported!.sectionOrder.length).toBe(10);
  });
  it('keeps the ATS section order fixed even when importing another order', () => {
    const store = new CvStoreService();
    store.ensureDraft();
    const cv = createSampleCv();
    cv.sectionOrder = ['references', 'summary'];
    const imported = store.importCv(JSON.stringify({ cv }));

    expect(imported!.sectionOrder).toEqual(SECTION_KEYS);
  });

  it('supports undo and redo within the session', async () => {
    const store = new CvStoreService();
    store.ensureDraft();
    expect(store.canUndo()).toBeFalse();

    store.update((draft) => {
      draft.header.fullName = 'Primero';
    });
    expect(store.canUndo()).toBeTrue();
    // Las ediciones rápidas se agrupan en un solo paso de historial.
    await new Promise((resolve) => setTimeout(resolve, 600));

    store.update((draft) => {
      draft.header.fullName = 'Segundo';
    });
    store.undo();
    expect(store.cv()?.header.fullName).toBe('Primero');
    expect(store.canRedo()).toBeTrue();

    store.redo();
    expect(store.cv()?.header.fullName).toBe('Segundo');
    expect(store.canRedo()).toBeFalse();

    store.newDraft(false);
    expect(store.canUndo()).toBeFalse();
  });

});
