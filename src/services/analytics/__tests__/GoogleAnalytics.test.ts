import { beforeEach, describe, expect, it, vi } from 'vitest';
const permission = vi.hoisted(() => ({ allowed: false }));
vi.mock('@/lib/consent', () => ({
  canTrack: vi.fn(async () => permission.allowed),
  readChoice: vi.fn(() => permission.allowed ? 'granted' : 'denied'),
  onConsentChange: vi.fn(() => () => {}),
}));
describe('Google Analytics consent enforcement', () => {
  beforeEach(() => {
    permission.allowed = false;
    vi.resetModules();
    window.gtag = vi.fn();
    vi.spyOn(document.head, 'appendChild').mockImplementation(node => node);
  });
  it('does not initialize or send events before permission', async () => {
    const { ga4 } = await import('../GoogleAnalytics');
    expect(await ga4.initialize('G-AUDITTEST')).toBe(false);
    await ga4.trackEvent('test_event');
    expect(window.gtag).not.toHaveBeenCalled();
  });
  it('drops events once permission is revoked', async () => {
    permission.allowed = true;
    const { ga4 } = await import('../GoogleAnalytics');
    await ga4.initialize('G-AUDITTEST');
    vi.mocked(window.gtag).mockClear();
    permission.allowed = false;
    await ga4.trackEvent('test_event');
    expect(window.gtag).not.toHaveBeenCalled();
  });
  it('strips query and fragment values from page views', async () => {
    permission.allowed = true;
    const { ga4 } = await import('../GoogleAnalytics');
    await ga4.initialize('G-AUDITTEST');
    await ga4.trackPageView('/properties?email=private@example.com#token');
    expect(window.gtag).toHaveBeenLastCalledWith('event', 'page_view', expect.objectContaining({ page_path: '/properties', page_location: `${window.location.origin}/properties` }));
  });
  it('does not forward arbitrary account/contact properties or identity', async () => {
    permission.allowed = true;
    const { ga4 } = await import('../GoogleAnalytics');
    await ga4.initialize('G-AUDITTEST');
    await ga4.setUserProperties('fixture-user', { email: 'private@example.com', phone: '123', user_type: 'buyer' });
    expect(window.gtag).toHaveBeenLastCalledWith('set', 'user_properties', { user_type: 'buyer' });
  });
});
