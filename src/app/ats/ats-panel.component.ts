import { ChangeDetectionStrategy, Component, computed, inject, input, output } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { AtsCheck, AtsReport, CvData } from '../models/cv.model';
import { AtsService, JobMatch } from '../core/ats.service';

interface CheckGroup {
  key: string;
  label: string;
  score: number;
  earned: number;
  total: number;
  checks: AtsCheck[];
}

const STATUS_LABEL: Record<AtsCheck['status'], string> = {
  pass: 'Cumple',
  warn: 'Mejorable',
  fail: 'Falta',
};

const STATUS_ICON: Record<AtsCheck['status'], string> = {
  pass: '✓',
  warn: '!',
  fail: '×',
};

const LEVEL_TITLE = {
  good: 'Compatible con ATS',
  mid: 'Apto, con ajustes pendientes',
  low: 'Necesita trabajo',
} as const;

@Component({
  selector: 'app-ats-panel',
  imports: [FormsModule],
  template: `
    <div class="ats">
      <div class="ats-hero" [class]="'ats-hero is-' + report().level">
        <div class="gauge" [style.background]="gaugeStyle()">
          <div class="gauge-inner">
            <strong>{{ report().score }}</strong>
            <span>/ 100</span>
          </div>
        </div>
        <div class="ats-hero-copy">
          <h2>{{ levelTitle() }}</h2>
          <p>
            Puntaje calculado en tu navegador. Corrige los puntos marcados para
            acercarte a 100.
          </p>
        </div>
      </div>

      <section class="job-match" aria-labelledby="job-match-title">
        <h2 id="job-match-title">Comparar con una oferta</h2>
        <p class="job-help">
          Pega aquí la descripción del puesto. Detectamos palabras clave que aparecen
          en la convocatoria y faltan en tu CV. Todo se calcula en local.
        </p>
        <textarea
          rows="4"
          aria-label="Descripción de la oferta de trabajo"
          placeholder="Ej. Buscamos desarrollador con experiencia en Java, Spring Boot, Kubernetes y PostgreSQL…"
          [ngModel]="jobText()"
          (ngModelChange)="onJobText($event)"
        ></textarea>

        @if (jobMatch(); as match) {
          <div class="match-summary">
            <strong>{{ match.coverage }}% de coincidencia</strong>
            <span>{{ match.matched.length }} de {{ match.keywords.length }} palabras clave presentes</span>
          </div>
          <h3>Palabras clave presentes</h3>
          <div class="chips">
            @for (word of match.matched; track word) {
              <span class="chip chip-ok">{{ word }}</span>
            } @empty {
              <span class="chip-none">Ninguna detectada todavía.</span>
            }
          </div>
          <h3>Faltan en tu CV</h3>
          <div class="chips">
            @for (word of match.missing; track word) {
              <span class="chip chip-missing">{{ word }}</span>
            } @empty {
              <span class="chip-none">No faltan palabras clave detectadas.</span>
            }
          </div>
          <p class="job-note">
            Sugerencia: usa estas palabras de forma natural en tu perfil, experiencia
            o habilidades solo si realmente las dominas.
          </p>
        } @else {
          <p class="job-empty">El resultado aparecerá cuando pegues el texto de la oferta.</p>
        }
      </section>

      <div class="category-list">
        @for (group of groups(); track group.key) {
          <div class="category">
            <div class="category-head">
              <span>{{ group.label }}</span>
              <span class="category-score">{{ group.score }}%</span>
            </div>
            <div class="bar"><span [style.width.%]="group.score"></span></div>
            <p class="category-meta">{{ group.earned }} / {{ group.total }} puntos</p>
          </div>
        }
      </div>

      <div class="checks">
        @for (group of groups(); track group.key) {
          <section class="check-group">
            <h3>{{ group.label }}</h3>
            <ul>
              @for (check of group.checks; track check.id) {
                <li [class]="'check is-' + check.status">
                  <span class="icon" aria-hidden="true">{{ icon(check) }}</span>
                  <div>
                    <p class="check-label">
                      {{ check.label }}
                      <span class="sr-only">— {{ statusLabel(check) }}</span>
                    </p>
                    <p class="check-hint">{{ check.hint }}</p>
                  </div>
                </li>
              }
            </ul>
          </section>
        }
      </div>
    </div>
  `,
  styleUrl: './ats-panel.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AtsPanelComponent {
  private readonly ats = inject(AtsService);

  readonly report = input.required<AtsReport>();
  readonly cv = input.required<CvData>();
  readonly jobText = input('');
  readonly jobTextChange = output<string>();
  readonly jobCompared = output<'0-25' | '26-50' | '51-75' | '76-100'>();

  private compareTimer?: ReturnType<typeof setTimeout>;

  /** Emite un resumen agregado tras una pausa, sin exponer el texto de la oferta. */
  onJobText(value: string): void {
    this.jobTextChange.emit(value);
    if (this.compareTimer) clearTimeout(this.compareTimer);
    if (value.trim().length < 20) return;
    this.compareTimer = setTimeout(() => {
      const match = this.ats.compareJob(this.cv(), value);
      if (!match?.keywords.length) return;
      const coverage = match.coverage;
      this.jobCompared.emit(
        coverage <= 25 ? '0-25' : coverage <= 50 ? '26-50' : coverage <= 75 ? '51-75' : '76-100',
      );
    }, 800);
  }

  readonly jobMatch = computed<JobMatch | null>(() => {
    const text = this.jobText();
    return text.trim() ? this.ats.compareJob(this.cv(), text) : null;
  });

  readonly groups = computed<CheckGroup[]>(() => {
    const report = this.report();
    return report.categories.map((category) => ({
      key: category.key,
      label: category.label,
      score: category.score,
      earned: category.earned,
      total: category.total,
      checks: report.checks.filter((check) => check.category === category.key),
    }));
  });

  readonly levelTitle = computed(() => LEVEL_TITLE[this.report().level]);

  readonly gaugeStyle = computed(() => {
    const score = this.report().score;
    const color =
      this.report().level === 'good'
        ? '#1f7a3d'
        : this.report().level === 'mid'
          ? '#8a5a00'
          : '#a12a1f';
    return `conic-gradient(${color} ${score * 3.6}deg, #e6e6e2 0deg)`;
  });

  icon(check: AtsCheck): string {
    return STATUS_ICON[check.status];
  }

  statusLabel(check: AtsCheck): string {
    return STATUS_LABEL[check.status];
  }
}
