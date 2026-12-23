import { SUPERPOSITION_NUMERICS } from "../../../QuantumAtom3DConstants.js";
/** Normalized coherent hydrogenic states and their relative dynamical phases. */
import { hydrogenEnergy } from "../hydrogen/HydrogenExpectations.js";
import type { OrbitalTerm } from "./OrbitalTerm.js";

/** Combine duplicate basis states before normalizing; a cancelling state remains empty. */
export function normalizeTerms(input: readonly OrbitalTerm[]): OrbitalTerm[] {
  const combined = new Map<string, OrbitalTerm>();
  for (const term of input) {
    const key = `${term.n},${term.l},${term.m}`;
    const previous = combined.get(key);
    combined.set(key, { ...term, re: term.re + (previous?.re ?? 0), im: term.im + (previous?.im ?? 0) });
  }
  const terms = [...combined.values()].filter(
    (term) => term.re ** 2 + term.im ** 2 > SUPERPOSITION_NUMERICS.MIN_COEFFICIENT_NORM_SQUARED,
  );
  const norm = Math.sqrt(terms.reduce((sum, term) => sum + term.re ** 2 + term.im ** 2, 0));
  return norm > 0 ? terms.map((term) => ({ ...term, re: term.re / norm, im: term.im / norm })) : [];
}

/** Remove the common phase: stationary degenerate hybrids keep a stationary phase-colour map. */
export function evolveTerms(terms: readonly OrbitalTerm[], nuclearCharge: number, time: number): OrbitalTerm[] {
  const reference = terms[0];
  if (!reference) {
    return [];
  }
  const energy = hydrogenEnergy(reference.n, nuclearCharge);
  return terms.map((term) => {
    const phase = -((hydrogenEnergy(term.n, nuclearCharge) - energy) * time) % (2 * Math.PI);
    const c = Math.cos(phase);
    const s = Math.sin(phase);
    return { ...term, re: term.re * c - term.im * s, im: term.re * s + term.im * c };
  });
}

/** Electric dipole polarization between two states: z (π, Δm=0), xy (σ, |Δm|=1), or forbidden. */
type DipolePolarization = "none" | "z" | "xy";

function dipolePolarization(a: OrbitalTerm, b: OrbitalTerm): DipolePolarization {
  if (Math.abs(a.l - b.l) !== 1 || Math.abs(a.m - b.m) > 1) {
    return "none";
  }
  return a.m === b.m ? "z" : "xy";
}

/** Leading-pair beat note: energy gap and Bohr period in Hartree atomic units. */
export type SuperpositionDynamics =
  | { kind: "empty" }
  | { kind: "stationary" }
  /** The leading pair shares one energy, but another term does not, so the density still beats. */
  | { kind: "degenerate" }
  | {
      kind: "beating";
      energyGap: number;
      period: number;
      isDipoleAllowed: boolean;
      dipolePolarization: DipolePolarization;
      /** Whether further terms contribute, so that the pair does not describe the whole state. */
      hasOtherTerms: boolean;
    };

/** Classify the leading coefficient pair for the status readout. */
export function superpositionDynamics(terms: readonly OrbitalTerm[], nuclearCharge: number): SuperpositionDynamics {
  const a = terms[0];
  const b = terms[1];
  if (!a) {
    return { kind: "empty" };
  }
  if (!b || terms.every((term) => term.n === a.n)) {
    return { kind: "stationary" };
  }
  const energyGap = Math.abs(hydrogenEnergy(a.n, nuclearCharge) - hydrogenEnergy(b.n, nuclearCharge));
  if (energyGap === 0) {
    return { kind: "degenerate" };
  }
  const polarization = dipolePolarization(a, b);
  return {
    kind: "beating",
    energyGap,
    period: (2 * Math.PI) / energyGap,
    isDipoleAllowed: polarization !== "none",
    dipolePolarization: polarization,
    hasOtherTerms: terms.length > 2,
  };
}
