/** Private/workflow pages are never search results, even when they mount SEOHead. */
const PRIVATE_PREFIXES = ['/admin', '/agent-dashboard', '/user-dashboard', '/developer-dashboard', '/investor-dashboard', '/portfolio-dashboard', '/company-dashboard', '/agent-registration', '/vendor-registration', '/edit-property', '/dashboard', '/auth', '/login', '/register', '/reset-password', '/profile', '/settings', '/notifications', '/messages', '/documents', '/favorites', '/my-properties', '/post-property', '/onboarding', '/wallet', '/agent-crm', '/vendor/kyc', '/cookie-preferences', '/security-activity'];
export function isPrivatePage(path: string): boolean {
  if (path === '/vendor' || path === '/vendor/register' || path === '/agent' || path === '/listings' || path === '/agent-listings') return true;
  return PRIVATE_PREFIXES.some(prefix => path === prefix || path.startsWith(`${prefix}/`) || (prefix === '/admin' && path.startsWith('/admin-')));
}
export function pageCanonical(path: string, search: string, base = 'https://astravilla.com'): string {
  const lang = new URLSearchParams(search).get('lang');
  const suffix = lang && ['en', 'id', 'zh', 'ja', 'ko', 'ru'].includes(lang) ? `?lang=${lang}` : '';
  return `${base}${path === '/' ? '/' : path.replace(/\/+$/, '')}${suffix}`;
}
