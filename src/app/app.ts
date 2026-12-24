import { Component, inject } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { AnalyticsService } from './core/analytics.service';
import { ConsentBannerComponent } from './core/consent-banner.component';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, ConsentBannerComponent],
  templateUrl: './app.html',
  styleUrl: './app.css',
})
export class App {
  readonly analytics = inject(AnalyticsService);
}
