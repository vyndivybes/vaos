import { createHash } from 'node:crypto';
import { validateAssemblyReceipt } from './freecad-assembly.mjs';

export const DISPOSITION = Object.freeze({
  PASS_CLEARANCE: 'PASS_CLEARANCE',
  MATING_REVIEW_REQUIRED: 'MATING_REVIEW_REQUIRED',
  BLOCKED_UNSOLVED: 'BLOCKED_UNSOLVED',
});

export const DATUM_STATUS = Object.freeze({
  ALIGNED: 'ALIGNED',
  DATUM_MISALIGNED: 'DATUM_MISALIGNED',
  MISSING_COMPONENT: 'MISSING_COMPONENT',
});

const SCREENING_OVERLAP_TOLERANCE_MM3 = 0.001;
const DEFAULT_DATUM_TOLERANCES = Object.freeze({
  maxLateralOffsetMm: 5.0,
  minSeatpostEngagementMm: 65.0,
  minHeadTubeOverlapMm: 1.0,
});

function invalid(code, status = 422) {
  return Object.assign(new Error(code), { status });
}

function round(value, decimals = 3) {
  const factor = 10 ** decimals;
  return Math.round(value * factor) / factor;
}

function isFiniteNumber(value) {
  return typeof value === 'number' && Number.isFinite(value);
}

function isValidBbox(bbox) {
  return (
    Array.isArray(bbox) &&
    bbox.length === 6 &&
    bbox.every(isFiniteNumber) &&
    bbox[0] <= bbox[3] &&
    bbox[1] <= bbox[4] &&
    bbox[2] <= bbox[5]
  );
}

function bboxOverlap(a, b) {
  const xMin = Math.max(a[0], b[0]);
  const yMin = Math.max(a[1], b[1]);
  const zMin = Math.max(a[2], b[2]);
  const xMax = Math.min(a[3], b[3]);
  const yMax = Math.min(a[4], b[4]);
  const zMax = Math.min(a[5], b[5]);
  const overlapX_mm = Math.max(0, xMax - xMin);
  const overlapY_mm = Math.max(0, yMax - yMin);
  const overlapZ_mm = Math.max(0, zMax - zMin);
  return {
    overlaps3D: overlapX_mm > 0 && overlapY_mm > 0 && overlapZ_mm > 0,
    overlapX_mm: round(overlapX_mm, 3),
    overlapY_mm: round(overlapY_mm, 3),
    overlapZ_mm: round(overlapZ_mm, 3),
    intersectionBbox_mm:
      overlapX_mm > 0 && overlapY_mm > 0 && overlapZ_mm > 0
        ? [round(xMin, 3), round(yMin, 3), round(zMin, 3), round(xMax, 3), round(yMax, 3), round(zMax, 3)]
        : null,
  };
}

function centerAxis(bbox, axisIndex) {
  return (bbox[axisIndex] + bbox[axisIndex + 3]) / 2;
}

function canonicalPairKey(roles) {
  return [...roles].sort().join('::');
}

