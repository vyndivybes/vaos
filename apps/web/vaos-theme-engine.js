/* VAOS visual preferences. No auth, API, or workforce state is changed here. */
(() => {
  const themes = ['obsidian', 'galactic', 'industrial', 'executive', 'spatial-glass'];
  const labels = {
    obsidian: 'Obsidian Intelligence', galactic: 'Galactic Intelligence',
    industrial: 'Industrial Digital Twin', executive: 'Executive Intelligence',
    'spatial-glass': 'Spatial Glass'
  };
  const root = document.documentElement;
  const systemDark = window.matchMedia?.('(prefers-color-scheme: dark)');
  const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)');
  const store = {
    get(key) { try { return localStorage.getItem(key); } catch { return null; } },
    set(key, value) { try { localStorage.setItem(key, value); } catch { /* private mode */ } }
  };
  const preferred = store.get('vaos-theme');
  let chosen = themes.includes(preferred) ? preferred : 'obsidian';
  let performance = store.get('vaos-performance') === 'low' ? 'low' : 'standard';
  const resolve = () => chosen === 'executive'
    ? (systemDark?.matches ? 'executive-dark' : 'executive-light') : chosen;
  const apply = () => {
    root.dataset.theme = resolve();
    root.dataset.performance = performance;
    root.style.colorScheme = root.dataset.theme === 'executive-light' ? 'light' : 'dark';
    document.querySelectorAll('[data-vaos-theme-select]').forEach(select => { select.value = chosen; });
    document.querySelectorAll('[data-vaos-performance-toggle]').forEach(button => {
      button.setAttribute('aria-pressed', String(performance === 'low'));
      button.textContent = performance === 'low' ? 'Standard effects' : 'Light effects';
    });
  };
  apply();
  systemDark?.addEventListener?.('change', () => { if (chosen === 'executive') apply(); });
  reduced?.addEventListener?.('change', () => { if (reduced.matches) root.dataset.motion = 'reduced'; else delete root.dataset.motion; });
  if (reduced?.matches) root.dataset.motion = 'reduced';
  function mount() {
    if (document.getElementById('vaos-visual-preferences')) return;
    const host = document.createElement('div');
    host.id = 'vaos-visual-preferences';
    host.setAttribute('aria-label', 'Visual preferences');
    const label = document.createElement('label');
    label.htmlFor = 'vaos-theme-select';
    label.textContent = 'Theme';
    const select = document.createElement('select');
    select.id = 'vaos-theme-select';
    select.dataset.vaosThemeSelect = '';
    for (const name of themes) select.add(new Option(labels[name], name));
    select.addEventListener('change', () => {
      chosen = select.value;
      store.set('vaos-theme', chosen);
      apply();
    });
    const button = document.createElement('button');
    button.type = 'button';
    button.dataset.vaosPerformanceToggle = '';
    button.setAttribute('aria-label', 'Toggle lighter visual effects');
    button.addEventListener('click', () => {
      performance = performance === 'low' ? 'standard' : 'low';
      store.set('vaos-performance', performance);
      apply();
    });
    host.append(label, select, button);
    const header = document.querySelector('[data-vaos-header], .cinematic-chrome, .founder-header, header');
    (header || document.body).append(host);
    apply();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mount, { once: true });
  else mount();
})();