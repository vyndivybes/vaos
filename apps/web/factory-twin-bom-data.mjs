/**
 * Scenario production BOM data (browser-safe, no imports).
 * Extracted verbatim from factory-twin-release-scheduling.mjs so the
 * product-twin page can import it without pulling Node-only modules.
 * factory-twin-release-scheduling.mjs re-exports this exact object.
 * Illustrative scenario BOM; NOT a released engineering BOM;
 * NOT proprietary VYNDI; NOT certified.
 */
export const PRODUCTION_BOM = Object.freeze({
  saleable: 'BICYCLE_SET', scenarioOnly: true, certifiedVyndiBom: false, proprietaryVyndiCad: false,
  requires: Object.freeze([Object.freeze({ partType: 'FRAME', qty: 1 }), Object.freeze({ partType: 'FORK', qty: 1 })]),
  components: Object.freeze(['frame', 'fork', 'wheels', 'drivetrain', 'brakes', 'handlebar', 'stem', 'seat', 'saddle', 'tires', 'tubes', 'fasteners']),
  note: 'illustrative scenario BOM; not a released engineering BOM; not proprietary VYNDI; not certified',
});
