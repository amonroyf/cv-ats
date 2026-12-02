import {
  AfterViewInit,
  ChangeDetectionStrategy,
  Component,
  DOCUMENT,
  ElementRef,
  OnDestroy,
  ViewChild,
  computed,
  inject,
  input,
  signal,
} from '@angular/core';
import { DomSanitizer, SafeHtml } from '@angular/platform-browser';
import { CvData } from '../models/cv.model';
import { buildCvCss, renderCvBody } from '../core/cv-document';

@Component({
  selector: 'app-cv-preview',
  template: `
    <div class="preview-scroll" #scroll>
      <div
        class="cv-sheet"
        [innerHTML]="safeHtml()"
        [style.--cv-font-size]="cv().fontSize + 'pt'"
        [style.zoom]="effectiveZoom()"
        aria-label="Vista previa de la hoja de vida"
      ></div>
    </div>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CvPreviewComponent implements AfterViewInit, OnDestroy {
  private readonly sanitizer = inject(DomSanitizer);

  @ViewChild('scroll', { static: true })
  private scrollRef?: ElementRef<HTMLElement>;

  readonly cv = input.required<CvData>();
  readonly zoom = input(1);

  private readonly availableWidth = signal(0);
  private observer?: ResizeObserver;

  readonly effectiveZoom = computed(() => {
    const width = this.availableWidth();
    const fit = width > 0 ? (width - 2) / 794 : this.zoom();
    return Math.min(this.zoom(), Math.max(0.35, Number(fit.toFixed(3))));
  });

  constructor() {
    const document = inject(DOCUMENT);
    if (!document.getElementById('cv-preview-styles')) {
      const style = document.createElement('style');
      style.id = 'cv-preview-styles';
      style.textContent = buildCvCss(true);
      document.head.appendChild(style);
    }
  }

  readonly safeHtml = computed<SafeHtml>(() =>
    this.sanitizer.bypassSecurityTrustHtml(renderCvBody(this.cv(), { placeholders: true })),
  );

  ngAfterViewInit(): void {
    const element = this.scrollRef?.nativeElement;
    if (!element || typeof ResizeObserver === 'undefined') return;
    this.availableWidth.set(element.clientWidth);
    this.observer = new ResizeObserver((entries) => {
      const entry = entries[0];
      if (entry) this.availableWidth.set(entry.contentRect.width);
    });
    this.observer.observe(element);
  }

  ngOnDestroy(): void {
    this.observer?.disconnect();
  }
}
