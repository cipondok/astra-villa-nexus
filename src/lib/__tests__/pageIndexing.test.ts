import { describe, expect, it } from 'vitest';
import { isPrivatePage, pageCanonical } from '../pageIndexing';
import { PUBLIC_ROUTES, buildSitemapIndex, buildLanguageSitemap } from '../sitemapGenerator';

describe('public indexing boundaries', () => {
  it.each(['/agent-dashboard', '/user-dashboard', '/developer-dashboard', '/investor-dashboard', '/vendor', '/auth', '/admin-dashboard', '/admin/support-dashboard', '/my-properties', '/profile', '/wallet', '/onboarding/listing'])('excludes %s from indexing', path => {
    expect(isPrivatePage(path)).toBe(true);
    expect(PUBLIC_ROUTES.some(route => route.path === path)).toBe(false);
  });
  it('keeps listing canonical URLs readable and removes tracking parameters', () => {
    expect(pageCanonical('/properties/villa-ubud', '?utm_source=share&lead=private')).toBe('https://astravilla.com/properties/villa-ubud');
  });
  it('preserves a requested language in its canonical', () => {
    expect(pageCanonical('/about', '?lang=id&utm_source=share')).toBe('https://astravilla.com/about?lang=id');
  });
  it('excludes empty inventory and filter pages from the static sitemap', () => {
    for (const path of ['/properties', '/new-projects', '/projects', '/dijual', '/disewa', '/search']) {
      expect(PUBLIC_ROUTES.some(route => route.path === path)).toBe(false);
    }
  });
  it('does not invent sitemap content modification dates', () => {
    expect(buildSitemapIndex()).not.toContain('<lastmod>');
    expect(buildLanguageSitemap('id')).not.toContain('<lastmod>');
  });
});
