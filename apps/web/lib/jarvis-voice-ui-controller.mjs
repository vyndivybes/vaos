/**
 * VAOS V9 — Jarvis Voice UI Controller (Client-Side Presentation Only)
 *
 * Executes allowlisted Gemini Live UI tool calls inside the browser DOM:
 * - ui_scroll: scroll up/down/page/top/bottom
 * - ui_highlight_kpi: scroll card into view + highlight ring
 * - ui_focus_kpi: enlarge target KPI card + auto-reflow sibling grid (or reset)
 * - ui_drilldown_kpi: open/close detail drawer for an allowlisted KPI
 *
 * Zero backend writes, zero arbitrary CSS selectors, zero innerHTML.
 * Respects prefers-reduced-motion.
 */

export const DEFAULT_KPI_IDS = Object.freeze([
  'compositeIndex',
  'dscr',
  'icr',
  'ltvCac',
  'capTable',
  'oee',
  'roce',
  'cma5y',
  'programSchedule',
]);

export const JARVIS_VOICE_UI_TOOLS = Object.freeze([
  {
    name: 'ui_scroll',
    description: 'Scroll the active VAOS dashboard view smoothly.',
    parameters: {
      type: 'object',
      properties: {
        direction: {
          type: 'string',
          enum: ['down', 'up', 'page_down', 'page_up', 'top', 'bottom'],
        },
      },
      required: ['direction'],
    },
  },
  {
    name: 'ui_highlight_kpi',
    description: 'Scroll an allowlisted KPI card into view and highlight it.',
    parameters: {
      type: 'object',
      properties: {
        kpiId: { type: 'string' },
      },
      required: ['kpiId'],
    },
  },
  {
    name: 'ui_focus_kpi',
    description: 'Enlarge an allowlisted KPI card and auto-reflow the rest of the grid, or reset the view.',
    parameters: {
      type: 'object',
      properties: {
        kpiId: { type: 'string' },
        mode: { type: 'string', enum: ['enlarge', 'reset', 'next', 'previous'] },
      },
      required: ['mode'],
    },
  },
  {
    name: 'ui_drilldown_kpi',
    description: 'Open or close the detail drill-down panel for an allowlisted KPI.',
    parameters: {
      type: 'object',
      properties: {
        kpiId: { type: 'string' },
        open: { type: 'boolean' },
      },
      required: ['open'],
    },
  },
]);

