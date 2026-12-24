import { Injectable } from '@angular/core';
import { CvData } from '../models/cv.model';
import { buildCvDocument } from './cv-document';
import { buildCvText } from './cv-outline';
import { buildDocxCv } from './docx';
import { buildPdfCv } from './pdf';
import { slugify } from './cv-labels';

@Injectable({ providedIn: 'root' })
export class ExportService {
  /**
   * PDF limpio generado por la app: sin diálogo de impresión, sin encabezado
   * ni pie de página, sin número de página, sin nada añadido por el navegador.
   */
  downloadPdf(cv: CvData): void {
    const pdf = buildPdfCv(cv);
    this.downloadBlob(`${this.fileName(cv)}.pdf`, new Blob([pdf], { type: 'application/pdf' }));
  }

  downloadHtml(cv: CvData): void {
    this.download(`${this.fileName(cv)}.html`, buildCvDocument(cv), 'text/html;charset=utf-8');
  }

  downloadJson(cv: CvData): void {
    const payload = {
      app: 'cv-ats-studio',
      version: 1,
      exportedAt: new Date().toISOString(),
      cv,
    };
    this.download(
      `${this.fileName(cv)}.json`,
      JSON.stringify(payload, null, 2),
      'application/json;charset=utf-8',
    );
  }

  downloadDocx(cv: CvData): void {
    const blob = new Blob([buildDocxCv(cv) as BlobPart], {
      type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    });
    this.downloadBlob(`${this.fileName(cv)}.docx`, blob);
  }

  downloadTxt(cv: CvData): void {
    this.download(
      `${this.fileName(cv)}.txt`,
      buildCvText(cv),
      'text/plain;charset=utf-8',
    );
  }

  async readJsonFile(file: File): Promise<string> {
    return file.text();
  }

  fileName(cv: CvData): string {
    // El nombre del borrador manda; "Mi CV" es el valor por defecto y no cuenta
    // como nombre definido, así que en ese caso se usa el nombre completo del CV.
    const docName = cv.docName.trim();
    const customDocName = docName && docName !== 'Mi CV' ? docName : '';
    const base = customDocName || cv.header.fullName.trim() || 'cv';
    return `cv-${slugify(base) || 'sin-nombre'}`;
  }

  private download(filename: string, content: string, type: string): void {
    this.downloadBlob(filename, new Blob([content], { type }));
  }

  private downloadBlob(filename: string, blob: Blob): void {
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
}
