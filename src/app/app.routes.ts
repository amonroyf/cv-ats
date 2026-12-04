import { Routes } from '@angular/router';
import { LandingComponent } from './landing/landing.component';
import { EditorComponent } from './editor/editor.component';
import { GuideComponent } from './guides/guide.component';
import { GUIDES } from './guides/guide-content';

export const routes: Routes = [
  {
    path: '',
    component: LandingComponent,
    title: 'Hoja de vida para ATS: crea tu CV y revisa el puntaje',
  },
  { path: 'editor', component: EditorComponent, title: 'Editor — Hoja de Vida ATS' },
  {
    path: 'guia/hoja-de-vida-ats',
    component: GuideComponent,
    data: { slug: GUIDES['hoja-de-vida-ats'].slug },
  },
  {
    path: 'guia/palabras-clave-ats',
    component: GuideComponent,
    data: { slug: GUIDES['palabras-clave-ats'].slug },
  },
  { path: '**', redirectTo: '' },
];
