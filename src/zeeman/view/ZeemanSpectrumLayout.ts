/**
 * ZeemanSpectrumLayout.ts
 *
 * Where each spectral line goes. The magnetic shifts in the weak-field regime are far smaller than
 * the fine-structure gaps, so one wavelength axis cannot show both. Each fine-structure line gets its
 * own panel, centred on its zero-field wavelength, and all panels share one magnified scale. The scale
 * is set by the largest shift at the field cap, so lines visibly move as the field changes.
 */

import { wavelengthNmForEnergy } from "../../common/model/AtomicUnits.js";
import { type ZeemanTransition, zeroFieldPhotonEnergy } from "../../common/model/angular/ZeemanLevels.js";
import { ZEEMAN_SPECTRUM_NODE_SETTINGS } from "../../QuantumAtom3DConstants.js";

const PANEL_GAP: number = ZEEMAN_SPECTRUM_NODE_SETTINGS.PANEL_GAP;
const RANGE_PADDING: number = ZEEMAN_SPECTRUM_NODE_SETTINGS.RANGE_PADDING;

type ZeemanSpectrumPanel = {
  /** Zero-field wavelength at the panel's centre, in nm. */
  readonly centerWavelength: number;
  readonly left: number;
  readonly right: number;
};

export type ZeemanSpectrumLayout = {
  /** One panel per fine-structure line, in order of increasing wavelength. */
  readonly panels: readonly ZeemanSpectrumPanel[];
  /** Offset from a panel's centre to its edge, in nm. */
  readonly halfRange: number;
  /** Panel scale over the scale of a single axis spanning every line. It is 1 for a single panel. */
  readonly magnification: number;
  /** Horizontal position of a transition, in px. */
  readonly getX: (transition: ZeemanTransition) => number;
};

/**
 * Lays out the spectrum in `width` px. `transitionsAtCap` are all transitions at the largest field, or
 * null is returned if there are none.
 */
export function createZeemanSpectrumLayout(
  transitionsAtCap: readonly ZeemanTransition[],
  width: number,
): ZeemanSpectrumLayout | null {
  if (transitionsAtCap.length === 0) {
    return null;
  }
  const offsetOf = (transition: ZeemanTransition): number =>
    wavelengthNmForEnergy(transition.photonEnergy) - wavelengthNmForEnergy(zeroFieldPhotonEnergy(transition));

  // Wavelength falls as photon energy rises.
  const lineEnergies = [...new Set(transitionsAtCap.map(zeroFieldPhotonEnergy))].sort((a, b) => b - a);
  const panelWidth = (width - (lineEnergies.length - 1) * PANEL_GAP) / lineEnergies.length;
  const panels = lineEnergies.map((energy, index) => {
    const left = index * (panelWidth + PANEL_GAP);
    return { centerWavelength: wavelengthNmForEnergy(energy), left, right: left + panelWidth };
  });
  const panelOfEnergy = new Map(lineEnergies.map((energy, index) => [energy, panels[index]]));

  const halfRange = RANGE_PADDING * Math.max(...transitionsAtCap.map((transition) => Math.abs(offsetOf(transition))));
  const scale = panelWidth / (2 * halfRange);
  const wavelengths = transitionsAtCap.map((transition) => wavelengthNmForEnergy(transition.photonEnergy));
  const singleAxisScale = width / (RANGE_PADDING * (Math.max(...wavelengths) - Math.min(...wavelengths)));

  return {
    panels,
    halfRange,
    magnification: panels.length === 1 ? 1 : scale / singleAxisScale,
    getX: (transition) => {
      const panel = panelOfEnergy.get(zeroFieldPhotonEnergy(transition));
      return panel ? (panel.left + panel.right) / 2 + scale * offsetOf(transition) : 0;
    },
  };
}
