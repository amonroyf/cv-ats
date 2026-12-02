import { Routes } from '@angular/router';
import { LandingComponent } from './landing/landing.component';
import { EditorComponent } from './editor/editor.component';

export const routes: Routes = [
  { path: '', component: LandingComponent, title: 'ATS CV Studio — Hoja de vida compatible con ATS' },
  { path: 'editor', component: EditorComponent, title: 'Editor — ATS CV Studio' },
  { path: '**', redirectTo: '' },
];
