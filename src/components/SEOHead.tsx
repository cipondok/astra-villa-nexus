import { Helmet } from 'react-helmet-async';
import { isPrivatePage, pageCanonical } from '@/lib/pageIndexing';
import { useLocation } from 'react-router-dom';
import {
  SITE_NAME as DEFAULT_SITE_NAME,
  SITE_URL as DEFAULT_SITE_URL,
  DEFAULT_DESCRIPTION,
  HOME_FULL_TITLE,
  OG_TITLE,
  OG_DESCRIPTION,
} from '@/lib/seoDefaults';
import { useTranslation } from '@/i18n/useTranslation';

/**
 * Route → seo.<key> mapping used to auto-localize page titles/descriptions.
 * Only routes that have a corresponding entry in the `seo` translation namespace
 * are listed here; other routes fall back to the props passed by the caller.
 */
function resolveLocalizedSeoKey(pathname: string): string | null {
  const p = pathname.replace(/\/+$/, '') || '/';
  if (p === '/' || p === '/luxe') return 'home';
  // Single-listing and location-detail pages pass their own unique title/description.
  if (p === '/properties') return 'properties';
  if (p === '/dijual' || p === '/buy') return 'dijual';
  if (p === '/disewa' || p === '/rent' || p === '/sewa') return 'disewa';
  if (p === '/search') return 'search';
  if (p.startsWith('/about')) return 'about';
  if (p.startsWith('/contact')) return 'contact';
  if (p.startsWith('/help')) return 'help';
  if (p.startsWith('/auth') || p === '/login' || p === '/register') return 'auth';
  if (p.startsWith('/investment')) return 'investment';
  if (p.startsWith('/community')) return 'community';
  if (p.startsWith('/agents') || p.startsWith('/agent-directory')) return 'agentDirectory';
  if (p === '/location' || p === '/locations' || p === '/location-map') return 'locationMap';
  return null;
}

const LOCALE_TO_OG: Record<string, string> = {
  en: 'en_US', id: 'id_ID', zh: 'zh_CN', ja: 'ja_JP', ko: 'ko_KR', ru: 'ru_RU',
};

interface SEOHeadProps {
  title?: string;
  /** Skip the " | ASTRA Villa Property" suffix and use the exact string */
  fullTitle?: string;
  description?: string;
  keywords?: string;
  ogTitle?: string;
  ogDescription?: string;
  ogImage?: string;
  ogType?: 'website' | 'article' | 'product';
  canonical?: string;
  noIndex?: boolean;
  jsonLd?: object | object[];
}

const SITE_NAME = DEFAULT_SITE_NAME;
const DEFAULT_OG_IMAGE = `${DEFAULT_SITE_URL}/icon-512.png`;
const SITE_URL = DEFAULT_SITE_URL;

