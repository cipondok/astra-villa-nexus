import { useState, useEffect, useCallback } from 'react';
import { needsAnswer, onConsentChange, readChoice, saveChoices } from '@/lib/consent';

export const useCookieConsent = () => {
  const [hasConsented, setHasConsented] = useState<boolean | null>(() => {
    const answer = readChoice('analytics');
    return answer === null ? null : answer === 'granted';
  });
  const [showBanner, setShowBanner] = useState(false);
  useEffect(() => {
    let active = true;
    const sync = async () => {
      const show = await needsAnswer(['analytics']);
      if (!active) return;
      const answer = readChoice('analytics');
      setHasConsented(answer === null ? null : answer === 'granted');
      setShowBanner(show);
    };
    void sync();
    const off = onConsentChange(() => void sync());
    return () => { active = false; off(); };
  }, []);
  const acceptCookies = useCallback(() => {
    saveChoices({ analytics: 'granted' });
    setHasConsented(readChoice('analytics') === 'granted');
    setShowBanner(false);
  }, []);
  const rejectCookies = useCallback(() => {
    saveChoices({ analytics: 'denied' });
    setHasConsented(false);
    setShowBanner(false);
  }, []);
  // Reopen without deleting a visitor's existing refusal.
  const resetConsent = useCallback(() => setShowBanner(true), []);
  return { hasConsented, showBanner, acceptCookies, rejectCookies, resetConsent };
};
