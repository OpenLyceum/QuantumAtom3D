import { describe, expect, it } from "vitest";
import {
  distinctPhotonEnergies,
  weakFieldCap,
  type ZeemanMode,
  type ZeemanTransition,
  zeemanLevels,
  zeemanTransitions,
} from "../../../src/common/model/angular/ZeemanLevels.js";
import { decimalPlacesFor } from "../../../src/common/view/formatters.js";
import {
  createZeemanSpectrumLayout,
  type ZeemanSpectrumLayout,
} from "../../../src/zeeman/view/ZeemanSpectrumLayout.js";

const WIDTH = 500;

function transitionsAt(upper: number, z: number, field: number, mode: ZeemanMode): ZeemanTransition[] {
  return zeemanTransitions(zeemanLevels(upper, z, field, mode), zeemanLevels(upper - 1, z, field, mode), mode);
}

function layoutFor(upper: number, z: number, cap: number, mode: ZeemanMode): ZeemanSpectrumLayout {
  const layout = createZeemanSpectrumLayout(transitionsAt(upper, z, cap, mode), WIDTH);
  if (!layout) {
    throw new Error("expected a layout");
  }
  return layout;
}

describe("Zeeman spectrum layout", () => {
  it("splits every anomalous fine-structure line visibly inside its own panel", () => {
    for (const [upper, panelCount, positionCount] of [
      [3, 5, 44],
      [2, 2, 10],
    ] as const) {
      for (const z of [1, 6]) {
        const cap = weakFieldCap(upper, upper - 1, z);
        const transitions = transitionsAt(upper, z, cap, "anomalous");
        const { panels, magnification, getX } = layoutFor(upper, z, cap, "anomalous");
        expect(panels).toHaveLength(panelCount);
        expect(magnification).toBeGreaterThan(upper === 3 ? 10 : 1);

        const positions = transitions.map(getX);
        for (const { left, right } of panels) {
          const inside = positions.filter((x) => x >= left && x <= right);
          expect(Math.max(...inside) - Math.min(...inside)).toBeGreaterThan(25);
        }
        // Lines at different energies stay at least a pixel apart.
        const distinct = [...new Set(positions.map((x) => x.toPrecision(7)))].map(Number).sort((a, b) => a - b);
        expect(distinctPhotonEnergies(transitions)).toHaveLength(positionCount);
        const gaps = distinct.slice(1).map((x, index) => x - (distinct[index] ?? 0));
        expect(Math.min(...gaps.filter((gap) => gap > 1e-2))).toBeGreaterThan(1);
      }
    }
  });

  it("moves lines in proportion to the field", () => {
    const cap = weakFieldCap(3, 2, 1);
    const { panels, getX } = layoutFor(3, 1, cap, "anomalous");
    const spread = (field: number) => {
      const xs = transitionsAt(3, 1, field, "anomalous").map(getX);
      const inFirst = xs.filter((x) => x <= (panels[0]?.right ?? 0));
      return Math.max(...inFirst) - Math.min(...inFirst);
    };
    expect(spread(0)).toBeCloseTo(0, 6);
    expect(spread(cap / 2) / spread(cap)).toBeCloseTo(0.5, 2);
  });

  it("uses one unmagnified axis for the normal triplet and nothing for an empty list", () => {
    const { panels, magnification } = layoutFor(2, 6, 4e-6, "normal");
    expect(panels).toHaveLength(1);
    expect(panels[0]).toMatchObject({ left: 0, right: WIDTH });
    expect(magnification).toBe(1);
    expect(createZeemanSpectrumLayout([], WIDTH)).toBeNull();
  });

  it("labels neighbouring panels differently", () => {
    for (const z of [1, 6]) {
      const centers = layoutFor(3, z, weakFieldCap(3, 2, z), "anomalous").panels.map((panel) => panel.centerWavelength);
      const smallest = Math.min(...centers.slice(1).map((value, index) => value - (centers[index] ?? 0)));
      const labels = centers.map((value) => value.toFixed(decimalPlacesFor(smallest)));
      expect(new Set(labels).size).toBe(centers.length);
    }
  });
});
