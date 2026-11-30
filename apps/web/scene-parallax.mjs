/** Pointer movement affects the artwork and subtle 3D specular depth only. Content stays readable. */
export function startSceneParallax(scene, win = globalThis.window) {
  if (!scene || !win?.matchMedia) return;
  const motion = win.matchMedia('(prefers-reduced-motion: reduce)');
  const pointer = win.matchMedia('(hover: hover) and (pointer: fine)');
  const root = win.document?.documentElement;
  let frame = null;
  let inView = typeof win.IntersectionObserver !== 'function';
  let pageActive = true;
  const visible = () => pageActive && inView && !win.document?.hidden;
  let lastTime = null;
  let targetX = 0;
  let targetY = 0;
  let x = 0;
  let y = 0;

  function apply(nx, ny) {
    scene.style.setProperty('--scene-x', `${(nx * 26).toFixed(2)}px`);
    scene.style.setProperty('--scene-y', `${(ny * 18).toFixed(2)}px`);
    scene.style.setProperty('--scene-rx', `${(-ny * 6).toFixed(2)}deg`);
    scene.style.setProperty('--scene-ry', `${(nx * 8).toFixed(2)}deg`);
    scene.style.setProperty('--scene-light-x', `${((nx + 1) * 50).toFixed(2)}%`);
    scene.style.setProperty('--scene-light-y', `${((ny + 1) * 50).toFixed(2)}%`);
  }

  function render(time) {
    frame = null;
    if (!visible() || motion.matches || !pointer.matches) {
      lastTime = null;
      x = 0;
      y = 0;
      apply(0, 0);
      return;
    }
    const elapsed = lastTime === null ? 1000 / 60 : Math.max(0, time - lastTime);
    lastTime = time;
    const step = 1 - Math.exp(-elapsed / 57);
    x += (targetX - x) * step;
    y += (targetY - y) * step;
    if (Math.abs(targetX - x) < 0.004 && Math.abs(targetY - y) < 0.004) {
      lastTime = null;
      x = targetX;
      y = targetY;
    } else {
      frame = win.requestAnimationFrame(render);
    }
    apply(x, y);
  }

  function schedule() {
    if (visible() && frame === null) frame = win.requestAnimationFrame(render);
  }

  function reset() {
    targetX = 0;
    targetY = 0;
    schedule();
  }

  function suspend() {
    if (frame !== null) win.cancelAnimationFrame?.(frame);
    frame = null;
    lastTime = null;
    targetX = targetY = x = y = 0;
    apply(0, 0);
  }
  const observer = typeof win.IntersectionObserver === 'function' ? new win.IntersectionObserver(entries => {
    const entry = entries.find(item => item.target === scene);
    if (!entry) return;
    inView = entry.isIntersecting === true;
    if (!inView) suspend();
  }) : null;
  observer?.observe(scene);
  win.document?.addEventListener?.('visibilitychange', () => { if (win.document.hidden) suspend(); });
  win.addEventListener('pagehide', () => { pageActive = false; suspend(); observer?.disconnect(); });
  win.addEventListener('pageshow', () => { pageActive = true; if (observer) { inView = false; observer.observe(scene); } });
  win.addEventListener('pointermove', event => {
    if (!visible() || event.pointerType === 'touch' || motion.matches || !pointer.matches) return;
    targetX = Math.max(-1, Math.min(1, 2 * event.clientX / Math.max(win.innerWidth, 1) - 1));
    targetY = Math.max(-1, Math.min(1, 2 * event.clientY / Math.max(win.innerHeight, 1) - 1));
    schedule();
  }, { passive: true });
  root?.addEventListener('pointerleave', reset);
  win.addEventListener('blur', reset);
  motion.addEventListener?.('change', reset);
  pointer.addEventListener?.('change', reset);
}
