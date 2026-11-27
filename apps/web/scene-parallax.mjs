/** Pointer movement affects the artwork and subtle 3D specular depth only. Content stays readable. */
export function startSceneParallax(scene, win = globalThis.window) {
  if (!win?.matchMedia) return;
  const motion = win.matchMedia('(prefers-reduced-motion: reduce)');
  const pointer = win.matchMedia('(hover: hover) and (pointer: fine)');
  const root = win.document?.documentElement;
  let frame = null;
  let targetX = 0;
  let targetY = 0;
  let x = 0;
  let y = 0;

  function apply(nx, ny) {
    const px = `${(50 + nx * 35).toFixed(1)}%`;
    const py = `${(50 + ny * 35).toFixed(1)}%`;
    if (root) {
      root.style.setProperty('--scene-px', px);
      root.style.setProperty('--scene-py', py);
      root.style.setProperty('--scene-rx', `${(-ny * 4).toFixed(2)}deg`);
      root.style.setProperty('--scene-ry', `${(nx * 5).toFixed(2)}deg`);
    }
    if (scene) {
      scene.style.setProperty('--scene-x', `${(nx * 26).toFixed(2)}px`);
      scene.style.setProperty('--scene-y', `${(ny * 18).toFixed(2)}px`);
      scene.style.setProperty('--scene-rx', `${(-ny * 6).toFixed(2)}deg`);
      scene.style.setProperty('--scene-ry', `${(nx * 8).toFixed(2)}deg`);
      scene.style.setProperty('--scene-px', px);
      scene.style.setProperty('--scene-py', py);
    }
  }

  function render() {
    frame = null;
    if (motion.matches || !pointer.matches) {
      x = 0;
      y = 0;
      apply(0, 0);
      return;
    }
    x += (targetX - x) * 0.22;
    y += (targetY - y) * 0.22;
    if (Math.abs(targetX - x) < 0.004 && Math.abs(targetY - y) < 0.004) {
      x = targetX;
      y = targetY;
    } else {
      frame = win.requestAnimationFrame(render);
    }
    apply(x, y);
  }

  function schedule() {
    if (frame === null) frame = win.requestAnimationFrame(render);
  }

  function reset() {
    targetX = 0;
    targetY = 0;
    schedule();
  }

  win.addEventListener('pointermove', event => {
    if (event.pointerType === 'touch' || motion.matches || !pointer.matches) return;
    targetX = Math.max(-1, Math.min(1, 2 * event.clientX / Math.max(win.innerWidth, 1) - 1));
    targetY = Math.max(-1, Math.min(1, 2 * event.clientY / Math.max(win.innerHeight, 1) - 1));
    schedule();
  }, { passive: true });
  root?.addEventListener('pointerleave', reset);
  win.addEventListener('blur', reset);
  motion.addEventListener?.('change', reset);
  pointer.addEventListener?.('change', reset);
}
