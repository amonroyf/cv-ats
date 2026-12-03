import {
  ChangeDetectionStrategy,
  Component,
  DOCUMENT,
  computed,
  inject,
  input,
  signal,
} from '@angular/core';
import { CvData } from '../models/cv.model';
import { AtsTextIssueKind, AtsTextView, buildAtsTextView } from '../core/ats-text';

interface IssueGroup {
  kind: AtsTextIssueKind;
  label: string;
  issues: AtsTextView['issues'];
}

const GROUP_LABELS: Record<AtsTextIssueKind, string> = {
  empty: 'Secciones vacías',
  'long-bullet': 'Viñetas demasiado largas',
  date: 'Fechas incompletas',
};

@Component({
  selector: 'app-ats-text',
  template: `
    <div class="ats-text">
      <header class="intro">
        <h2>Texto para ATS</h2>
        <p>
          Así lee un ATS tu hoja de vida cuando adjuntas el PDF: texto plano, en el
          mismo orden de la vista previa. Si algo no aparece aquí, tampoco lo verá el
          filtro de la empresa.
        </p>
      </header>

      <div class="tools">
        <span class="stats">{{ view().lines }} líneas · {{ view().chars }} caracteres</span>
        <button type="button" class="copy" (click)="copy()">
          {{ copied() ? 'Copiado ✓' : 'Copiar texto' }}
        </button>
      </div>

      <pre class="plain" tabindex="0" aria-label="Texto plano de la hoja de vida">{{ view().text }}</pre>

      <section class="issues" aria-labelledby="ats-text-issues">
        <h3 id="ats-text-issues">Revisar antes de descargar</h3>
        @for (group of groups(); track group.kind) {
          <div class="issue-group">
            <p class="issue-group-title">
              {{ group.label }} <span>{{ group.issues.length }}</span>
            </p>
            <ul>
              @for (issue of group.issues; track $index) {
                <li>
                  <p class="issue-detail">{{ issue.detail }}</p>
                  <p class="issue-hint">{{ issue.hint }}</p>
                </li>
              }
            </ul>
          </div>
        } @empty {
          <p class="issue-ok">
            Sin avisos: no hay secciones vacías, viñetas largas ni fechas incompletas.
          </p>
        }
      </section>
    </div>
  `,
  styleUrl: './ats-text.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AtsTextComponent {
  private readonly document = inject(DOCUMENT);
  private timer?: number;

  readonly cv = input.required<CvData>();
  readonly copied = signal(false);

  readonly view = computed<AtsTextView>(() => buildAtsTextView(this.cv()));

  readonly groups = computed<IssueGroup[]>(() =>
    (Object.keys(GROUP_LABELS) as AtsTextIssueKind[])
      .map((kind) => ({
        kind,
        label: GROUP_LABELS[kind],
        issues: this.view().issues.filter((issue) => issue.kind === kind),
      }))
      .filter((group) => group.issues.length > 0),
  );

  async copy(): Promise<void> {
    const text = this.view().text;
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      this.copyWithFallback(text);
    }
    this.copied.set(true);
    if (this.timer) window.clearTimeout(this.timer);
    this.timer = window.setTimeout(() => this.copied.set(false), 2000);
  }

  private copyWithFallback(text: string): void {
    const area = this.document.createElement('textarea');
    area.value = text;
    area.setAttribute('readonly', '');
    area.style.position = 'fixed';
    area.style.top = '-1000px';
    area.style.opacity = '0';
    this.document.body.appendChild(area);
    area.select();
    try {
      this.document.execCommand('copy');
    } finally {
      area.remove();
    }
  }
}
