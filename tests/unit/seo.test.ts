import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { ROUTE_SEO_MAP, SITE_ORIGIN, resolveRouteSeo } from '../../src/lib/seo';
import {
  buildCrawlableFallbackHtml,
  buildRouteJsonLd,
  rewriteHtmlStringForRoute
} from '../../worker/seoEdge';

describe('SEO configuration, route metadata, and crawl hygiene', () => {
  it('resolves distinct, bounded titles and descriptions for every public route and noindex for private routes', () => {
    const publicPaths = ['/', '/about', '/awards', '/letters', '/contact'];
    const titles = new Set<string>();

    for (const path of publicPaths) {
      const meta = resolveRouteSeo(path);
      expect(meta.robots).toBe('index, follow');
      expect(meta.canonicalUrl).toBe(path === '/' ? `${SITE_ORIGIN}/` : `${SITE_ORIGIN}${path}`);
      expect(meta.title.length).toBeGreaterThanOrEqual(25);
      expect(meta.title.length).toBeLessThanOrEqual(65);
      expect(meta.title).not.toMatch(/[—–·]/);
      expect(meta.description.length).toBeGreaterThanOrEqual(110);
      expect(meta.description.length).toBeLessThanOrEqual(165);
      expect(meta.description).not.toMatch(/[—–·]/);
      titles.add(meta.title);
    }

    expect(titles.size).toBe(publicPaths.length);
    expect(resolveRouteSeo('/').title).toContain('ITB MUN');
    expect(resolveRouteSeo('/about').title).toContain('UKM MUN ITB');

    // Trailing slash normalization and unknown fallback
    expect(resolveRouteSeo('/about/')).toEqual(ROUTE_SEO_MAP['/about']);
    expect(resolveRouteSeo('/awards/?q=best')).toEqual(ROUTE_SEO_MAP['/awards']);
    expect(resolveRouteSeo('/unknown-route')).toEqual(ROUTE_SEO_MAP['/']);

    // Private routes must emit noindex, nofollow
    expect(resolveRouteSeo('/admin').robots).toBe('noindex, nofollow');
    expect(resolveRouteSeo('/letters/review').robots).toBe('noindex, nofollow');
  });

  it('ships valid Organization + WebSite JSON-LD, Open Graph, Twitter Card, and canonical tags in index.html', () => {
    const html = readFileSync(resolve(process.cwd(), 'index.html'), 'utf8');
    expect(html).toContain('<link rel="canonical" href="https://gmuncitb.org/" />');
    expect(html).toContain('<meta name="robots" content="index, follow" />');
    expect(html).toContain('<meta name="theme-color" content="#14234a" />');
    expect(html).toContain('<meta property="og:type" content="website" />');
    expect(html).toContain('property="og:image" content="https://gmuncitb.org/images/cabinet-2026-2027.jpg"');
    expect(html).toContain('<meta name="twitter:card" content="summary_large_image" />');

    const jsonLdMatch = /<script type="application\/ld\+json">([\s\S]*?)<\/script>/.exec(html);
    expect(jsonLdMatch).not.toBeNull();
    const parsed = JSON.parse(jsonLdMatch![1]) as {
      '@context': string;
      '@graph': Array<{
        '@type': string;
        name?: string;
        url?: string;
        foundingDate?: string;
        alternateName?: string[];
      }>;
    };
    expect(parsed['@context']).toBe('https://schema.org');
    const org = parsed['@graph'].find((item) => item['@type'] === 'Organization');
    expect(org).toBeDefined();
    expect(org?.foundingDate).toBe('2011-08-14');
    expect(org?.alternateName).toContain('ITB MUN');
    expect(org?.alternateName).toContain('UKM MUN ITB');
    expect(parsed['@graph'].some((item) => item['@type'] === 'WebSite')).toBe(true);
  });

  it('exposes only public canonical URLs in sitemap.xml, AI discovery in llms.txt, and explicit headers', () => {
    const robots = readFileSync(resolve(process.cwd(), 'public/robots.txt'), 'utf8');
    expect(robots).toContain('Disallow: /admin');
    expect(robots).toContain('Disallow: /letters/review');
    expect(robots).toContain('Disallow: /api/');
    expect(robots).toContain('User-agent: OAI-SearchBot');
    expect(robots).toContain('User-agent: PerplexityBot');
    expect(robots).toContain('User-agent: ClaudeBot');
    expect(robots).toContain('Sitemap: https://gmuncitb.org/sitemap.xml');

    const sitemap = readFileSync(resolve(process.cwd(), 'public/sitemap.xml'), 'utf8');
    expect(sitemap).toContain('<loc>https://gmuncitb.org/</loc>');
    expect(sitemap).toContain('<loc>https://gmuncitb.org/about</loc>');
    expect(sitemap).toContain('<loc>https://gmuncitb.org/awards</loc>');
    expect(sitemap).toContain('<loc>https://gmuncitb.org/contact</loc>');
    expect(sitemap).toContain('<loc>https://gmuncitb.org/letters</loc>');
    expect(sitemap).not.toContain('/admin');
    expect(sitemap).not.toContain('/letters/review');

    const llmsTxt = readFileSync(resolve(process.cwd(), 'public/llms.txt'), 'utf8');
    expect(llmsTxt).toContain('August 14, 2011');
    expect(llmsTxt).toContain('ITB MUN');
    expect(llmsTxt).toContain('UKM MUN ITB');
    expect(llmsTxt).toContain('Bridging');
    expect(llmsTxt).toContain('https://km.itb.ac.id/');
    expect(llmsTxt).toContain('https://kemahasiswaan.itb.ac.id/');

    const headers = readFileSync(resolve(process.cwd(), 'public/_headers'), 'utf8');
    expect(headers).toContain('/sitemap.xml\n  Content-Type: application/xml; charset=utf-8');
    expect(headers).toContain('/llms.txt\n  Content-Type: text/plain; charset=utf-8');
    expect(headers).toContain('/admin\n  X-Robots-Tag: noindex, nofollow');
    expect(headers).toContain('/letters/review\n  X-Robots-Tag: noindex, nofollow');
    expect(headers).toContain('/api/*\n  X-Robots-Tag: noindex, nofollow');
  });

  it('rewrites edge HTML per route with bilingual FAQPage JSON-LD and crawlable semantic fallback', () => {
    const rawHtml = readFileSync(resolve(process.cwd(), 'index.html'), 'utf8');

    const aboutJsonLd = buildRouteJsonLd('/about');
    expect(aboutJsonLd).not.toBeNull();
    expect(aboutJsonLd).toContain('FAQPage');
    expect(aboutJsonLd).toContain('BreadcrumbList');
    expect(aboutJsonLd).toContain('Apakah GMUNC ITB merupakan UKM resmi di ITB?');

    const aboutHtml = rewriteHtmlStringForRoute(rawHtml, '/about');
    expect(aboutHtml).toContain('<link rel="canonical" href="https://gmuncitb.org/about" />');
    expect(aboutHtml).toContain('About GMUNC ITB | UKM MUN ITB, Bridging, Crest &amp; Cabinet');
    expect(aboutHtml).toContain('lang="id"');
    expect(aboutHtml).toContain('Bridging');

    const adminHtml = rewriteHtmlStringForRoute(rawHtml, '/admin');
    expect(adminHtml).toContain('<meta name="robots" content="noindex, nofollow" />');
    expect(buildCrawlableFallbackHtml('/admin')).toBe('');
  });
});
