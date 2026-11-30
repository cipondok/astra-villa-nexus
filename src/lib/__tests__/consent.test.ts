import { beforeEach, describe, expect, it, vi } from 'vitest';
import { canTrack, needsAnswer, readChoice, saveChoices } from '../consent';

describe('per-purpose tracking permissions', () => {
  beforeEach(() => {
    localStorage.clear();
    (window as unknown as { consentAskEverywhere: boolean }).consentAskEverywhere = true;
    Object.defineProperty(navigator, 'globalPrivacyControl', { configurable: true, value: false });
    window.gtag = vi.fn();
  });
  it('blocks tracking before an answer where consent is required', async () => {
    expect(await canTrack('analytics')).toBe(false);
    expect(await needsAnswer(['analytics'])).toBe(true);
  });
  it('keeps advertising permission independent of analytics', async () => {
    saveChoices({ analytics: 'granted', advertising: 'denied' });
    expect(await canTrack('analytics')).toBe(true);
    expect(await canTrack('advertising')).toBe(false);
  });
  it('communicates rejection to Consent Mode', () => {
    saveChoices({ analytics: 'denied' });
    expect(window.gtag).toHaveBeenCalledWith('consent', 'update', { analytics_storage: 'denied' });
  });
  it('reasks after 183 days without lifting an old refusal', async () => {
    localStorage.setItem('cookie_consent_analytics', JSON.stringify({ choice: 'denied', at: Date.now() - 183 * 86400000 }));
    expect(await needsAnswer(['analytics'])).toBe(true);
    expect(await canTrack('analytics')).toBe(false);
  });
  it('expires acceptance after 365 days', async () => {
    localStorage.setItem('cookie_consent_analytics', JSON.stringify({ choice: 'granted', at: Date.now() - 365 * 86400000 }));
    expect(readChoice('analytics')).toBeNull();
    expect(await canTrack('analytics')).toBe(false);
  });
  it('never tracks with Global Privacy Control, even after acceptance', async () => {
    Object.defineProperty(navigator, 'globalPrivacyControl', { configurable: true, value: true });
    saveChoices({ analytics: 'granted' });
    expect(await canTrack('analytics')).toBe(false);
    expect(await needsAnswer(['analytics'])).toBe(false);
  });
});
