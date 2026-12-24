import { resolveRouteSeo, type RouteSeoMeta } from './seoRoutes';

export { DEFAULT_OG_IMAGE, ROUTE_SEO_MAP, SITE_ORIGIN, resolveRouteSeo } from './seoRoutes';
export type { RouteSeoMeta } from './seoRoutes';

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
