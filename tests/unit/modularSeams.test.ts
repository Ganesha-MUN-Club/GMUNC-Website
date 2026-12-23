import { createElement, type ReactElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { FeatureErrorBoundary } from '../../src/components/ui/FeatureErrorBoundary';
import { CouncilChamberHero } from '../../src/features/hero/CouncilChamberHero';
import { tickCouncilWorld, type SimulatableWorld } from '../../src/features/hero/scene/simulation';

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

  it('renders CouncilChamberHero safely in SSR without requiring WebGL and ticks autonomous debate simulation', () => {
    const heroMarkup = renderToStaticMarkup(
      createElement(CouncilChamberHero, {
        title: 'Ganesha Model United Nations Club',
        subtitle: 'ITB'
      })
    );
    expect(heroMarkup).toContain('Ganesha Model United Nations Club');
    expect(heroMarkup).toContain('ITB');
    expect(heroMarkup).toContain('heroDioramaStage');

    const makeMockRig = () => ({
      root: new THREE.Group(),
      body: new THREE.Group(),
      chest: new THREE.Group(),
      head: new THREE.Group(),
      leftArm: new THREE.Group(),
      rightArm: new THREE.Group(),
      leftForearm: new THREE.Group(),
      rightForearm: new THREE.Group(),
      leftLeg: new THREE.Group(),
      rightLeg: new THREE.Group(),
      leftShin: new THREE.Group(),
      rightShin: new THREE.Group(),
      placardMesh: new THREE.Group(),
      countryCode: 'IDN'
    });

    const micLedMat = new THREE.MeshStandardMaterial();
    const mockWorld: SimulatableWorld = {
      delegates: [
        { person: makeMockRig(), desk: { micLedMat }, x: -2, z: 0, row: 0, seed: 1 },
        { person: makeMockRig(), desk: { micLedMat: new THREE.MeshStandardMaterial() }, x: 2, z: 0, row: 0, seed: 6 }
      ],
      chairs: [makeMockRig(), makeMockRig(), makeMockRig()],
      flags: [new THREE.Group()]
    };

    tickCouncilWorld(mockWorld, 2.8);
    expect(mockWorld.flags[0].rotation.y).not.toBe(0);
    expect(mockWorld.delegates[0].person.rightArm.rotation.x).not.toBe(0);
  });
});