export const SEOHead = ({
  title,
  fullTitle: fullTitleProp,
  description = DEFAULT_DESCRIPTION,
  keywords,
  ogTitle,
  ogDescription,
  ogImage = DEFAULT_OG_IMAGE,
  ogType = 'website',
  canonical,
  noIndex = false,
  jsonLd,
}: SEOHeadProps) => {
  const { t, language } = useTranslation();
  let pathname = '/';
  try {
    // eslint-disable-next-line react-hooks/rules-of-hooks
    pathname = useLocation().pathname;
  } catch {
    pathname = typeof window !== 'undefined' ? window.location.pathname : '/';
  }

  // Route-based localized title/description — takes precedence over hardcoded props
  // so language switching updates the head automatically on every recognized route.
  const seoKey = resolveLocalizedSeoKey(pathname);
  const localizedTitle = seoKey ? t(`seo.${seoKey}.title`) : undefined;
  const localizedDescription = seoKey ? t(`seo.${seoKey}.description`) : undefined;

  const effectiveTitle = localizedTitle ?? title;
  const effectiveDescription = localizedDescription ?? description;

  const fullTitle =
    fullTitleProp ??
    (effectiveTitle ? (/ASTRA Villa/i.test(effectiveTitle) ? effectiveTitle : `${effectiveTitle} | ${SITE_NAME}`) : HOME_FULL_TITLE);

  const ogLocale = LOCALE_TO_OG[language] ?? 'id_ID';

  const currentPath = typeof window === 'undefined' ? pathname : window.location.pathname;
  const currentSearch = typeof window === 'undefined' ? '' : window.location.search;
  const canonicalHref = canonical || pageCanonical(currentPath, currentSearch, SITE_URL);
  const hidden = noIndex || isPrivatePage(currentPath);
  const socialTitle = ogTitle ?? localizedTitle ?? fullTitle;
  const socialDescription = ogDescription ?? effectiveDescription;
  const schemas = jsonLd ? (Array.isArray(jsonLd) ? jsonLd : [jsonLd]) : [];
  return <Helmet>
    <html lang={language} />
    <title>{fullTitle}</title>
    <meta name="description" content={effectiveDescription} />
    {keywords && <meta name="keywords" content={keywords} />}
    <meta name="robots" content={hidden ? 'noindex, nofollow' : 'index, follow'} />
    <link rel="canonical" href={canonicalHref} />
    <meta property="og:title" content={socialTitle} />
    <meta property="og:description" content={socialDescription} />
    <meta property="og:type" content={ogType} />
    <meta property="og:url" content={canonicalHref} />
    <meta property="og:image" content={ogImage} />
    <meta property="og:image:width" content={ogImage === DEFAULT_OG_IMAGE ? "512" : undefined} />
    <meta property="og:image:height" content={ogImage === DEFAULT_OG_IMAGE ? "512" : undefined} />
    <meta property="og:site_name" content={SITE_NAME} />
    <meta property="og:locale" content={ogLocale} />
    <meta name="twitter:title" content={socialTitle} />
    <meta name="twitter:description" content={socialDescription} />
    <meta name="twitter:image" content={ogImage} />
    <meta name="twitter:card" content={ogImage === DEFAULT_OG_IMAGE ? 'summary' : 'summary_large_image'} />
    {schemas.map((schema, index) => <script key={index} type="application/ld+json" data-seo-jsonld="true">{JSON.stringify(schema)}</script>)}
  </Helmet>;
};

// Pre-built JSON-LD schemas
export const seoSchemas = {
  organization: () => ({
    '@context': 'https://schema.org',
    '@type': 'Organization',
    name: SITE_NAME,
    url: SITE_URL,
    logo: `${SITE_URL}/icon-512.png`,
    sameAs: ['https://twitter.com/astravilla'],
    contactPoint: {
      '@type': 'ContactPoint',
      contactType: 'customer support',
      availableLanguage: ['Indonesian', 'English'],
    },
  }),

  realEstateAgent: () => ({
    '@context': 'https://schema.org',
    '@type': 'RealEstateAgent',
    name: SITE_NAME,
    url: SITE_URL,
    areaServed: 'Indonesia',
    knowsAbout: ['Real Estate', 'Property Investment', 'Luxury Villas', 'Apartments'],
  }),

  property: (prop: {
    title: string;
    description: string;
    price: number;
    city: string;
    state: string;
    images?: string[];
    bedrooms?: number;
    bathrooms?: number;
    areaSqm?: number;
    url: string;
  }) => ({
    '@context': 'https://schema.org',
    '@type': 'RealEstateListing',
    name: prop.title,
    description: prop.description,
    url: prop.url,
    image: prop.images?.slice(0, 5) ?? [],
    offers: {
      '@type': 'Offer',
      price: prop.price,
      priceCurrency: 'IDR',
      availability: 'https://schema.org/InStock',
    },
    address: {
      '@type': 'PostalAddress',
      addressLocality: prop.city,
      addressRegion: prop.state,
      addressCountry: 'ID',
    },
    ...(prop.bedrooms !== undefined && { numberOfRooms: prop.bedrooms }),
    ...(prop.areaSqm !== undefined && { floorSize: { '@type': 'QuantitativeValue', value: prop.areaSqm, unitCode: 'MTK' } }),
  }),

  breadcrumb: (items: { name: string; url: string }[]) => ({
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items.map((item, idx) => ({
      '@type': 'ListItem',
      position: idx + 1,
      name: item.name,
      item: `${SITE_URL}${item.url}`,
    })),
  }),

  searchAction: () => ({
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    name: SITE_NAME,
    url: SITE_URL,
    potentialAction: {
      '@type': 'SearchAction',
      target: { '@type': 'EntryPoint', urlTemplate: `${SITE_URL}/search?q={search_term_string}` },
      'query-input': 'required name=search_term_string',
    },
  }),
};

export default SEOHead;