export function classifyPairDisposition(pair) {
  if (!pair || !Array.isArray(pair.roles) || pair.roles.length !== 2) {
    throw invalid('INTERFERENCE_PAIR_INVALID');
  }
  const [roleA, roleB] = pair.roles;
  if (typeof roleA !== 'string' || !roleA || typeof roleB !== 'string' || !roleB) {
    throw invalid('INTERFERENCE_PAIR_ROLES_INVALID');
  }

  const rawStatus = pair.status;
  const overlap = pair.overlap_volume_mm3;

  if (rawStatus === 'UNSOLVED') {
    return {
      roles: [roleA, roleB],
      screeningStatus: rawStatus,
      disposition: DISPOSITION.BLOCKED_UNSOLVED,
      overlapVolumeMm3: null,
      reviewRequired: true,
      blocked: true,
      reason: 'Boolean interference check was unsolved by native FreeCAD worker.',
    };
  }

  if (rawStatus === 'OVERLAP_REVIEW') {
    if (!isFiniteNumber(overlap) || overlap < 0) {
      return {
        roles: [roleA, roleB],
        screeningStatus: rawStatus,
        disposition: DISPOSITION.BLOCKED_UNSOLVED,
        overlapVolumeMm3: null,
        reviewRequired: true,
        blocked: true,
        reason: 'OVERLAP_REVIEW reported with invalid overlap volume.',
      };
    }
    return {
      roles: [roleA, roleB],
      screeningStatus: rawStatus,
      disposition: DISPOSITION.MATING_REVIEW_REQUIRED,
      overlapVolumeMm3: round(overlap, 6),
      reviewRequired: true,
      blocked: false,
      reason: `Positive geometric overlap detected (${round(overlap, 3)} mm^3); engineering mating review required.`,
    };
  }

  if (
    rawStatus === 'BOUNDING_BOX_SEPARATED_OR_TOUCHING' ||
    rawStatus === 'NO_POSITIVE_VOLUME_ABOVE_SCREENING_TOLERANCE'
  ) {
    if (!isFiniteNumber(overlap) || overlap < 0) {
      return {
        roles: [roleA, roleB],
        screeningStatus: rawStatus,
        disposition: DISPOSITION.BLOCKED_UNSOLVED,
        overlapVolumeMm3: null,
        reviewRequired: true,
        blocked: true,
        reason: 'Clearance screening status paired with non-finite or negative overlap volume.',
      };
    }
    if (overlap > SCREENING_OVERLAP_TOLERANCE_MM3) {
      return {
        roles: [roleA, roleB],
        screeningStatus: rawStatus,
        disposition: DISPOSITION.MATING_REVIEW_REQUIRED,
        overlapVolumeMm3: round(overlap, 6),
        reviewRequired: true,
        blocked: false,
        reason: `Overlap volume (${round(overlap, 3)} mm^3) exceeds screening tolerance despite ${rawStatus}; escalated to MATING_REVIEW_REQUIRED.`,
      };
    }
    return {
      roles: [roleA, roleB],
      screeningStatus: rawStatus,
      disposition: DISPOSITION.PASS_CLEARANCE,
      overlapVolumeMm3: round(overlap, 6),
      reviewRequired: false,
      blocked: false,
      reason: 'No positive overlap above screening tolerance (not a certified production clearance).',
    };
  }

  return {
    roles: [roleA, roleB],
    screeningStatus: typeof rawStatus === 'string' ? rawStatus : 'UNKNOWN',
    disposition: DISPOSITION.BLOCKED_UNSOLVED,
    overlapVolumeMm3: isFiniteNumber(overlap) ? round(overlap, 6) : null,
    reviewRequired: true,
    blocked: true,
    reason: `Unrecognized interference screening status: ${String(rawStatus)}.`,
  };
}

