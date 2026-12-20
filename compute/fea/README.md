# CalculiX coupon screening

Run from the VAOS host with Node.js. Set `VAOS_CALCULIX_BIN` to the absolute path of the local CalculiX executable, or make `ccx` available on PATH.

```sh
node compute/fea/cli.mjs request.json output-prefix
```

The request has `packet` (a sealed engineering-thread definition), `patchId`, `side` (LEFT or RIGHT), `jobId`, `loadCaseId`, and `outOfPlaneByMaterial`. Each material entry supplies E3, G13 and G23 in MPa, plus dimensionless nu13 and nu23. Set `forceDryRun` to true to emit the input deck and receipt without launching the solver. Use a new output prefix for each run.

The horizontal load case is a static tensile coupon screen. The CAD digest links the run to its source definition. The S8R mesh comes from coupon dimensions and has no spatial correspondence to the CAD. The resulting coupon nodal stresses are available for development review. Babylon receives a product overlay HOLD. Rendering a product contour requires a CAD-mapped stress field and the expected component and FRD digest from a reviewed artifact.

The receipt and raw input and result files are development evidence. Production write, physical release and actuation remain locked.