export function createVoiceUiController({
  documentRef = typeof document !== 'undefined' ? document : null,
  windowRef = typeof window !== 'undefined' ? window : null,
  allowedKpiIds = DEFAULT_KPI_IDS,
  gridSelector = '[data-vaos-kpi-grid]',
  onFocusChange = null,
  onDrilldown = null,
} = {}) {
  const allowSet = new Set(allowedKpiIds);
  const orderedIds = [...allowedKpiIds];
  let activeKpiId = null;

  const scrollBehavior = () => {
    try {
      return windowRef?.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches
        ? 'auto'
        : 'smooth';
    } catch {
      return 'auto';
    }
  };

  const getGrid = () => documentRef?.querySelector?.(gridSelector) || null;
  const getCard = (kpiId) => {
    if (!allowSet.has(kpiId) || !documentRef?.querySelector) return null;
    return documentRef.querySelector(`[data-kpi-id="${kpiId}"]`);
  };
  const getAllCards = () => {
    if (!documentRef?.querySelectorAll) return [];
    return [...documentRef.querySelectorAll('[data-kpi-id]')];
  };

  function clearFocus() {
    activeKpiId = null;
    const grid = getGrid();
    grid?.classList?.remove?.('vaos-kpi-spotlight');
    for (const card of getAllCards()) {
      card.classList?.remove?.('vaos-kpi-focused', 'vaos-kpi-dimmed', 'vaos-kpi-highlight');
    }
    onFocusChange?.(null);
  }

  function applyFocus(kpiId, { enlarge = false } = {}) {
    if (!allowSet.has(kpiId)) {
      return { ok: false, error: 'KPI_ID_NOT_ALLOWED', kpiId };
    }
    const target = getCard(kpiId);
    const grid = getGrid();
    activeKpiId = kpiId;

    const run = () => {
      if (grid && enlarge) grid.classList?.add?.('vaos-kpi-spotlight');
      for (const card of getAllCards()) {
        const isTarget = card.getAttribute?.('data-kpi-id') === kpiId;
        card.classList?.toggle?.('vaos-kpi-highlight', isTarget);
        if (enlarge) {
          card.classList?.toggle?.('vaos-kpi-focused', isTarget);
          card.classList?.toggle?.('vaos-kpi-dimmed', !isTarget);
        }
      }
      target?.scrollIntoView?.({ behavior: scrollBehavior(), block: 'center' });
    };

    if (typeof documentRef?.startViewTransition === 'function') {
      documentRef.startViewTransition(run);
    } else {
      run();
    }

    onFocusChange?.(kpiId);
    return { ok: true, activeKpiId: kpiId, enlarged: enlarge };
  }

  function executeToolCall(name, args = {}) {
    if (name === 'ui_scroll') {
      const dir = String(args.direction || '');
      const h = Number(windowRef?.innerHeight || 800);
      const behavior = scrollBehavior();
      if (dir === 'down') windowRef?.scrollBy?.({ top: Math.round(h * 0.45), behavior });
      else if (dir === 'up') windowRef?.scrollBy?.({ top: -Math.round(h * 0.45), behavior });
      else if (dir === 'page_down') windowRef?.scrollBy?.({ top: Math.round(h * 0.85), behavior });
      else if (dir === 'page_up') windowRef?.scrollBy?.({ top: -Math.round(h * 0.85), behavior });
      else if (dir === 'top') windowRef?.scrollTo?.({ top: 0, behavior });
      else if (dir === 'bottom') {
        const max = Number(documentRef?.documentElement?.scrollHeight || h * 4);
        windowRef?.scrollTo?.({ top: max, behavior });
      } else {
        return { ok: false, error: 'INVALID_SCROLL_DIRECTION', direction: dir };
      }
      return { ok: true, action: 'ui_scroll', direction: dir };
    }

    if (name === 'ui_highlight_kpi') {
      return applyFocus(String(args.kpiId || ''), { enlarge: false });
    }

    if (name === 'ui_focus_kpi') {
      const mode = String(args.mode || 'enlarge');
      if (mode === 'reset') {
        clearFocus();
        return { ok: true, action: 'ui_focus_kpi', mode: 'reset', activeKpiId: null };
      }
      if (mode === 'next' || mode === 'previous') {
        const idx = activeKpiId ? orderedIds.indexOf(activeKpiId) : -1;
        const nextIdx = mode === 'next'
          ? (idx + 1) % orderedIds.length
          : (idx <= 0 ? orderedIds.length - 1 : idx - 1);
        return applyFocus(orderedIds[nextIdx], { enlarge: true });
      }
      if (mode === 'enlarge') {
        return applyFocus(String(args.kpiId || ''), { enlarge: true });
      }
      return { ok: false, error: 'INVALID_FOCUS_MODE', mode };
    }

    if (name === 'ui_drilldown_kpi') {
      const open = Boolean(args.open);
      if (!open) {
        onDrilldown?.({ kpiId: activeKpiId, open: false });
        return { ok: true, action: 'ui_drilldown_kpi', open: false };
      }
      const kpiId = String(args.kpiId || activeKpiId || '');
      if (!allowSet.has(kpiId)) {
        return { ok: false, error: 'KPI_ID_NOT_ALLOWED', kpiId };
      }
      applyFocus(kpiId, { enlarge: true });
      onDrilldown?.({ kpiId, open: true });
      return { ok: true, action: 'ui_drilldown_kpi', kpiId, open: true };
    }

    return { ok: false, error: 'UNKNOWN_UI_TOOL', name };
  }

  return {
    executeToolCall,
    clearFocus,
    getActiveKpiId: () => activeKpiId,
    tools: JARVIS_VOICE_UI_TOOLS,
  };
}
