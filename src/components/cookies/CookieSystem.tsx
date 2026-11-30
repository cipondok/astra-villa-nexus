import { useCookieConsent } from '@/hooks/useCookieConsent';
import CookieConsent from './CookieConsent';
import { useAnalytics } from '@/hooks/useAnalytics';

const CookieSystem = () => {
  useAnalytics();
  const { showBanner, acceptCookies, rejectCookies } = useCookieConsent();

  return (
    <CookieConsent
      show={showBanner}
      onAccept={acceptCookies}
      onReject={rejectCookies}
    />
  );
};

export default CookieSystem;
