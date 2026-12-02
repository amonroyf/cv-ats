import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { CvStoreService } from '../core/cv-store.service';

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

  start(): void {
    this.store.ensureDraft();
    void this.router.navigate(['/editor']);
  }

  openSample(): void {
    const existing = this.store.drafts().find((draft) => draft.docName === 'CV de ejemplo');
    if (existing) {
      this.store.loadDraft(existing.id);
    } else {
      this.store.newDraft(true);
    }
    void this.router.navigate(['/editor']);
  }
}
