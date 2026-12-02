import { Injectable } from '@angular/core';
import { CvData } from '../models/cv.model';
import { buildCvDocument } from './cv-document';
import { slugify } from './cv-labels';

@Injectable({ providedIn: 'root' })
export class ExportService {
  downloadPdf(cv: CvData): void {
    const html = buildCvDocument(cv);
    const iframe = document.createElement('iframe');
    iframe.setAttribute('aria-hidden', 'true');
    iframe.style.position = 'fixed';
    iframe.style.right = '0';
    iframe.style.bottom = '0';
    iframe.style.width = '0';
    iframe.style.height = '0';
    iframe.style.border = '0';
    iframe.srcdoc = html;

    const cleanup = () => {
      window.setTimeout(() => iframe.remove(), 500);
    };

    iframe.onload = () => {
      const target = iframe.contentWindow;
      if (!target) {
        iframe.remove();
        return;
      }
      window.setTimeout(() => {
        target.focus();
        target.print();
        cleanup();
      }, 150);
    };

    document.body.appendChild(iframe);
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

  async readJsonFile(file: File): Promise<string> {
    return file.text();
  }

  fileName(cv: CvData): string {
    const base = cv.header.fullName.trim() || cv.docName || 'cv';
    return `cv-${slugify(base) || 'sin-nombre'}`;
  }

  private download(filename: string, content: string, type: string): void {
    const blob = new Blob([content], { type });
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