export function evaluateDatumAlignment(components, tolerances = {}) {
  if (!Array.isArray(components)) {
    throw invalid('ASSEMBLY_COMPONENTS_MISSING');
  }
  const limits = {
    maxLateralOffsetMm: isFiniteNumber(tolerances.maxLateralOffsetMm)
      ? tolerances.maxLateralOffsetMm
      : DEFAULT_DATUM_TOLERANCES.maxLateralOffsetMm,
    minSeatpostEngagementMm: isFiniteNumber(tolerances.minSeatpostEngagementMm)
      ? tolerances.minSeatpostEngagementMm
      : DEFAULT_DATUM_TOLERANCES.minSeatpostEngagementMm,
    minHeadTubeOverlapMm: isFiniteNumber(tolerances.minHeadTubeOverlapMm)
      ? tolerances.minHeadTubeOverlapMm
      : DEFAULT_DATUM_TOLERANCES.minHeadTubeOverlapMm,
  };

  const byRole = new Map();
  for (const component of components) {
    if (!component || typeof component.role !== 'string' || !component.role) {
      throw invalid('COMPONENT_ENTRY_INVALID');
    }
    if (!isValidBbox(component.bbox_mm)) {
      throw invalid(`COMPONENT_BBOX_INVALID:${component.role}`);
    }
    byRole.set(component.role, component);
  }

  const frame = byRole.get('frame');
  const fork = byRole.get('fork');
  const seatpost = byRole.get('seatpost');

  const checks = [];

  // 1. Head-tube / steerer axis overlap check (frame <-> fork)
  if (!frame || !fork) {
    checks.push({
      interface: 'head_tube_steerer_axis',
      roles: ['frame', 'fork'],
      status: DATUM_STATUS.MISSING_COMPONENT,
      passed: false,
      reasons: ['Missing frame or fork component bounding box.'],
    });
  } else {
    const overlap = bboxOverlap(frame.bbox_mm, fork.bbox_mm);
    const frameCenterX = centerAxis(frame.bbox_mm, 0);
    const lateralCenterOffsetY_mm = round(
      Math.abs(centerAxis(frame.bbox_mm, 1) - centerAxis(fork.bbox_mm, 1)),
      6,
    );
    const steererStackAboveFrameZ_mm = round(fork.bbox_mm[5] - frame.bbox_mm[5], 3);
    const forwardZone = fork.bbox_mm[3] > frameCenterX;
    const reasons = [];

    if (!overlap.overlaps3D) {
      reasons.push('Frame and fork bounding boxes do not overlap in 3D.');
    }
    if (overlap.overlapX_mm < limits.minHeadTubeOverlapMm) {
      reasons.push(`Head-tube longitudinal X overlap (${overlap.overlapX_mm} mm) below minimum (${limits.minHeadTubeOverlapMm} mm).`);
    }
    if (overlap.overlapZ_mm < limits.minHeadTubeOverlapMm) {
      reasons.push(`Head-tube vertical Z overlap (${overlap.overlapZ_mm} mm) below minimum (${limits.minHeadTubeOverlapMm} mm).`);
    }
    if (lateralCenterOffsetY_mm > limits.maxLateralOffsetMm) {
      reasons.push(`Fork lateral centerline offset (${lateralCenterOffsetY_mm} mm) exceeds limit (${limits.maxLateralOffsetMm} mm).`);
    }
    if (!forwardZone) {
      reasons.push('Fork bounding box is not positioned in the forward (+X) half of the frame.');
    }

    checks.push({
      interface: 'head_tube_steerer_axis',
      roles: ['frame', 'fork'],
      status: reasons.length === 0 ? DATUM_STATUS.ALIGNED : DATUM_STATUS.DATUM_MISALIGNED,
      passed: reasons.length === 0,
      metrics: {
        overlapX_mm: overlap.overlapX_mm,
        overlapY_mm: overlap.overlapY_mm,
        overlapZ_mm: overlap.overlapZ_mm,
        lateralCenterOffsetY_mm,
        steererStackAboveFrameZ_mm,
        intersectionBbox_mm: overlap.intersectionBbox_mm,
      },
      reasons,
    });
  }

  // 2. Seat-tube / seatpost engagement envelope check (frame <-> seatpost)
  if (!frame || !seatpost) {
    checks.push({
      interface: 'seat_tube_seatpost_engagement',
      roles: ['frame', 'seatpost'],
      status: DATUM_STATUS.MISSING_COMPONENT,
      passed: false,
      reasons: ['Missing frame or seatpost component bounding box.'],
    });
  } else {
    const overlap = bboxOverlap(frame.bbox_mm, seatpost.bbox_mm);
    const lateralCenterOffsetY_mm = round(
      Math.abs(centerAxis(frame.bbox_mm, 1) - centerAxis(seatpost.bbox_mm, 1)),
      6,
    );
    const exposedExtensionAboveFrameZ_mm = round(seatpost.bbox_mm[5] - frame.bbox_mm[5], 3);
    const reasons = [];

    if (!overlap.overlaps3D) {
      reasons.push('Frame and seatpost bounding boxes do not overlap in 3D.');
    }
    if (overlap.overlapZ_mm < limits.minSeatpostEngagementMm) {
      reasons.push(
        `Seatpost vertical engagement envelope (${overlap.overlapZ_mm} mm) is below minimum (${limits.minSeatpostEngagementMm} mm).`,
      );
    }
    if (lateralCenterOffsetY_mm > limits.maxLateralOffsetMm) {
      reasons.push(
        `Seatpost lateral centerline offset (${lateralCenterOffsetY_mm} mm) exceeds limit (${limits.maxLateralOffsetMm} mm).`,
      );
    }

    checks.push({
      interface: 'seat_tube_seatpost_engagement',
      roles: ['frame', 'seatpost'],
      status: reasons.length === 0 ? DATUM_STATUS.ALIGNED : DATUM_STATUS.DATUM_MISALIGNED,
      passed: reasons.length === 0,
      metrics: {
        overlapX_mm: overlap.overlapX_mm,
        overlapY_mm: overlap.overlapY_mm,
        engagementZ_mm: overlap.overlapZ_mm,
        lateralCenterOffsetY_mm,
        exposedExtensionAboveFrameZ_mm,
        intersectionBbox_mm: overlap.intersectionBbox_mm,
      },
      reasons,
    });
  }

  return {
    allAligned: checks.every((check) => check.passed),
    tolerances: limits,
    checks,
  };
}

