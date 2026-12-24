import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AnalyticsService } from './analytics.service';

@Component({
  selector: 'app-consent-banner',
  imports: [RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="consent" role="dialog" aria-label="Preferencias de analítica">
      <div class="consent-copy">
        <strong>Analítica anónima de uso</strong>
        <p>
          Con tu permiso usamos Google Analytics para contar visitas y acciones del editor
          (por ejemplo, descargas). Nunca enviamos el contenido de tu CV ni datos personales.
          <a routerLink="/" fragment="privacidad">Más información</a>
        </p>
      </div>
      <div class="consent-actions">
        <button type="button" class="btn btn-outline" (click)="analytics.setConsent('denied')">
          Rechazar
        </button>
        <button type="button" class="btn btn-primary" (click)="analytics.setConsent('granted')">
          Aceptar
        </button>
      </div>
    </div>
  `,
  styles: [
    `
      .consent {
        position: fixed;
        left: 16px;
        right: 16px;
        bottom: 16px;
        z-index: 1000;
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        justify-content: space-between;
        gap: 12px 24px;
        max-width: 960px;
        margin: 0 auto;
        padding: 14px 18px;
        background: #fff;
        border: 1px solid #d5d5cf;
        border-radius: 8px;
        box-shadow: 0 8px 28px rgba(0, 0, 0, 0.12);
        font-size: 13px;
      }
      .consent-copy {
        flex: 1 1 420px;
      }
      .consent-copy p {
        margin: 4px 0 0;
        color: #444;
      }
      .consent-copy a {
        text-decoration: underline;
      }
      .consent-actions {
        display: flex;
        gap: 8px;
      }
      .btn {
        padding: 7px 14px;
        border-radius: 6px;
        cursor: pointer;
        font-size: 13px;
        font-weight: bold;
      }
      .btn-outline {
        background: #fff;
        border: 1px solid #111;
        color: #111;
      }
      .btn-primary {
        background: #111;
        border: 1px solid #111;
        color: #fff;
      }
    `,
  ],
})
export class ConsentBannerComponent {
  readonly analytics = inject(AnalyticsService);
}
