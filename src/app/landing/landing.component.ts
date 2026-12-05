import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { SAMPLE_DOC_NAME } from '../core/cv-factory';
import { CvStoreService } from '../core/cv-store.service';
import { SITE_NAME, SITE_ORIGIN, SeoService } from '../core/seo.service';

@Component({
  selector: 'app-landing',
  imports: [RouterLink],
  templateUrl: './landing.component.html',
  styleUrl: './landing.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class LandingComponent {
  private readonly store = inject(CvStoreService);
  private readonly router = inject(Router);
  private readonly seo = inject(SeoService);

  constructor() {
    this.seo.set({
      title: 'Hoja de vida para ATS: crea tu CV y revisa el puntaje',
      description:
        'Crea una hoja de vida compatible con los filtros ATS: una columna, texto claro, puntaje en vivo y PDF descargable. Gratis, sin registro y sin subir tus datos.',
      path: '/',
      jsonLd: {
        '@context': 'https://schema.org',
        '@type': 'WebApplication',
        name: SITE_NAME,
        url: SITE_ORIGIN + '/',
        applicationCategory: 'BusinessApplication',
        operatingSystem: 'Cualquiera',
        inLanguage: 'es-CL',
        description:
          'Editor de hoja de vida compatible con filtros ATS, con puntaje en vivo y exportación a PDF, HTML y JSON. Funciona sin registro y sin enviar datos a ningún servidor.',
        offers: { '@type': 'Offer', price: '0', priceCurrency: 'CLP' },
        featureList: [
          'Puntaje ATS en vivo',
          'Exportación a PDF con texto seleccionable',
          'Palabras clave faltantes por oferta',
          'Texto en orden de lectura para revisar lo que lee la máquina',
        ],
      },
    });
  }

  start(): void {
    this.store.ensureDraft();
    void this.router.navigate(['/editor']);
  }

  openSample(): void {
    const existing = this.store.drafts().find((draft) => draft.docName === SAMPLE_DOC_NAME);
    if (existing) {
      this.store.loadDraft(existing.id);
    } else {
      this.store.newDraft(true);
    }
    void this.router.navigate(['/editor']);
  }
}