function normalizeBomEntry(entry) {
  if (!entry || typeof entry.role !== 'string' || !entry.role.trim()) {
    throw invalid('BOM_ENTRY_ROLE_INVALID', 400);
  }
  if (!isFiniteNumber(entry.mass_g) || entry.mass_g < 0) {
    throw invalid(`BOM_ENTRY_MASS_INVALID:${entry.role}`, 400);
  }
  const hasCost = entry.unitCostUsd !== undefined && entry.unitCostUsd !== null;
  if (hasCost && (!isFiniteNumber(entry.unitCostUsd) || entry.unitCostUsd < 0)) {
    throw invalid(`BOM_ENTRY_COST_INVALID:${entry.role}`, 400);
  }
  return {
    role: entry.role.trim(),
    partNumber: typeof entry.partNumber === 'string' ? entry.partNumber : null,
    name: typeof entry.name === 'string' ? entry.name : null,
    variant: typeof entry.variant === 'string' ? entry.variant : null,
    material: typeof entry.material === 'string' ? entry.material : null,
    mass_g: round(entry.mass_g, 3),
    unitCostUsd: hasCost ? round(entry.unitCostUsd, 2) : null,
  };
}

function toRoleMap(entries, label) {
  if (!Array.isArray(entries)) {
    throw invalid(`${label}_INVALID`, 400);
  }
  const map = new Map();
  for (const raw of entries) {
    const normalized = normalizeBomEntry(raw);
    if (map.has(normalized.role)) {
      throw invalid(`DUPLICATE_BOM_ROLE:${normalized.role}`, 400);
    }
    map.set(normalized.role, normalized);
  }
  return map;
}

