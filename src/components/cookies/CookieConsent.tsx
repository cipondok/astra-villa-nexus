import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Cookie } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import { useTranslation } from '@/i18n/useTranslation';
import { allAcceptedPrefs, defaultCookiePrefs, loadCookiePrefs, saveCookiePrefs, subscribeCookiePrefs, type CookiePrefs } from '@/lib/cookiePreferences';

interface CookieConsentProps { onAccept: () => void; onReject: () => void; show: boolean }
const CookieConsent = ({ show }: CookieConsentProps) => {
  const { t } = useTranslation();
  const [customize, setCustomize] = useState(false);
  const [prefs, setPrefs] = useState<CookiePrefs>(loadCookiePrefs);
  const panel = useRef<HTMLDivElement>(null);
  const gpc = (navigator as Navigator & { globalPrivacyControl?: boolean }).globalPrivacyControl === true;
  useEffect(() => subscribeCookiePrefs(setPrefs), []);
  useEffect(() => { if (show) panel.current?.focus({ preventScroll: true }); }, [show]);
  if (!show || gpc) return null;
  return (
    <div ref={panel} tabIndex={-1} role="region" aria-labelledby="cookie-banner-title"
      className="fixed inset-x-2 bottom-[calc(4rem+env(safe-area-inset-bottom))] md:bottom-4 md:left-auto md:right-4 z-[10000] max-w-lg rounded-lg border border-border bg-background text-foreground p-4 shadow-xl focus-visible:ring-2 focus-visible:ring-ring max-h-[70dvh] overflow-y-auto">
      <h2 id="cookie-banner-title" className="flex items-center gap-2 text-base font-semibold"><Cookie aria-hidden="true" className="size-5" />{t('cookieConsent.title')}</h2>
      <p className="mt-2 text-sm text-muted-foreground">{t('cookieConsent.body')} <Link to="/privacy" className="underline focus-visible:ring-2 focus-visible:ring-ring">{t('cookieConsent.privacy')}</Link></p>
      {customize && <div className="mt-4 space-y-3">
        <p className="text-sm font-medium">{t('cookieConsent.necessary')}</p>
        <label className="flex min-h-11 items-center justify-between gap-4 text-sm">{t('cookieConsent.analytics')}<Switch aria-label={t('cookieConsent.analytics')} checked={prefs.analytics} onCheckedChange={analytics => setPrefs({ ...prefs, analytics })} /></label>
      </div>}
      <div className="mt-4 grid grid-cols-2 gap-2">
        <Button variant="outline" className="min-h-11" onClick={() => saveCookiePrefs(allAcceptedPrefs)}>{t('cookieConsent.accept')}</Button>
        <Button variant="outline" className="min-h-11" onClick={() => saveCookiePrefs(defaultCookiePrefs)}>{t('cookieConsent.reject')}</Button>
        {customize ? <Button className="col-span-2 min-h-11" onClick={() => saveCookiePrefs(prefs)}>{t('cookieConsent.save')}</Button> : <Button variant="ghost" className="col-span-2 min-h-11" onClick={() => setCustomize(true)}>{t('cookieConsent.customize')}</Button>}
      </div>
    </div>
  );
};
export default CookieConsent;
