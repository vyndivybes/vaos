/**
 * Shared Spatial Motion Engine (A02)
 * Zero-dependency, GPU-only parallax/tilt, staggered emergence, and tabular number interpolation.
 * Respects prefers-reduced-motion and cleans up all listeners on dispose().
 */

export function prefersReducedMotion(win = globalThis.window) {
  return Boolean(win?.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches);
}

export function animateNumber(element, target, { duration = 420, suffix = '', decimals = 0, formatter = null } = {}) {
  if (!element || !Number.isFinite(target)) return () => {};
  const format = (v) => (formatter ? formatter(v) : `${v.toFixed(decimals)}${suffix}`);
  if (prefersReducedMotion() || typeof requestAnimationFrame !== 'function') {
    element.textContent = format(target);
    return () => {};
  }
  const startVal = Number(element.dataset.spatialValue || 0);
  const startTime = performance.now();
  let raf = 0;
  const tick = (now) => {
    const t = Math.min(1, (now - startTime) / Math.max(1, duration));
    const eased = 1 - Math.pow(1 - t, 3);
    const current = startVal + (target - startVal) * eased;
    element.textContent = format(current);
    if (t < 1) {
      raf = requestAnimationFrame(tick);
    } else {
      element.dataset.spatialValue = String(target);
      element.textContent = format(target);
    }
  };
  raf = requestAnimationFrame(tick);
  return () => {
    if (raf) cancelAnimationFrame(raf);
  };
}

export function mountSpatialParallax(root, { maxTilt = 4, maxShift = 10 } = {}) {
  if (!root || prefersReducedMotion()) return { dispose() {} };
  const targets = [...root.querySelectorAll('[data-spatial-tilt]')];
  let raf = 0;
  let lastEvent = null;

  const paint = () => {
    raf = 0;
    if (!lastEvent) return;
    const rect = root.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const nx = ((lastEvent.clientX - rect.left) / rect.width) * 2 - 1;
    const ny = ((lastEvent.clientY - rect.top) / rect.height) * 2 - 1;
    root.style.setProperty('--light-x', `${((nx + 1) * 50).toFixed(1)}%`);
    root.style.setProperty('--light-y', `${((ny + 1) * 50).toFixed(1)}%`);
    for (const el of targets) {
      const rx = (-ny * maxTilt).toFixed(2);
      const ry = (nx * maxTilt).toFixed(2);
      const tx = (nx * maxShift).toFixed(1);
      const ty = (ny * maxShift).toFixed(1);
      el.style.transform = `perspective(1100px) translate3d(${tx}px, ${ty}px, 0) rotateX(${rx}deg) rotateY(${ry}deg)`;
    }
  };

  const onMove = (event) => {
    if (event.pointerType && event.pointerType !== 'mouse') return;
    lastEvent = event;
    if (!raf) raf = requestAnimationFrame(paint);
  };
  const onLeave = () => {
    lastEvent = null;
    for (const el of targets) {
      el.style.transform = 'perspective(1100px) translate3d(0, 0, 0) rotateX(0deg) rotateY(0deg)';
    }
  };

  root.addEventListener('pointermove', onMove, { passive: true });
  root.addEventListener('pointerleave', onLeave, { passive: true });
  return {
    dispose() {
      if (raf) cancelAnimationFrame(raf);
      root.removeEventListener('pointermove', onMove);
      root.removeEventListener('pointerleave', onLeave);
    },
  };
}