export function computeSwapMassBomDelta(bomSpec) {
  if (!bomSpec || typeof bomSpec !== 'object') {
    throw invalid('BOM_SPEC_INVALID', 400);
  }
  const baselineMap = toRoleMap(bomSpec.baselineComponents, 'BASELINE_BOM');
  let candidateMap;

  if (Array.isArray(bomSpec.candidateComponents)) {
    candidateMap = toRoleMap(bomSpec.candidateComponents, 'CANDIDATE_BOM');
  } else {
    candidateMap = new Map(baselineMap);
    const swaps = Array.isArray(bomSpec.swaps) ? bomSpec.swaps : [];
    const seenSwaps = new Set();
    for (const rawSwap of swaps) {
      const swap = normalizeBomEntry(rawSwap);
      if (seenSwaps.has(swap.role)) {
        throw invalid(`DUPLICATE_SWAP_ROLE:${swap.role}`, 400);
      }
      seenSwaps.add(swap.role);
      candidateMap.set(swap.role, swap);
    }
    if (Array.isArray(bomSpec.removedRoles)) {
      for (const role of bomSpec.removedRoles) {
        if (typeof role === 'string') {
          candidateMap.delete(role.trim());
        }
      }
    }
  }

  const allRoles = [...new Set([...baselineMap.keys(), ...candidateMap.keys()])].sort();
  const changes = [];
  const swappedRoles = [];
  const addedRoles = [];
  const removedRoles = [];

  let baselineTotalMass_g = 0;
  let candidateTotalMass_g = 0;
  let allHaveCost = allRoles.length > 0;
  let baselineTotalCostUsd = 0;
  let candidateTotalCostUsd = 0;

  for (const role of allRoles) {
    const from = baselineMap.get(role) ?? null;
    const to = candidateMap.get(role) ?? null;

    if (from) baselineTotalMass_g += from.mass_g;
    if (to) candidateTotalMass_g += to.mass_g;

    if ((from && from.unitCostUsd === null) || (to && to.unitCostUsd === null)) {
      allHaveCost = false;
    } else {
      if (from) baselineTotalCostUsd += from.unitCostUsd;
      if (to) candidateTotalCostUsd += to.unitCostUsd;
    }

    let changeType = 'UNCHANGED';
    if (!from && to) {
      changeType = 'ADDED';
      addedRoles.push(role);
    } else if (from && !to) {
      changeType = 'REMOVED';
      removedRoles.push(role);
    } else if (
      from &&
      to &&
      (from.partNumber !== to.partNumber ||
        from.variant !== to.variant ||
        from.mass_g !== to.mass_g ||
        from.unitCostUsd !== to.unitCostUsd ||
        from.material !== to.material ||
        from.name !== to.name)
    ) {
      changeType = 'SWAPPED';
      swappedRoles.push(role);
    }

    const massDelta_g = round((to ? to.mass_g : 0) - (from ? from.mass_g : 0), 3);
    const costDeltaUsd =
      (from ? from.unitCostUsd !== null : true) && (to ? to.unitCostUsd !== null : true)
        ? round((to ? to.unitCostUsd : 0) - (from ? from.unitCostUsd : 0), 2)
        : null;

    changes.push({
      role,
      changeType,
      from,
      to,
      massDelta_g,
      costDeltaUsd,
    });
  }

  baselineTotalMass_g = round(baselineTotalMass_g, 3);
  candidateTotalMass_g = round(candidateTotalMass_g, 3);
  const netMassDelta_g = round(candidateTotalMass_g - baselineTotalMass_g, 3);
  const netMassDeltaPct =
    baselineTotalMass_g > 0 ? round((netMassDelta_g / baselineTotalMass_g) * 100, 3) : null;

  const candidateSnapshot = [...candidateMap.values()].sort((a, b) => a.role.localeCompare(b.role));
  const bomFingerprint = createHash('sha256').update(JSON.stringify(candidateSnapshot)).digest('hex');

  return {
    baselineTotalMass_g,
    candidateTotalMass_g,
    netMassDelta_g,
    netMassDeltaPct,
    baselineTotalCostUsd: allHaveCost ? round(baselineTotalCostUsd, 2) : null,
    candidateTotalCostUsd: allHaveCost ? round(candidateTotalCostUsd, 2) : null,
    netCostDeltaUsd: allHaveCost ? round(candidateTotalCostUsd - baselineTotalCostUsd, 2) : null,
    swappedRoles,
    addedRoles,
    removedRoles,
    changes,
    bomFingerprint,
  };
}

