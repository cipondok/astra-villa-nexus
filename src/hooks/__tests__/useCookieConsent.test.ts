import { describe, it, expect, beforeEach, vi } from 'vitest';
import { renderHook, act, waitFor } from '@testing-library/react';
import { useCookieConsent } from '../useCookieConsent';
import { saveChoices, readChoice } from '@/lib/consent';

describe('useCookieConsent', () => {
  beforeEach(() => {
    localStorage.clear();
    (window as unknown as { consentAskEverywhere: boolean }).consentAskEverywhere = true;
    Object.defineProperty(navigator, 'globalPrivacyControl', { configurable: true, value: false });
  });
  it('asks when there is no answer and never auto-accepts', async () => {
    const { result } = renderHook(() => useCookieConsent());
    await waitFor(() => expect(result.current.showBanner).toBe(true));
    expect(readChoice('analytics')).toBeNull();
  });
  it('persists an explicit acceptance', async () => {
    const { result } = renderHook(() => useCookieConsent());
    act(() => result.current.acceptCookies());
    await waitFor(() => expect(result.current.hasConsented).toBe(true));
    expect(readChoice('analytics')).toBe('granted');
    expect(result.current.showBanner).toBe(false);
  });
  it('persists rejection and keeps it when preferences are reopened', async () => {
    saveChoices({ analytics: 'denied' });
    const { result } = renderHook(() => useCookieConsent());
    await waitFor(() => expect(result.current.showBanner).toBe(false));
    act(() => result.current.resetConsent());
    expect(result.current.showBanner).toBe(true);
    expect(readChoice('analytics')).toBe('denied');
  });
  it('Global Privacy Control overrides prior acceptance', async () => {
    saveChoices({ analytics: 'granted' });
    Object.defineProperty(navigator, 'globalPrivacyControl', { configurable: true, value: true });
    const { result } = renderHook(() => useCookieConsent());
    await waitFor(() => expect(result.current.hasConsented).toBe(false));
    expect(result.current.showBanner).toBe(false);
  });
});
