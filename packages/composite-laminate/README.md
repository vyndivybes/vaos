# VAOS Composite Laminate Engine (CLT)

Pure classical lamination theory for plane stress. Deterministic, dependency-free,
SI-internal. No material defaults and no layup defaults: every ply property and
every strength must come from the caller.

## What it does

- Builds symmetric A, B and D matrices from a ply layup.
- Solves the 6x6 CLT system for midplane strain and curvature under N and M loads.
- Recovers strain and stress in every ply.
- Reports a Tsai-Hill first-ply failure index, only when strengths carry a source citation.
- Rejects invalid, non-positive-definite, singular and unsourced inputs instead of guessing.

## What it does not do

- Not a product certification and not a physical validation.
- No transverse shear deformation, no head-to-tail inhomogeneity, no cure shrinkage.
- No FEA. A validated solver and physical tests are still required for release.
- No material property library. The engine ships no properties.

## Usage

```js
import { analyzeLaminate } from './index.mjs';

const result = analyzeLaminate({
  units: { length: 'mm', stress: 'MPa' },
  plies: [
    { E1: 140000, E2: 10000, G12: 7000, nu12: 0.3, thickness: 0.12, angleDeg: 0 },
    { E1: 140000, E2: 10000, G12: 7000, nu12: 0.3, thickness: 0.12, angleDeg: 90 },
  ],
  loads: { Nx: 500, Ny: -100, Nxy: 25, Mx: 0.02, My: -0.01 },
  failure: { criteria: ['tsaiHill'] },
});
```

`units` converts ply properties only. Loads are always N/m and N*m/m.

Result fields include `A`, `B`, `D`, `midplaneStrain`, `curvature`, `plies` with
per-ply strain and stress, `maxFailureIndex`, `firstPly`, and the explicit gates
`physicalReleaseAuthorized`, `productionWriteAuthorized`, `complianceCertified`,
all `false`.

## Tests

```sh
npm run test:composite-laminate
```

18 unit tests cover closed-form isotropic and orthotropic plies, symmetric and
unsymmetric coupling, 180-degree rotation invariance, unit invariance, plane-stress
recovery, Tsai-Hill, positive-definiteness, input rejection, singular-system
rejection, and sub-ply quadrature convergence.

## Evidence

`evidence/run-fixtures.mjs` runs six independent closed-form fixtures and writes
`evidence/p1-composite-fixtures.json`, including the engine SHA-256 and the
release gates.

## Bounds

Analytical aid only. No procurement, no machine actuation, no product safety
certification, no production write.