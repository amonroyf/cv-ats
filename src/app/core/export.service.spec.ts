import { createEmptyCv } from './cv-factory';
import { ExportService } from './export.service';

describe('ExportService.fileName', () => {
  const exporter = new ExportService();

  it('uses the draft name when it has been customized', () => {
    const cv = createEmptyCv('Postulación Acme');
    cv.header.fullName = 'Ana Pérez';

    expect(exporter.fileName(cv)).toBe('cv-postulacion-acme');
  });

  it('falls back to the full name while the draft keeps the default name', () => {
    const cv = createEmptyCv();
    cv.header.fullName = 'Ana Pérez';

    expect(exporter.fileName(cv)).toBe('cv-ana-perez');
  });

  it('falls back to "cv" when neither name is set', () => {
    expect(exporter.fileName(createEmptyCv(''))).toBe('cv-cv');
  });
});
