import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { GUIDE_SLUGS, GUIDES, Guide } from './guide-content';
import { SITE_NAME, SITE_ORIGIN, SeoService } from '../core/seo.service';

@Component({
  selector: 'app-guide',
  imports: [RouterLink],
  templateUrl: './guide.component.html',
  styleUrl: './guide.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class GuideComponent {
  private readonly route = inject(ActivatedRoute);
  private readonly seo = inject(SeoService);

  readonly guide: Guide | undefined = GUIDES[this.route.snapshot.data['slug'] as string];
  readonly others = GUIDE_SLUGS.filter((slug) => slug !== this.guide?.slug).map(
    (slug) => GUIDES[slug],
  );

  constructor() {
    const guide = this.guide;
    if (!guide) return;
    this.seo.set({
      title: guide.seoTitle,
      description: guide.description,
      path: `/guia/${guide.slug}`,
      jsonLd: {
        '@context': 'https://schema.org',
        '@type': 'Article',
        headline: guide.title,
        description: guide.description,
        inLanguage: 'es-CL',
        mainEntityOfPage: `${SITE_ORIGIN}/guia/${guide.slug}`,
        author: { '@type': 'Organization', name: SITE_NAME },
        publisher: { '@type': 'Organization', name: SITE_NAME },
      },
    });
  }
}
