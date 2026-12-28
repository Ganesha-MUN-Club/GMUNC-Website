import { DEFAULT_FAQS } from '../src/lib/defaultContent';
import { SITE_ORIGIN, resolveRouteSeo } from '../src/lib/seoRoutes';

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function normalizePath(pathname: string): string {
  const clean = (pathname || '/').split('?')[0].split('#')[0].replace(/\/+$/, '');
  return clean || '/';
}

const BREADCRUMB_LABELS: Record<string, string> = {
  '/about': 'About GMUNC ITB',
  '/awards': 'Delegation Honours & Awards',
  '/contact': 'Contact & Partnerships',
  '/letters': 'Official Letter Request Portal'
};

export function buildRouteJsonLd(pathname: string): string | null {
  const normalized = normalizePath(pathname);
  if (normalized === '/' || normalized === '/admin' || normalized === '/letters/review') {
    return null;
  }

  const meta = resolveRouteSeo(normalized);
  const label = BREADCRUMB_LABELS[normalized];
  if (!label) {
    return null;
  }

  const graph: Record<string, unknown>[] = [
    {
      '@type': 'BreadcrumbList',
      itemListElement: [
        {
          '@type': 'ListItem',
          position: 1,
          name: 'Home',
          item: `${SITE_ORIGIN}/`
        },
        {
          '@type': 'ListItem',
          position: 2,
          name: label,
          item: meta.canonicalUrl
        }
      ]
    }
  ];

  if (normalized === '/about') {
    graph.push({
      '@type': 'FAQPage',
      mainEntity: DEFAULT_FAQS.flatMap((item) => {
        const entries: Record<string, unknown>[] = [
          {
            '@type': 'Question',
            name: item.question,
            acceptedAnswer: {
              '@type': 'Answer',
              text: item.answer
            }
          }
        ];
        if (item.questionId && item.answerId) {
          entries.push({
            '@type': 'Question',
            name: item.questionId,
            acceptedAnswer: {
              '@type': 'Answer',
              text: item.answerId
            }
          });
        }
        return entries;
      })
    });
  } else if (normalized === '/awards') {
    graph.push({
      '@type': 'CollectionPage',
      name: meta.title,
      description: meta.description,
      url: meta.canonicalUrl,
      isPartOf: { '@id': `${SITE_ORIGIN}/#website` }
    });
  } else if (normalized === '/contact') {
    graph.push({
      '@type': 'ContactPage',
      name: meta.title,
      description: meta.description,
      url: meta.canonicalUrl,
      isPartOf: { '@id': `${SITE_ORIGIN}/#website` }
    });
  } else {
    graph.push({
      '@type': 'WebPage',
      name: meta.title,
      description: meta.description,
      url: meta.canonicalUrl,
      isPartOf: { '@id': `${SITE_ORIGIN}/#website` }
    });
  }

  return JSON.stringify({
    '@context': 'https://schema.org',
    '@graph': graph
  }).replace(/</g, '\\u003c');
}

