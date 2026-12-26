import test from 'node:test';
import assert from 'node:assert/strict';
import {
  JARVIS_VOICE_UI_TOOLS,
  createVoiceUiController,
} from './jarvis-voice-ui-controller.mjs';

function makeDomFixture(ids) {
  const makeClassList = () => {
    const set = new Set();
    return {
      add: (...cls) => cls.forEach((c) => set.add(c)),
      remove: (...cls) => cls.forEach((c) => set.delete(c)),
      toggle: (c, force) => (force ? set.add(c) : set.delete(c)),
      has: (c) => set.has(c),
    };
  };
  const grid = { classList: makeClassList() };
  const cards = ids.map((id) => ({
    id,
    classList: makeClassList(),
    scrolled: false,
    getAttribute: (name) => (name === 'data-kpi-id' ? id : null),
    scrollIntoView() { this.scrolled = true; },
  }));
  const scrollEvents = [];
  const documentRef = {
    documentElement: { scrollHeight: 3000 },
    querySelector(sel) {
      if (sel === '[data-vaos-kpi-grid]') return grid;
      const m = sel.match(/^\[data-kpi-id="(.+)"\]$/);
      return m ? cards.find((c) => c.id === m[1]) || null : null;
    },
    querySelectorAll(sel) {
      return sel === '[data-kpi-id]' ? cards : [];
    },
  };
  const windowRef = {
    innerHeight: 800,
    matchMedia: () => ({ matches: false }),
    scrollBy: (opts) => scrollEvents.push({ type: 'by', ...opts }),
    scrollTo: (opts) => scrollEvents.push({ type: 'to', ...opts }),
  };
  return { grid, cards, scrollEvents, documentRef, windowRef };
}

test('exposes the 4 allowlisted Gemini Live UI tool declarations', () => {
  const names = JARVIS_VOICE_UI_TOOLS.map((t) => t.name);
  assert.deepEqual(names, ['ui_scroll', 'ui_highlight_kpi', 'ui_focus_kpi', 'ui_drilldown_kpi']);
});

test('ui_scroll scrolls smoothly and rejects unknown directions', () => {
  const dom = makeDomFixture(['dscr', 'oee']);
  const ctrl = createVoiceUiController({ documentRef: dom.documentRef, windowRef: dom.windowRef });
  assert.equal(ctrl.executeToolCall('ui_scroll', { direction: 'page_down' }).ok, true);
  assert.equal(dom.scrollEvents[0].top, 680);
  assert.equal(ctrl.executeToolCall('ui_scroll', { direction: 'top' }).ok, true);
  assert.equal(dom.scrollEvents[1].top, 0);
  assert.equal(ctrl.executeToolCall('ui_scroll', { direction: 'sideways' }).ok, false);
});

test('ui_focus_kpi enlarges target, dims siblings, cycles next, and resets', () => {
  const dom = makeDomFixture(['compositeIndex', 'dscr', 'oee']);
  const ctrl = createVoiceUiController({
    documentRef: dom.documentRef,
    windowRef: dom.windowRef,
    allowedKpiIds: ['compositeIndex', 'dscr', 'oee'],
  });
  const res = ctrl.executeToolCall('ui_focus_kpi', { kpiId: 'dscr', mode: 'enlarge' });
  assert.equal(res.ok, true);
  assert.equal(dom.grid.classList.has('vaos-kpi-spotlight'), true);
  assert.equal(dom.cards[1].classList.has('vaos-kpi-focused'), true);
  assert.equal(dom.cards[0].classList.has('vaos-kpi-dimmed'), true);

  ctrl.executeToolCall('ui_focus_kpi', { mode: 'next' });
  assert.equal(ctrl.getActiveKpiId(), 'oee');

  ctrl.executeToolCall('ui_focus_kpi', { mode: 'reset' });
  assert.equal(ctrl.getActiveKpiId(), null);
  assert.equal(dom.grid.classList.has('vaos-kpi-spotlight'), false);
});

test('ui_drilldown_kpi blocks non-allowlisted KPI IDs and opens valid ones', () => {
  const dom = makeDomFixture(['dscr']);
  const events = [];
  const ctrl = createVoiceUiController({
    documentRef: dom.documentRef,
    windowRef: dom.windowRef,
    allowedKpiIds: ['dscr'],
    onDrilldown: (e) => events.push(e),
  });
  assert.equal(ctrl.executeToolCall('ui_drilldown_kpi', { kpiId: 'hacked', open: true }).ok, false);
  assert.equal(events.length, 0);
  assert.equal(ctrl.executeToolCall('ui_drilldown_kpi', { kpiId: 'dscr', open: true }).ok, true);
  assert.deepEqual(events[0], { kpiId: 'dscr', open: true });
});