export function evaluateComponentMating(receipt, options = {}) {
  const qualification = validateAssemblyReceipt(receipt);
  if (!Array.isArray(receipt.components) || receipt.components.length !== receipt.component_count) {
    throw invalid('ASSEMBLY_COMPONENTS_COUNT_MISMATCH');
  }
  if (!Array.isArray(receipt.interference_screening)) {
    throw invalid('INTERFERENCE_SCREENING_MISSING');
  }

  const pairDispositions = [];
  const seenPairKeys = new Set();

  for (const rawPair of receipt.interference_screening) {
    const evaluated = classifyPairDisposition(rawPair);
    const key = canonicalPairKey(evaluated.roles);
    if (seenPairKeys.has(key)) {
      throw invalid(`DUPLICATE_INTERFERENCE_PAIR:${key}`);
    }
    seenPairKeys.add(key);
    pairDispositions.push(evaluated);
  }

  // Fail closed if any unordered component pair is missing from interference_screening
  const roles = receipt.components.map((c) => c.role);
  for (let i = 0; i < roles.length; i += 1) {
    for (let j = i + 1; j < roles.length; j += 1) {
      const pairRoles = [roles[i], roles[j]];
      const key = canonicalPairKey(pairRoles);
      if (!seenPairKeys.has(key)) {
        pairDispositions.push({
          roles: pairRoles,
          screeningStatus: 'MISSING',
          disposition: DISPOSITION.BLOCKED_UNSOLVED,
          overlapVolumeMm3: null,
          reviewRequired: true,
          blocked: true,
          reason: 'Pair missing from interference_screening receipt; blocked fail-closed.',
        });
      }
    }
  }

  const datumAlignment = evaluateDatumAlignment(receipt.components, options.datumTolerances);
  const bomDelta = options.bom ? computeSwapMassBomDelta(options.bom) : null;

  let passClearance = 0;
  let matingReviewRequired = 0;
  let blockedUnsolved = 0;
  let totalOverlapVolumeMm3 = 0;

  for (const pair of pairDispositions) {
    if (pair.disposition === DISPOSITION.PASS_CLEARANCE) passClearance += 1;
    else if (pair.disposition === DISPOSITION.MATING_REVIEW_REQUIRED) matingReviewRequired += 1;
    else blockedUnsolved += 1;

    if (isFiniteNumber(pair.overlapVolumeMm3)) {
      totalOverlapVolumeMm3 += pair.overlapVolumeMm3;
    }
  }

  let assemblyDisposition = DISPOSITION.PASS_CLEARANCE;
  if (blockedUnsolved > 0) {
    assemblyDisposition = DISPOSITION.BLOCKED_UNSOLVED;
  } else if (matingReviewRequired > 0 || !datumAlignment.allAligned) {
    assemblyDisposition = DISPOSITION.MATING_REVIEW_REQUIRED;
  }

  return {
    status: qualification.status,
    assemblyDisposition,
    // Strict non-overridable governance gates
    productionAuthorized: false,
    clearanceCertified: false,
    clearanceAuthorized: false,
    datumAuthority: qualification.datumAuthority,
    componentCount: receipt.component_count,
    counts: {
      totalPairs: pairDispositions.length,
      passClearance,
      matingReviewRequired,
      blockedUnsolved,
    },
    totalOverlapVolumeMm3: round(totalOverlapVolumeMm3, 6),
    pairDispositions,
    reviewRequiredPairs: pairDispositions
      .filter((p) => p.disposition === DISPOSITION.MATING_REVIEW_REQUIRED)
      .map((p) => p.roles),
    blockedPairs: pairDispositions
      .filter((p) => p.disposition === DISPOSITION.BLOCKED_UNSOLVED)
      .map((p) => p.roles),
    datumAlignment,
    bomDelta,
    engineeringNote:
      receipt.engineering_note ||
      'Pre-aligned input shapes only. Overlap screening and bounding-box datum checks do not certify mounting, fit, clearance, or structural acceptance.',
  };
}
