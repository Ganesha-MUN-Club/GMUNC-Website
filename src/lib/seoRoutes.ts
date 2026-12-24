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
    title: 'GMUNC ITB — Official ITB MUN Club & UKM | Ganesha MUN',
    description:
      'Official website of Ganesha Model United Nations Club (GMUNC ITB), ITB’s MUN UKM Est. 2011. Bridging orientation, bi-weekly MUN training, and ITBMUN.',
    canonicalUrl: `${SITE_ORIGIN}/`,
    robots: 'index, follow'
  },
  '/about': {
    title: 'About GMUNC ITB — UKM MUN ITB, Bridging, Crest & Cabinet',
    description:
      'Founded August 14, 2011, GMUNC ITB is ITB’s official MUN UKM under KM ITB & Ditmawa. Explore Bridging, OHU ITB, WorldMUN, SMUN, NTUMUN, and ITBMUN.',
    canonicalUrl: `${SITE_ORIGIN}/about`,
    robots: 'index, follow'
  },
  '/awards': {
    title: 'ITB MUN Awards & Delegation Honours | GMUNC ITB',
    description:
      'Browse verified Model United Nations awards earned by GMUNC ITB (ITB MUN) delegations across national and international conferences, newest first.',
    canonicalUrl: `${SITE_ORIGIN}/awards`,
    robots: 'index, follow'
  },
  '/letters': {
    title: 'Official Letter Request Portal | GMUNC ITB',
    description:
      'Request official GMUNC ITB Secretariat letters — Surat Keterangan Aktif, SKPI, and Surat Izin Kegiatan — with live A4 draft preview for active members.',
    canonicalUrl: `${SITE_ORIGIN}/letters`,
    robots: 'index, follow'
  },
  '/contact': {
    title: 'Contact & Partnerships — Sponsor ITB MUN | GMUNC ITB',
    description:
      'Partner with GMUNC ITB to sponsor national and international ITB MUN delegations or ITBMUN, or reach our cabinet for CSR, workshops, and media.',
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