export function buildCrawlableFallbackHtml(pathname: string): string {
  const normalized = normalizePath(pathname);
  if (normalized === '/admin' || normalized === '/letters/review') {
    return '';
  }

  const navLinks =
    '<nav aria-label="Primary"><a href="/">Home</a> | <a href="/about">About GMUNC ITB</a> | <a href="/awards">MUN Awards</a> | <a href="/letters">Letter Requests</a> | <a href="/contact">Contact &amp; Partnerships</a></nav>';

  if (normalized === '/about') {
    const faqHtml = DEFAULT_FAQS.map(
      (item) =>
        `<article><h3>${escapeHtml(item.question)}</h3>${
          item.questionId ? `<p lang="id">${escapeHtml(item.questionId)}</p>` : ''
        }<p>${escapeHtml(item.answer)}</p>${
          item.answerId ? `<p lang="id">${escapeHtml(item.answerId)}</p>` : ''
        }</article>`
    ).join('');

    return `<div class="ssr-fallback"><main><h1>Ganesha Model United Nations Club ITB (GMUNC ITB / ITB MUN)</h1>${navLinks}<p>Founded on August 14, 2011, Ganesha Model United Nations Club (GMUNC ITB, Ganesha MUN, ITB MUN, MUN ITB) is an official student-run Model United Nations and diplomacy club (UKM) at Institut Teknologi Bandung under KM ITB and Direktorat Kemahasiswaan ITB (Ditmawa ITB).</p><p>Open to undergraduates across all ITB faculties and campuses (Ganesha, Jatinangor, Cirebon) from freshmen to older cohorts with no prior MUN experience required. Prospective members register during Open House Unit (OHU ITB) after OSKM ITB and pass Bridging, a semester-long orientation covering MUN fundamentals, speech and research skills, organizational skills, and simulations, before inauguration.</p><p>Delegations compete at Harvard WorldMUN, Singapore MUN (SMUN), JMUN, JOINMUN, IMUN, NTUMUN, and flagship conference ITBMUN.</p><section><h2>Frequently Asked Questions / Pertanyaan Umum (UKM MUN ITB)</h2>${faqHtml}</section></main></div>`;
  }

  if (normalized === '/awards') {
    return `<div class="ssr-fallback"><main><h1>ITB MUN Awards &amp; Delegation Honours | GMUNC ITB</h1>${navLinks}<p>Verified chronological archive of Model United Nations awards earned by Ganesha Model United Nations Club ITB (GMUNC ITB / ITB MUN) delegations across national and international circuits including Harvard WorldMUN, Singapore MUN (SMUN), JMUN, JOINMUN, IMUN, NTUMUN, and ITBMUN.</p></main></div>`;
  }

  if (normalized === '/contact') {
    return `<div class="ssr-fallback"><main><h1>Contact &amp; Partnerships | Sponsor ITB MUN &amp; ITBMUN</h1>${navLinks}<p>Partner with Ganesha Model United Nations Club ITB (GMUNC ITB) to sponsor national and international ITB MUN delegations or our flagship conference ITBMUN, or reach our cabinet for CSR programs, diplomatic workshops, and media inquiries.</p><p>Official Email: gmunc_itb@km.itb.ac.id | Instagram: https://www.instagram.com/gmunc_itb/ | LinkedIn: https://linkedin.com/company/ganesha-mun-club-itb | Secretariat: Student Center, Ganesha Campus, Jl. Ganesa No. 10, Bandung 40132.</p></main></div>`;
  }

  if (normalized === '/letters') {
    return `<div class="ssr-fallback"><main><h1>Official Letter Request Portal | GMUNC ITB Secretariat</h1>${navLinks}<p>Active GMUNC ITB members can request official Secretariat letters (Surat Keterangan Aktif Organisasi, SKPI verification, and Surat Izin Kegiatan) with live A4 draft preview.</p></main></div>`;
  }

  return `<div class="ssr-fallback"><main><h1>Ganesha Model United Nations Club ITB (GMUNC ITB, Official ITB MUN Club &amp; UKM)</h1>${navLinks}<p>Official website of Ganesha Model United Nations Club ITB (GMUNC ITB / Ganesha MUN / ITB MUN / MUN ITB), founded August 14, 2011. An official Unit Kegiatan Mahasiswa (UKM) at Institut Teknologi Bandung under Keluarga Mahasiswa ITB (KM ITB) and Direktorat Kemahasiswaan ITB (Ditmawa ITB).</p><p>Open to freshmen, sophomores, and older cohorts across all ITB campuses (Ganesha, Jatinangor, Cirebon) with no prior MUN experience required. Prospective members join at OHU ITB after OSKM ITB, pass our semester-long Bridging orientation, and train bi-weekly approaching national and international MUN conferences and ITBMUN.</p><p>Official Email: gmunc_itb@km.itb.ac.id | Instagram: @gmunc_itb | Student Center, ITB Ganesha Campus, Bandung.</p></main></div>`;
}

