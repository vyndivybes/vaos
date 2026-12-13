# VYNDI R56 VAEA Size M v29 engineering review

**Configuration status**  Development review. v28 is the immediate predecessor. This package proposes supersession of earlier R56 development CAD after the recorded acceptance gates are closed. Existing controlled drawings, manuals, and historical evidence remain reference records. Tooling, ply schedule, and production release remain on hold.

## Geometry and interface record

- VEDM-110 Rev 5.4 and VEDM-301 Rev 5.3.9 E-K75 provide the configuration references. The Size M nominal datums are 555 mm stack, 388 mm reach, 72.0° head angle, 73.7° seat angle, 75 mm BB drop, 418 mm chainstay length, 597.06 mm front-center X and 50.5 mm provisional fork offset. The front axle bore and brake drill points were constructed from the preceding CAD datum coordinates. Machined fit is a separate acceptance item.
- The rear frame uses a longer seat tube flare at the top tube and fuller tapered dropped-stay roots, while retaining the VYNDI Aero D socket and wiper. The retained post section is 18.53 × 26.00 mm nominal. Minimum insertion, tool access, clamp retention and the proposed TX25 interface still require verification.
- The front frame uses variable-radius 5 to 7.5 mm head/down-tube coves and receives the new continuous crown-to-blade loft. This approach removes the former splice at the upper blades. The headset split line is an assembly interface. A smooth reflection line and curvature quality still need review in the native CAD.
- Hydraulic hose paths, headset hardware and cockpit derive from v28. Review hose movement, bend radius, egress and serviceability in the prototype. Assembly fit of the front and rear brakes, saddle and derailleurs remains a development item.
- The seatpost change request is still recorded as proposed. The development model represents the Aero D architecture. [ECR-R56-SEATPOST-01](https://docs.google.com/document/d/1uKB4qgbuG24-76xTANIkrXQ7WT30ttZe/edit)

## Engineering workflow

1. **Geometry review.** Open the independent STEP import in FreeCAD. Inspect the top tube and seat tube cove, both stay roots, head and down tube cove and full fork. Compare shaded views with zebra or curvature-comb plots. Check interfaces against the native model and VEDM datums.
2. **Interface review.** Check seatpost insertion and wedge retention, tyre envelope to VEDM dimensions, fork crown and hose steering travel, headset race and preload, axle seating and brake hardware datums. Record differences and resolve mounting fit before adopting a master CAD revision.
3. **Configuration disposition.** Record the ECR decision, geometry review outcome and a new VEDM revision cross-reference. Retain earlier evidence and publish the immutable release package with checksums. Update VAOS and VYNDI OS references only after the package has cleared review.
4. **Laminate definition.** Release tooling surfaces and allowable wall envelopes, material data and load cases. Establish zone and fibre continuity maps, run mesh-converged composite analysis, and verify real-prepreg drape and compaction.
5. **Validation and release.** Confirm prototype fit and physical tests before tooling or production authorization.

```mermaid
flowchart LR
    A[CAD and STEP review] --> B[Interfaces and datum acceptance]
    B --> C[Seatpost ECR disposition]
    C --> D[New controlled CAD and manual addendum]
    D --> E[VAOS, VYNDI OS and Drive references]
    D --> F[Material, laminate and tooling definition]
    F --> G[Composite analysis and physical validation]
```

## Local CAD checks

The measurements below are CAD checks. A clearance value is the minimum surface separation. Zero overlap with zero separation can represent intended face contact.

- The seat-to-top-tube node was reshaped with a longer flare. The trial edge fillet did not produce a valid solid, so a reflection line remains a review item.
- The stock FK75 envelope and newly shaped components are not yet reconciled at every cross-section. Front and rear assembly interfaces remain under development.

| Interface | Minimum separation (mm) | Solid overlap (mm³) |
| --- | ---: | ---: |
| Post / seat socket | 0.448 | 0.000 |
| Wiper / seat socket | 0.050 | 0.000 |
| Rear routed hose / main frame | 0.850 | 0.000 |
| Front routed hose / fork | 0.000 | 0.000 |
| Wheel_Front_DownloadsSTEP / carbon | 17.087 | 0.000 |
| Wheel_Rear_DownloadsSTEP / carbon | 11.558 | 0.000 |
| Crown / frame at -45 degrees | 1.750 | 0.000 |
| Crown / frame at -30 degrees | 1.750 | 0.000 |
| Crown / frame at -15 degrees | 1.750 | 0.000 |
| Crown / frame at +0 degrees | 1.750 | 0.000 |
| Crown / frame at +15 degrees | 1.750 | 0.000 |
| Crown / frame at +30 degrees | 1.750 | 0.000 |
| Crown / frame at +45 degrees | 1.750 | 0.000 |
| ThruAxle_Front_12x100_Threaded_M12x1p5_6mmHex / v29 fork | 0.000 | 89.547 |

The full assembly STEP opened in local FreeCAD 26.3. The main frame failed the native-versus-STEP solid check. A component-only read of the original STEP records confirmed the main-frame shell is invalid and open, while the fork and steerer, Aero D post, and cockpit returned valid solids. The native FreeCAD frame remains a valid solid. The attempted sewing and alternate export did not restore STEP solid closure. Use the FCStd as the review geometry and treat the STEP as an exchange diagnostic.

Component checks from the original exchange data:

- Main frame: invalid open shell, no solid returned.
- fork: 2/2 solids, valid True, volume deviation 0.003476%, centroid shift 0.012306 mm
- post: 1/1 solids, valid True, volume deviation 0.000178%, centroid shift 0.000227 mm
- cockpit: 1/1 solids, valid True, volume deviation 0.001743%, centroid shift 0.001578 mm

