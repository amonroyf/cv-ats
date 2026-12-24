import {
  Injectable,
  InjectionToken,
  computed,
  inject,
  isDevMode,
  signal,
} from '@angular/core';
import { NavigationEnd, Router } from '@angular/router';
import { filter } from 'rxjs';
import { GA4_MEASUREMENT_ID } from './analytics.config';

export type AnalyticsConsent = 'granted' | 'denied';

const CONSENT_KEY = 'cv-ats:v1:analytics-consent';
const LOCAL_HOSTS = new Set(['localhost', '127.0.0.1', '::1', '[::1]']);

type Gtag = (...args: unknown[]) => void;

declare global {
  interface Window {
    dataLayer?: unknown[];
    gtag?: Gtag;
  }
}

/**
 * Eventos permitidos. El tipado restringe los parámetros a categorías y rangos:
 * nunca se envía texto del CV, nombres, correos, nombres de archivo ni ofertas.
 */
export type AnalyticsEvent =
  | { name: 'cv_created'; params: { sample: boolean } }
  | { name: 'ats_viewed'; params: { range: 'low' | 'mid' | 'good' } }
  | { name: 'ats_text_viewed' }
  | { name: 'job_compared'; params: { coverage_range: '0-25' | '26-50' | '51-75' | '76-100' } }
  | { name: 'cv_downloaded'; params: { format: 'pdf' | 'docx' | 'txt' | 'html' | 'json' } }
  | { name: 'analytics_consent'; params: { granted: boolean } };

export function isLocalHost(): boolean {
  if (typeof window === 'undefined') return true;
  const host = window.location.hostname.toLowerCase();
  return LOCAL_HOSTS.has(host) || host.endsWith('.local');
}

export const GA4_ID = new InjectionToken<string>('GA4_ID', {
  providedIn: 'root',
  factory: () => GA4_MEASUREMENT_ID,
});

/** Solo producción, fuera de localhost y con Measurement ID configurado. */
export const ANALYTICS_ENABLED = new InjectionToken<boolean>('ANALYTICS_ENABLED', {
  providedIn: 'root',
  factory: () => !isDevMode() && !isLocalHost() && !!GA4_MEASUREMENT_ID,
});

function readConsent(): AnalyticsConsent | null {
  try {
    const value = localStorage.getItem(CONSENT_KEY);
    return value === 'granted' || value === 'denied' ? value : null;
  } catch {
    return null;
  }
}

@Injectable({ providedIn: 'root' })
export class AnalyticsService {
  private readonly router = inject(Router);
  private readonly ga4Id = inject(GA4_ID);
  private readonly enabled = inject(ANALYTICS_ENABLED);
  private readonly consent = signal<AnalyticsConsent | null>(readConsent());
  private loaded = false;

  readonly canRun = computed(() => this.enabled && !!this.ga4Id);
  readonly consentRequired = computed(() => this.canRun() && this.consent() === null);

  constructor() {
    if (this.consent() === 'granted') this.load();
    this.router.events
      .pipe(filter((event) => event instanceof NavigationEnd))
      .subscribe((event) => this.pageView((event as NavigationEnd).urlAfterRedirects));
  }

  setConsent(value: AnalyticsConsent): void {
    this.consent.set(value);
    try {
      localStorage.setItem(CONSENT_KEY, value);
    } catch {
      // Almacenamiento bloqueado: el consentimiento sigue vigente en la sesión.
    }
    if (value === 'granted') this.load();
    this.track({ name: 'analytics_consent', params: { granted: value === 'granted' } });
  }

  track(event: AnalyticsEvent): void {
    if (!this.ready()) return;
    window.gtag?.('event', event.name, 'params' in event ? event.params : {});
  }

  private ready(): boolean {
    return (
      this.canRun() &&
      this.consent() === 'granted' &&
      typeof window !== 'undefined' &&
      !!window.gtag
    );
  }

  private pageView(path: string): void {
    if (!this.ready()) return;
    window.gtag?.('config', this.ga4Id, { page_path: path });
  }

  private load(): void {
    if (this.loaded || !this.canRun() || typeof window === 'undefined') return;
    this.loaded = true;

    window.dataLayer = window.dataLayer || [];
    const gtag: Gtag = (...args: unknown[]) => {
      window.dataLayer!.push(args);
    };
    window.gtag = gtag;
    gtag('js', new Date());
    gtag('consent', 'default', {
      analytics_storage: 'granted',
      ad_storage: 'denied',
      ad_user_data: 'denied',
      ad_personalization: 'denied',
    });

    const script = document.createElement('script');
    script.async = true;
    script.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(this.ga4Id)}`;
    document.head.appendChild(script);
    this.pageView(this.router.url);
  }
}
