import { provideZonelessChangeDetection } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import {
  ANALYTICS_ENABLED,
  AnalyticsService,
  GA4_ID,
} from './analytics.service';

describe('AnalyticsService', () => {
  const CONSENT_KEY = 'cv-ats:v1:analytics-consent';

  function setup(enabled: boolean, id = 'G-TEST123'): AnalyticsService {
    TestBed.configureTestingModule({
      providers: [
        provideZonelessChangeDetection(),
        provideRouter([]),
        { provide: ANALYTICS_ENABLED, useValue: enabled },
        { provide: GA4_ID, useValue: id },
      ],
    });
    return TestBed.inject(AnalyticsService);
  }

  afterEach(() => {
    localStorage.removeItem(CONSENT_KEY);
    delete window.gtag;
    delete window.dataLayer;
    document.querySelectorAll('script[src*="googletagmanager.com"]').forEach((el) => el.remove());
  });

  it('stays inert when analytics is disabled', () => {
    const analytics = setup(false);
    expect(analytics.canRun()).toBeFalse();
    expect(analytics.consentRequired()).toBeFalse();
    analytics.setConsent('granted');
    analytics.track({ name: 'cv_downloaded', params: { format: 'pdf' } });
    expect(window.gtag).toBeUndefined();
    expect(document.querySelector('script[src*="googletagmanager.com"]')).toBeNull();
  });

  it('requires explicit consent before loading GA4', () => {
    const analytics = setup(true);
    expect(analytics.consentRequired()).toBeTrue();
    analytics.track({ name: 'cv_created', params: { sample: false } });
    expect(window.gtag).toBeUndefined();

    analytics.setConsent('denied');
    expect(analytics.consentRequired()).toBeFalse();
    expect(window.gtag).toBeUndefined();
    expect(document.querySelector('script[src*="googletagmanager.com"]')).toBeNull();
  });

  it('loads GA4 and sends only typed aggregate events after consent', () => {
    localStorage.setItem(CONSENT_KEY, 'granted');
    const analytics = setup(true);
    const layer = window.dataLayer!;

    expect(analytics.consentRequired()).toBeFalse();
    expect(layer.some((entry) => Array.isArray(entry) && entry[0] === 'js')).toBeTrue();
    expect(
      layer.some(
        (entry) => Array.isArray(entry) && entry[0] === 'consent' && entry[2]?.ad_storage === 'denied',
      ),
    ).toBeTrue();
    expect(document.querySelector('script[src*="googletagmanager.com/gtag/js?id=G-TEST123"]'))
      .not.toBeNull();

    analytics.track({ name: 'cv_downloaded', params: { format: 'pdf' } });
    expect(layer.some((entry) => Array.isArray(entry) && entry[0] === 'event' && entry[1] === 'cv_downloaded' && entry[2]?.format === 'pdf'))
      .toBeTrue();
  });
});
