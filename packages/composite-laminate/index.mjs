/**
 * Public entry point for the VAOS composite laminate engine.
 *
 * All outputs are analytical plane-stress CLT results. They are not a
 * certification, not a production release, and not a physical validation.
 */
export {
  analyzeLaminate,
  abdFromPlys,
  normalizeLaminate,
  normalizePly,
  reducedCompliance,
  reducedStiffness,
  transformedStiffness,
  solveClt,
  isPositiveDefinite,
  isSymmetricLayup,
  tsaiHill,
  LaminateError,
} from './laminate.mjs';

export const ENGINE = Object.freeze({
  name: 'vaos-composite-laminate',
  theory: 'classical-lamination-theory-plane-stress',
  version: '1.0.0',
  defaults: 'none',
  certification: false,
});
