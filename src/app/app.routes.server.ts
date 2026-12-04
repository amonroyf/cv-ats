import { RenderMode, ServerRoute } from '@angular/ssr';
import { GUIDE_SLUGS } from './guides/guide-content';

export const serverRoutes: ServerRoute[] = [
  { path: '', renderMode: RenderMode.Prerender },
  ...GUIDE_SLUGS.map<ServerRoute>((slug) => ({
    path: `guia/${slug}`,
    renderMode: RenderMode.Prerender,
  })),
  { path: '**', renderMode: RenderMode.Client },
];
