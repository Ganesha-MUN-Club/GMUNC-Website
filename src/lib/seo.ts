export const SITE_ORIGIN = 'https://gmuncitb.org';
export const DEFAULT_OG_IMAGE = `${SITE_ORIGIN}/images/cabinet-2026-2027.jpg`;

export interface RouteSeoMeta {
  title: string;
  description: string;
  canonicalUrl: string;
  robots: 'index, follow' | 'noindex, nofollow';
}

export const ROUTE_SEO_MAP: Record<string, RouteSeoMeta> = {
  '/': {
    title: 'GMUNC ITB — Ganesha Model United Nations Club',
    description:
      'Official website of Ganesha Model United Nations Club (GMUNC ITB), Est. 2011. Bi-weekly MUN training, international delegations, and ITBMUN at ITB.',
    canonicalUrl: `${SITE_ORIGIN}/`,
    robots: 'index, follow'
  },
  '/about': {
    title: 'About GMUNC ITB — Story, Crest & Cabinet | Ganesha MUN',
    description:
      'Founded in 2011, GMUNC ITB (Ganesha MUN) trains ITB students from Bridging orientation at OHU ITB to WorldMUN, SMUN, NTUMUN, JOINMUN, and ITBMUN.',
    canonicalUrl: `${SITE_ORIGIN}/about`,
    robots: 'index, follow'
  },
  '/awards': {
    title: 'Delegation Honours & MUN Awards | GMUNC ITB',
    description:
      'Browse verified Model United Nations awards earned by GMUNC ITB delegations across national and international conferences, ordered chronologically.',
    canonicalUrl: `${SITE_ORIGIN}/awards`,
    robots: 'index, follow'
  },
  '/letters': {
    title: 'Official Letter Request Portal | GMUNC ITB',
    description:
      'Request official GMUNC ITB letters — Surat Keterangan Aktif, SKPI, and Surat Izin Kegiatan — with live A4 draft preview for active members.',
    canonicalUrl: `${SITE_ORIGIN}/letters`,
    robots: 'index, follow'
  },
  '/contact': {
    title: 'Contact & Partnerships | GMUNC ITB',
    description:
      'Partner with GMUNC ITB to sponsor national and international MUN delegations or ITBMUN, or reach our cabinet for CSR, speaker, and media inquiries.',
    canonicalUrl: `${SITE_ORIGIN}/contact`,
    robots: 'index, follow'
  },
  '/admin': {
    title: 'Admin Console | GMUNC ITB',
    description: 'Authorized Google Workspace administration console for GMUNC ITB.',
    canonicalUrl: `${SITE_ORIGIN}/admin`,
    robots: 'noindex, nofollow'
  },
  '/letters/review': {
    title: 'Letter Request Review | GMUNC ITB',
    description: 'Authorized GMUNC ITB Secretariat review page for member letter requests.',
    canonicalUrl: `${SITE_ORIGIN}/letters/review`,
    robots: 'noindex, nofollow'
  }
};

function normalizePath(pathname: string): string {
  const clean = (pathname || '/').split('?')[0].split('#')[0].replace(/\/+$/, '');
  return clean || '/';
}

export function resolveRouteSeo(pathname: string): RouteSeoMeta {
  const normalized = normalizePath(pathname);
  return ROUTE_SEO_MAP[normalized] ?? ROUTE_SEO_MAP['/'];
}

function upsertMetaTag(
  doc: Document,
  attrName: 'name' | 'property',
  attrValue: string,
  content: string
): void {
  let el = doc.head.querySelector(`meta[${attrName}="${attrValue}"]`);
  if (!el) {
    el = doc.createElement('meta');
    el.setAttribute(attrName, attrValue);
    doc.head.appendChild(el);
  }
  el.setAttribute('content', content);
}

function upsertCanonicalLink(doc: Document, href: string): void {
  let link = doc.head.querySelector('link[rel="canonical"]');
  if (!link) {
    link = doc.createElement('link');
    link.setAttribute('rel', 'canonical');
    doc.head.appendChild(link);
  }
  link.setAttribute('href', href);
}

/**
 * Synchronizes document title, meta description, robots directive, canonical link,
 * and Open Graph / Twitter metadata whenever the SPA route changes.
 */
export function applyRouteSeo(pathname: string, doc: Document | undefined = globalThis.document): RouteSeoMeta {
  const meta = resolveRouteSeo(pathname);
  if (!doc?.head) {
    return meta;
  }

  doc.title = meta.title;
  upsertMetaTag(doc, 'name', 'description', meta.description);
  upsertMetaTag(doc, 'name', 'robots', meta.robots);
  upsertCanonicalLink(doc, meta.canonicalUrl);

  upsertMetaTag(doc, 'property', 'og:title', meta.title);
  upsertMetaTag(doc, 'property', 'og:description', meta.description);
  upsertMetaTag(doc, 'property', 'og:url', meta.canonicalUrl);
  upsertMetaTag(doc, 'name', 'twitter:title', meta.title);
  upsertMetaTag(doc, 'name', 'twitter:description', meta.description);

  return meta;
}
