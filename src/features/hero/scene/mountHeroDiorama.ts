import * as THREE from 'three';
import { buildHeroWorld, type HeroLayoutVariant } from './heroWorld';
import { tickCouncilWorld } from './simulation';

const TARGET_FRAME_MS = 1000 / 30;

export interface HeroDioramaHandle {
  destroy: () => void;
}

export function mountHeroDiorama(
  container: HTMLElement,
  variant: HeroLayoutVariant = 'axis-boulevard'
): HeroDioramaHandle | null {
  const isMobile = window.innerWidth < 768;
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  let renderer: THREE.WebGLRenderer;
  try {
    renderer = new THREE.WebGLRenderer({
      antialias: !isMobile,
      alpha: false,
      powerPreference: 'default'
    });
  } catch {
    return null;
  }

  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;

  const canvas = renderer.domElement;
  canvas.style.cssText = 'display:block;width:100%;height:100%;pointer-events:none;';
  container.appendChild(canvas);

  const world = buildHeroWorld(variant, isMobile ? 1024 : 1536);
  const cam = new THREE.OrthographicCamera(-10, 10, 10, -10, 0.5, 130);
  const tmpPos = new THREE.Vector3();
  const tmpLook = new THREE.Vector3();

  let rafId = 0;
  let destroyed = false;
  let isVisible = true;
  let tabHidden = document.hidden;
  let lastFrameMs = 0;
  let renderedOnce = false;

  const onVisibilityChange = () => {
    tabHidden = document.hidden;
  };
  document.addEventListener('visibilitychange', onVisibilityChange);

  let io: IntersectionObserver | null = null;
  if ('IntersectionObserver' in window) {
    io = new IntersectionObserver(
      (entries) => {
        isVisible = entries[0]?.isIntersecting ?? true;
      },
      { threshold: 0.02 }
    );
    io.observe(container);
  }

  function renderFrame(t: number): void {
    const w = Math.max(280, container.clientWidth || window.innerWidth);
    const h = Math.max(240, container.clientHeight || 560);
    const aspect = w / h;
    const maxDpr = w < 768 ? 1.25 : 1.5;
    const dpr = Math.min(window.devicePixelRatio || 1, maxDpr);
    const rw = Math.max(1, Math.round(w * dpr));
    const rh = Math.max(1, Math.round(h * dpr));
    if (canvas.width !== rw || canvas.height !== rh) {
      renderer.setSize(rw, rh, false);
    }

    const cfg = world.cameraConfig;
    const isNarrow = w < 768;
    const driftScale = isNarrow ? 0.35 : 1.0;
    const driftX = Math.sin(t * 0.28) * cfg.drift[0] * driftScale;
    const driftY = Math.cos(t * 0.20) * cfg.drift[1] * driftScale;

    let effectiveSpan = cfg.span;
    let lookX = cfg.look[0];
    let lookY = cfg.look[1];
    let lookZ = cfg.look[2];

    if (isNarrow) {
      // Fit ~90% of the diorama width (~31.5 world units) cleanly inside mobile viewports
      effectiveSpan = Math.min(34, Math.max(cfg.span, 31.5 / Math.max(0.72, aspect)));
      lookX = 0.0;
      lookY = 2.6;
      lookZ = 0.9;
    } else if (aspect < 1.45) {
      effectiveSpan = cfg.span * (1.45 / Math.max(0.95, aspect));
    }

    const hh = effectiveSpan * 0.5;
    const hw = hh * aspect;
    cam.left = -hw;
    cam.right = hw;
    cam.top = hh;
    cam.bottom = -hh;
    cam.updateProjectionMatrix();

    tmpPos.set(cfg.pos[0] + driftX, cfg.pos[1] + driftY, cfg.pos[2]);
    tmpLook.set(lookX, lookY, lookZ);
    cam.position.copy(tmpPos);
    cam.lookAt(tmpLook);
    cam.updateMatrixWorld();

    tickCouncilWorld(world, t);
    renderer.render(world.scene, cam);
  }

  function loop(nowMs: number): void {
    if (destroyed) return;
    rafId = requestAnimationFrame(loop);
    if (tabHidden || !isVisible) return;
    if (reducedMotion && renderedOnce) return;
    if (nowMs - lastFrameMs < TARGET_FRAME_MS) return;
    lastFrameMs = nowMs;

    renderFrame(nowMs * 0.001 + 2.4);
    renderedOnce = true;
  }

  const onResize = () => {
    if (!destroyed && reducedMotion) {
      renderFrame(2.4);
    }
  };
  window.addEventListener('resize', onResize);

  rafId = requestAnimationFrame(loop);

  return {
    destroy() {
      destroyed = true;
      cancelAnimationFrame(rafId);
      document.removeEventListener('visibilitychange', onVisibilityChange);
      window.removeEventListener('resize', onResize);
      io?.disconnect();
      world.mats.dispose();
      world.scene.traverse((obj) => {
        if (obj instanceof THREE.Mesh && obj.geometry) {
          obj.geometry.dispose();
        }
      });
      renderer.dispose();
      if (canvas.parentElement === container) {
        container.removeChild(canvas);
      }
    }
  };
}
