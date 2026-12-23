/** Fine-structure-only hydrogenic Zeeman model, in Hartree atomic units. Hyperfine and Lamb shifts omitted. */
import { roundSymmetric } from "scenerystack/dot";
import { ZEEMAN_LEVELS_SETTINGS } from "../../../QuantumAtom3DConstants.js";
import { FINE_STRUCTURE_CONSTANT as ALPHA } from "../AtomicUnits.js";
import { hydrogenEnergy } from "../hydrogen/HydrogenExpectations.js";
import { allowedJ } from "./VectorModel.js";

/** Shift coefficients closer than this are equal; distinct ones differ by simple fractions. */
const SHIFT_RESOLUTION: number = ZEEMAN_LEVELS_SETTINGS.SHIFT_RESOLUTION;

export type ZeemanMode = "normal" | "anomalous";
export type ZeemanLevel = {
  readonly n: number;
  readonly l: number;
  readonly j: number;
  readonly m: number;
  readonly g: number;
  readonly zeroEnergy: number;
  readonly energy: number;
};
export type Polarization = "pi" | "sigmaPlus" | "sigmaMinus";
export type ZeemanTransition = {
  readonly upper: ZeemanLevel;
  readonly lower: ZeemanLevel;
  readonly photonEnergy: number;
  readonly polarization: Polarization;
};

/**
 * LS coupling with g_L=1 and g_S=2, excluding the electron anomalous magnetic moment.
 * @internal Exported for unit tests; not part of the application API.
 */
export function landeG(l: number, j: number, s = 0.5): number {
  return 1 + (j * (j + 1) + s * (s + 1) - l * (l + 1)) / (2 * j * (j + 1));
}

/**
 * Dirac-Coulomb binding energy with rest energy removed, evaluated without subtracting nearly equal numbers.
 * @internal Exported for unit tests; not part of the application API.
 */
export function diracEnergy(n: number, j: number, z: number): number {
  const za = z * ALPHA;
  const k = j + 0.5;
  const defect = (za * za) / (k + Math.sqrt(k * k - za * za));
  const x = (za / (n - defect)) ** 2;
  const root = Math.sqrt(1 + x);
  return -x / (ALPHA * ALPHA * root * (1 + root));
}

export function zeemanLevels(n: number, z: number, field: number, mode: ZeemanMode): ZeemanLevel[] {
  const levels: ZeemanLevel[] = [];
  for (let l = 0; l < n; l++) {
    for (const j of mode === "normal" ? [l] : allowedJ(l)) {
      const g = mode === "normal" ? 1 : landeG(l, j);
      const zeroEnergy = mode === "normal" ? hydrogenEnergy(n, z) : diracEnergy(n, j, z);
      for (let m = -j; m <= j; m++) {
        levels.push({ n, l, j, m, g, zeroEnergy, energy: zeroEnergy + (field * g * m) / 2 });
      }
    }
  }
  return levels;
}

function zeemanAllowed(upper: ZeemanLevel, lower: ZeemanLevel, mode: ZeemanMode): boolean {
  return (
    Math.abs(upper.l - lower.l) === 1 &&
    Math.abs(upper.m - lower.m) <= 1 &&
    (mode === "normal" || (Math.abs(upper.j - lower.j) <= 1 && upper.j + lower.j > 0))
  );
}

/** Polarization convention: q = m_upper-m_lower, the emitted photon's angular momentum along +B. */
export function zeemanTransitions(
  upper: readonly ZeemanLevel[],
  lower: readonly ZeemanLevel[],
  mode: ZeemanMode,
  alongField = false,
): ZeemanTransition[] {
  const transitions: ZeemanTransition[] = [];
  for (const a of upper) {
    for (const b of lower) {
      // This screen models optical emission between principal shells, not same-n microwave transitions.
      if (a.n <= b.n || a.energy <= b.energy) {
        continue;
      }
      if (!zeemanAllowed(a, b, mode)) {
        continue;
      }
      const delta = a.m - b.m;
      if (alongField && delta === 0) {
        continue;
      }
      transitions.push({
        upper: a,
        lower: b,
        photonEnergy: a.energy - b.energy,
        polarization: delta === 0 ? "pi" : delta > 0 ? "sigmaPlus" : "sigmaMinus",
      });
    }
  }
  return transitions;
}

/** Cap the largest |g*m| mu_B B at 5% of the smallest nonzero same-(n,l) fine-structure gap. */
export function weakFieldCap(upperN: number, lowerN: number, z: number): number {
  let gap = Infinity;
  let moment = 1;
  for (const n of [upperN, lowerN]) {
    const levels = zeemanLevels(n, z, 0, "anomalous");
    for (const a of levels) {
      moment = Math.max(moment, Math.abs(a.g * a.m));
      for (const b of levels) {
        if (a.l === b.l && a.j !== b.j) {
          gap = Math.min(gap, Math.abs(a.zeroEnergy - b.zeroEnergy));
        }
      }
    }
  }
  return (ZEEMAN_LEVELS_SETTINGS.MAX_FINE_STRUCTURE_FRACTION * gap) / moment;
}

/** Photon energy of the transition's fine-structure line, before the field splits it. */
export function zeroFieldPhotonEnergy(transition: ZeemanTransition): number {
  return transition.upper.zeroEnergy - transition.lower.zeroEnergy;
}

/**
 * One photon energy per spectral position, in increasing order; no oscillator-strength model is implied.
 * Transitions coincide when they share a fine-structure line and a magnetic shift. Comparing the shift's
 * coefficient g_u m_u − g_l m_l, not the energies, keeps the count right however weak the field is.
 */
export function distinctPhotonEnergies(transitions: readonly ZeemanTransition[]): number[] {
  const isSplit = transitions.some(
    ({ upper, lower }) => upper.energy !== upper.zeroEnergy || lower.energy !== lower.zeroEnergy,
  );
  const positions = new Map<string, number>();
  for (const transition of transitions) {
    const { upper, lower, photonEnergy } = transition;
    const shift = isSplit ? roundSymmetric((upper.g * upper.m - lower.g * lower.m) / SHIFT_RESOLUTION) : 0;
    const key = `${zeroFieldPhotonEnergy(transition)},${shift}`;
    if (!positions.has(key)) {
      positions.set(key, photonEnergy);
    }
  }
  return [...positions.values()].sort((a, b) => a - b);
}
