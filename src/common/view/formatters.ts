import { FORMATTERS_SETTINGS } from "../../QuantumAtom3DConstants.js";
/**
 * formatters.ts
 *
 * Display formatting for model values, which arrive in atomic units. Unit
 * conversion goes through AtomicUnits; this file only chooses how many digits
 * to show.
 */

import { roundSymmetric, toFixed } from "scenerystack/dot";
import type { LengthUnit } from "../../preferences/QuantumAtom3DPreferencesModel.js";
import { atomicTimeToFs, bohrToPm, hartreeToEv } from "../model/AtomicUnits.js";

/** Digits after the point for lengths in a0 and energies in eV. */
const LENGTH_DECIMALS: number = FORMATTERS_SETTINGS.LENGTH_DECIMALS;
const ENERGY_DECIMALS: number = FORMATTERS_SETTINGS.ENERGY_DECIMALS;
const ANGLE_DECIMALS = 1;

/** Typographic minus, so negative readouts line up with the labels' "−". */
const MINUS = "−";

function withMinus(text: string): string {
  return text.startsWith("-") ? `${MINUS}${text.slice(1)}` : text;
}

/** An energy in hartrees, shown in eV (e.g. "−3.401"). */
export function formatEnergyEv(energy: number): string {
  return withMinus(toFixed(hartreeToEv(energy), ENERGY_DECIMALS));
}

/** A length in a0 (e.g. "5.00"). */
export function formatLength(length: number, unit: LengthUnit = "a0", power = 1): string {
  return withMinus(toFixed(length * (unit === "pm" ? bohrToPm(1) ** power : 1), LENGTH_DECIMALS));
}

/** Unit symbol shared by charts, readouts and accessible summaries. */
export function lengthUnitSymbol(unit: LengthUnit): string {
  return unit === "pm" ? "pm" : "a₀";
}

/** `digits` significant figures in plain notation; toPrecision would switch to "1.429e+5". */
export function formatSignificant(value: number, digits: number): string {
  if (value === 0) {
    return "0";
  }
  // Read the exponent after rounding, so 0.99999 has the digits of 1.
  const exponent = Number(value.toExponential(digits - 1).split("e")[1]);
  return toFixed(value, Math.max(0, digits - 1 - exponent));
}

/** Decimal places that keep two values `difference` apart distinct when both are printed. */
export function decimalPlacesFor(difference: number): number {
  const DEFAULT: number = FORMATTERS_SETTINGS.WAVELENGTH_DECIMALS;
  return difference > 0 ? Math.max(DEFAULT, 1 - Math.floor(Math.log10(difference))) : DEFAULT;
}

/** Durations step up through these units, each 1000 times the last. */
const DURATION_UNITS = ["fs", "ps", "ns", "µs", "ms", "s"] as const;

/** A duration in atomic time units, in the SI unit that suits its size (e.g. "142.9 ps"). */
export function formatDuration(time: number): string {
  let value = atomicTimeToFs(time);
  let index = 0;
  while (Math.abs(value) >= 1000 && index < DURATION_UNITS.length - 1) {
    value /= 1000;
    index++;
  }
  return `${formatSignificant(value, FORMATTERS_SETTINGS.DURATION_SIGNIFICANT_FIGURES)} ${DURATION_UNITS[index]}`;
}

/** An angle in radians as a whole number of degrees, for speech. */
export function formatWholeDegrees(angle: number): string {
  return `${roundSymmetric((angle * 180) / Math.PI)}`;
}

/** A list of angles in radians, shown in degrees (e.g. "54.7°, 125.3°"). */
export function formatAngles(angles: readonly number[]): string {
  return angles.map((angle) => `${toFixed((angle * 180) / Math.PI, ANGLE_DECIMALS)}°`).join(", ");
}

/** A magnetic quantum number with an explicit sign ("+2", "0", "−1"). */
export function formatSigned(value: number): string {
  if (value > 0) {
    return `+${value}`;
  }
  return withMinus(`${value}`);
}
