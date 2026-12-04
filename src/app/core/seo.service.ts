import { DOCUMENT } from '@angular/common';
import { Injectable, inject } from '@angular/core';
import { Meta, Title } from '@angular/platform-browser';

export const SITE_ORIGIN = 'https://mihojadevidahoy.web.app';
export const SITE_NAME = 'Hoja de Vida ATS';

export interface SeoPage {
  /** Título de la pestaña y del resultado en Google (máx. ~60 caracteres visibles). */
  title: string;
  /** Descripción del resultado en Google (máx. ~155 caracteres). */
  description: string;
  /** Ruta absoluta de la página, sin dominio. */
  path: string;
  /** Datos estructurados schema.org que se inyectan como JSON-LD. */
  jsonLd?: Record<string, unknown> | null;
}

/**
 * Escribe el título, la descripción, el canonical y el JSON-LD de cada ruta.
 * Como la app se prerenderiza, todo esto termina dentro del HTML que lee Google.
 */
@Injectable({ providedIn: 'root' })
export class SeoService {
  private readonly title = inject(Title);
  private readonly meta = inject(Meta);
  private readonly doc = inject(DOCUMENT);

  set(page: SeoPage): void {
    this.title.setTitle(page.title);
    this.meta.updateTag({ name: 'description', content: page.description });
    this.meta.updateTag({ property: 'og:title', content: page.title });
    this.meta.updateTag({ property: 'og:description', content: page.description });
    this.meta.updateTag({ property: 'og:url', content: SITE_ORIGIN + page.path });
    this.meta.updateTag({ name: 'twitter:title', content: page.title });
    this.meta.updateTag({ name: 'twitter:description', content: page.description });
    this.setCanonical(page.path);
    this.setJsonLd(page.jsonLd ?? null);
  }

  private setCanonical(path: string): void {
    let link = this.doc.head.querySelector<HTMLLinkElement>('link[rel="canonical"]');
    if (!link) {
      link = this.doc.createElement('link');
      link.setAttribute('rel', 'canonical');
      this.doc.head.appendChild(link);
    }
    link.setAttribute('href', SITE_ORIGIN + path);
  }

  private setJsonLd(jsonLd: Record<string, unknown> | null): void {
    const existing = this.doc.head.querySelector('script[data-seo="jsonld"]');
    if (existing) existing.remove();
    if (!jsonLd) return;
    const script = this.doc.createElement('script');
    script.setAttribute('type', 'application/ld+json');
    script.setAttribute('data-seo', 'jsonld');
    script.textContent = JSON.stringify(jsonLd);
    this.doc.head.appendChild(script);
  }
}
