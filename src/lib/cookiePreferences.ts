// Compatibility adapter: all tracking permission lives in the shared consent module.
import { onConsentChange, readChoice, saveChoices } from './consent';
export type CookiePrefs = { necessary: true; analytics: boolean; marketing: boolean };
export const defaultCookiePrefs: CookiePrefs = { necessary: true, analytics: false, marketing: false };
export const allAcceptedPrefs: CookiePrefs = { necessary: true, analytics: true, marketing: false };
export function loadCookiePrefs(): CookiePrefs {
  return { necessary: true, analytics: readChoice('analytics') === 'granted', marketing: false };
}
export function saveCookiePrefs(prefs: CookiePrefs) {
  saveChoices({ analytics: prefs.analytics ? 'granted' : 'denied' });
}
export function subscribeCookiePrefs(cb: (prefs: CookiePrefs) => void): () => void {
  return onConsentChange(() => cb(loadCookiePrefs()));
}