export function rewriteHtmlForRoute(response: Response, pathname: string): Response {
  const normalized = normalizePath(pathname);
  const meta = resolveRouteSeo(normalized);
  const routeJsonLd = buildRouteJsonLd(normalized);
  const fallbackHtml = buildCrawlableFallbackHtml(normalized);
  const isPrivate = meta.robots.startsWith('noindex');

  const headers = new Headers(response.headers);
  headers.set('Content-Type', 'text/html; charset=utf-8');
  headers.set('Cache-Control', isPrivate ? 'no-store' : 'public, max-age=300, s-maxage=3600');
  if (isPrivate) {
    headers.set('X-Robots-Tag', 'noindex, nofollow');
  } else {
    headers.delete('X-Robots-Tag');
  }

  if (typeof HTMLRewriter !== 'undefined') {
    const baseResponse = new Response(response.body, {
      status: response.status,
      statusText: response.statusText,
      headers
    });

    const rewriter = new HTMLRewriter()
      .on('title', {
        element(el) {
          el.setInnerContent(meta.title);
        }
      })
      .on('meta[name="description"]', {
        element(el) {
          el.setAttribute('content', meta.description);
        }
      })
      .on('meta[name="robots"]', {
        element(el) {
          el.setAttribute('content', meta.robots);
        }
      })
      .on('link[rel="canonical"]', {
        element(el) {
          el.setAttribute('href', meta.canonicalUrl);
        }
      })
      .on('meta[property="og:title"]', {
        element(el) {
          el.setAttribute('content', meta.title);
        }
      })
      .on('meta[property="og:description"]', {
        element(el) {
          el.setAttribute('content', meta.description);
        }
      })
      .on('meta[property="og:url"]', {
        element(el) {
          el.setAttribute('content', meta.canonicalUrl);
        }
      })
      .on('meta[name="twitter:title"]', {
        element(el) {
          el.setAttribute('content', meta.title);
        }
      })
      .on('meta[name="twitter:description"]', {
        element(el) {
          el.setAttribute('content', meta.description);
        }
      });

    if (routeJsonLd) {
      rewriter.on('head', {
        element(el) {
          el.append(`<script type="application/ld+json">${routeJsonLd}</script>`, { html: true });
        }
      });
    }

    if (fallbackHtml) {
      rewriter.on('div#root', {
        element(el) {
          el.append(fallbackHtml, { html: true });
        }
      });
    }

    return rewriter.transform(baseResponse);
  }

  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers
  });
}

/**
 * Pure string rewriter used for deterministic Node/Vitest verification of edge SEO output.
 */
export function rewriteHtmlStringForRoute(rawHtml: string, pathname: string): string {
  const normalized = normalizePath(pathname);
  const meta = resolveRouteSeo(normalized);
  const routeJsonLd = buildRouteJsonLd(normalized);
  const fallbackHtml = buildCrawlableFallbackHtml(normalized);

  let html = rawHtml
    .replace(/<title>[\s\S]*?<\/title>/i, `<title>${escapeHtml(meta.title)}</title>`)
    .replace(
      /<meta\s+name="description"[\s\S]*?\/>/i,
      `<meta name="description" content="${escapeHtml(meta.description)}" />`
    )
    .replace(
      /<meta\s+name="robots"[\s\S]*?\/>/i,
      `<meta name="robots" content="${escapeHtml(meta.robots)}" />`
    )
    .replace(
      /<link\s+rel="canonical"[\s\S]*?\/>/i,
      `<link rel="canonical" href="${escapeHtml(meta.canonicalUrl)}" />`
    )
    .replace(
      /<meta\s+property="og:title"[\s\S]*?\/>/i,
      `<meta property="og:title" content="${escapeHtml(meta.title)}" />`
    )
    .replace(
      /<meta\s+property="og:description"[\s\S]*?\/>/i,
      `<meta property="og:description" content="${escapeHtml(meta.description)}" />`
    )
    .replace(
      /<meta\s+property="og:url"[\s\S]*?\/>/i,
      `<meta property="og:url" content="${escapeHtml(meta.canonicalUrl)}" />`
    )
    .replace(
      /<meta\s+name="twitter:title"[\s\S]*?\/>/i,
      `<meta name="twitter:title" content="${escapeHtml(meta.title)}" />`
    )
    .replace(
      /<meta\s+name="twitter:description"[\s\S]*?\/>/i,
      `<meta name="twitter:description" content="${escapeHtml(meta.description)}" />`
    );

  if (routeJsonLd) {
    html = html.replace(
      /<\/head>/i,
      `<script type="application/ld+json">${routeJsonLd}</script>\n  </head>`
    );
  }

  if (fallbackHtml) {
    if (html.includes('<!-- ssr-fallback -->')) {
      html = html.replace('<!-- ssr-fallback -->', fallbackHtml);
    } else {
      html = html.replace(/<div id="root"><\/div>/i, `<div id="root">${fallbackHtml}</div>`);
    }
  }

  return html;
}
