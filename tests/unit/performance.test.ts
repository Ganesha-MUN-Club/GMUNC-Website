import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import { BrandCrestImg } from '../../src/components/ui/BrandCrestImg';
import { MemberJourneySection } from '../../src/features/about/MemberJourneySection';
import { AwardsPreviewSection } from '../../src/features/awards/AwardsPreviewSection';
import { prefetchRoute } from '../../src/lib/routePrefetch';

describe('Performance optimizations', () => {
  it('renders BrandCrestImg with WebP picture source, explicit dimensions, and priority hints', () => {
    const priorityMarkup = renderToStaticMarkup(
      createElement(BrandCrestImg, {
        alt: 'GMUNC Crest',
        size: 'sm',
        priority: true,
        className: 'h-10 w-10'
      })
    );
    expect(priorityMarkup).toContain('<picture>');
    expect(priorityMarkup).toContain('/brand/gmunc-logo-96w.webp');
    expect(priorityMarkup).toContain('width="96"');
    expect(priorityMarkup).toContain('height="96"');
    expect(priorityMarkup).toContain('fetchPriority="high"');
    expect(priorityMarkup).not.toContain('loading="lazy"');

    const lazyMarkup = renderToStaticMarkup(
      createElement(BrandCrestImg, {
        alt: 'GMUNC Seal',
        size: 'lg'
      })
    );
    expect(lazyMarkup).toContain('/brand/gmunc-logo.webp');
    expect(lazyMarkup).toContain('width="283"');
    expect(lazyMarkup).toContain('height="283"');
    expect(lazyMarkup).toContain('loading="lazy"');
    expect(lazyMarkup).toContain('decoding="async"');
  });

  it('renders CLS-stable skeleton while awards load and empty state only after loading completes', () => {
    const loadingMarkup = renderToStaticMarkup(
      createElement(
        MemoryRouter,
        null,
        createElement(AwardsPreviewSection, {
          awards: [],
          loading: true
        })
      )
    );
    expect(loadingMarkup).toContain('aria-busy="true"');
    expect(loadingMarkup).not.toContain('No awards recorded yet.');

    const emptyMarkup = renderToStaticMarkup(
      createElement(
        MemoryRouter,
        null,
        createElement(AwardsPreviewSection, {
          awards: [],
          loading: false
        })
      )
    );
    expect(emptyMarkup).not.toContain('aria-busy="true"');
    expect(emptyMarkup).toContain('No awards recorded yet.');
  });

  it('prefetches known and unknown routes idempotently without throwing', () => {
    expect(() => prefetchRoute('/about')).not.toThrow();
    expect(() => prefetchRoute('/about')).not.toThrow();
    expect(() => prefetchRoute('/awards?filter=best')).not.toThrow();
    expect(() => prefetchRoute('/non-existent-route')).not.toThrow();
  });

  it('renders MemberJourneySection safely in SSR as a 4-stage Bridging timeline without coded card artifacts', () => {
    const journeyMarkup = renderToStaticMarkup(createElement(MemberJourneySection));
    expect(journeyMarkup).toContain('Open Registration');
    expect(journeyMarkup).toContain('Bridging Orientation');
    expect(journeyMarkup).toContain('Inauguration &amp; Bi-Weekly Prep');
    expect(journeyMarkup).toContain('Delegations &amp; ITBMUN');
    expect(journeyMarkup).toContain('Zero prior MUN needed');
    expect(journeyMarkup).not.toContain('OHU-01');
    expect(journeyMarkup).not.toContain('Specimen 01 / 04');
  });
});
