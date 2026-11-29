import { createElement, type ReactElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { FeatureErrorBoundary } from '../../src/components/ui/FeatureErrorBoundary';
import { CHAMBER_NAME } from '../../src/features/hero/diorama/chamberConfig';
import type { DioramaEngine, DioramaFigureSpec } from '../../src/features/hero/diorama/diorama.cjs';
import { registerGmuncChamber } from '../../src/features/hero/diorama/gmuncChamberPov';

describe('Modular isolation seams', () => {
  it('renders children normally through FeatureErrorBoundary and renders safe fallback on error state', () => {
    const okMarkup = renderToStaticMarkup(
      createElement(FeatureErrorBoundary, {
        featureName: 'Test Section',
        children: createElement('p', null, 'Healthy section content')
      })
    );
    expect(okMarkup).toContain('Healthy section content');

    const defaultFallbackBoundary = new FeatureErrorBoundary({
      featureName: 'Awards Carousel',
      children: createElement('p', null, 'Hidden')
    });
    defaultFallbackBoundary.state = FeatureErrorBoundary.getDerivedStateFromError();
    const defaultFallbackMarkup = renderToStaticMarkup(
      defaultFallbackBoundary.render() as ReactElement
    );
    expect(defaultFallbackMarkup).toContain('role="alert"');
    expect(defaultFallbackMarkup).toContain('Awards Carousel is temporarily unavailable.');
    expect(defaultFallbackMarkup).toContain('Retry');

    const customFallbackBoundary = new FeatureErrorBoundary({
      featureName: 'Council Chamber Hero',
      fallback: createElement('h1', null, 'GMUNC Hero Fallback'),
      children: createElement('p', null, 'Hidden')
    });
    customFallbackBoundary.state = FeatureErrorBoundary.getDerivedStateFromError();
    const customFallbackMarkup = renderToStaticMarkup(
      customFallbackBoundary.render() as ReactElement
    );
    expect(customFallbackMarkup).toContain('GMUNC Hero Fallback');
    expect(customFallbackMarkup).not.toContain('temporarily unavailable');
  });

  it('replaces previously registered chamber figure on HMR instead of keeping stale cache', () => {
    const figures: Array<DioramaFigureSpec<unknown>> = [
      {
        name: CHAMBER_NAME,
        size: 'hero',
        title: 'Stale Figure',
        means: 'Stale figure',
        build: () => ({}),
        tick: () => undefined
      }
    ];
    let buildVersion = 0;

    const mockEngine = {
      figures,
      figure<TParts>(spec: DioramaFigureSpec<TParts>) {
        buildVersion += 1;
        const registered = { ...spec, version: buildVersion } as DioramaFigureSpec<TParts> & {
          version: number;
        };
        figures.push(registered as DioramaFigureSpec<unknown>);
        return registered;
      }
    } as unknown as DioramaEngine;

    const first = registerGmuncChamber(mockEngine) as unknown as { name: string; version: number };
    expect(figures).toHaveLength(1);
    expect(first.name).toBe(CHAMBER_NAME);
    expect(first.version).toBe(1);

    const second = registerGmuncChamber(mockEngine) as unknown as { name: string; version: number };
    expect(figures).toHaveLength(1);
    expect(second).not.toBe(first);
    expect(second.version).toBe(2);
  });
});
