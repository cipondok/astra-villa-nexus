import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { SEOHead } from '@/components/SEOHead';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import { useTranslation } from '@/i18n/useTranslation';
import { allAcceptedPrefs, defaultCookiePrefs, loadCookiePrefs, saveCookiePrefs, subscribeCookiePrefs, type CookiePrefs } from '@/lib/cookiePreferences';

export default function CookiePreferences() {
  const { t } = useTranslation();
  const [prefs, setPrefs] = useState<CookiePrefs>(loadCookiePrefs);
  const [saved, setSaved] = useState(false);
  const gpc = (navigator as Navigator & { globalPrivacyControl?: boolean }).globalPrivacyControl === true;
  useEffect(() => subscribeCookiePrefs(setPrefs), []);
  const persist = (next: CookiePrefs) => { saveCookiePrefs(next); setSaved(true); };
  return <div className="reos min-h-dvh">
    <SEOHead title={t('cookieConsent.title')} description={t('cookieConsent.body')} noIndex />
    <section className="border-b border-border"><div className="max-w-3xl mx-auto px-4 py-12">
      <h1 className="text-3xl font-semibold">{t('cookieConsent.title')}</h1>
      <p className="mt-4 text-sm text-muted-foreground">{t('cookieConsent.body')} <Link to="/privacy" className="underline">{t('cookieConsent.privacy')}</Link></p>
    </div></section>
    <section className="max-w-3xl mx-auto px-4 py-8 space-y-4">
      <p className="text-sm font-medium">{t('cookieConsent.necessary')}</p>
      {gpc && <p role="status" className="text-sm text-muted-foreground">{t('cookieConsent.gpc')}</p>}
      <label className="flex min-h-11 items-center justify-between gap-4 text-sm">{t('cookieConsent.analytics')}<Switch disabled={gpc} aria-label={t('cookieConsent.analytics')} checked={!gpc && prefs.analytics} onCheckedChange={analytics => setPrefs({ ...prefs, analytics })} /></label>
      <div className="flex flex-wrap gap-2">
        <Button className="min-h-11" onClick={() => persist(prefs)}>{t('cookieConsent.save')}</Button>
        <Button variant="outline" disabled={gpc} className="min-h-11" onClick={() => persist(allAcceptedPrefs)}>{t('cookieConsent.accept')}</Button>
        <Button variant="outline" className="min-h-11" onClick={() => persist(defaultCookiePrefs)}>{t('cookieConsent.reject')}</Button>
      </div>
      <p role="status" aria-live="polite" className="text-sm text-muted-foreground">{saved ? t('cookieConsent.saved') : ''}</p>
    </section>
  </div>;
}
