import { expect, it } from "vitest";
import { atomicTimeToFs } from "../../../src/common/model/AtomicUnits.js";
import {
  decimalPlacesFor,
  formatDuration,
  formatLength,
  formatSignificant,
  formatWholeDegrees,
} from "../../../src/common/view/formatters.js";

it("converts first and second length moments with the corresponding power of the Bohr radius", () => {
  expect(formatLength(1, "pm")).toBe("52.92");
  expect(formatLength(3, "pm", 2)).toBe("8400.86");
  expect(formatLength(-2, "a0")).toBe("−2.00");
});

it("keeps significant figures in plain notation at any size", () => {
  expect(formatSignificant(0, 4)).toBe("0");
  expect(formatSignificant(0.5, 4)).toBe("0.5000");
  expect(formatSignificant(0.9999999, 4)).toBe("1.000");
  expect(formatSignificant(142900, 4)).toBe("142900");
  expect(formatSignificant(6.443e-7, 4)).toBe("0.0000006443");
});

it("picks the duration unit by magnitude", () => {
  const femtoseconds = (value: number) => formatDuration(value / atomicTimeToFs(1));
  expect(femtoseconds(12.345)).toBe("12.35 fs");
  expect(femtoseconds(1.429e5)).toBe("142.9 ps");
  expect(femtoseconds(1.664e8)).toBe("166.4 ns");
  expect(femtoseconds(1.664e11)).toBe("166.4 µs");
});

it("chooses enough decimals to tell close wavelengths apart", () => {
  const [a, b] = [3.375063, 3.3750642];
  expect(a.toFixed(decimalPlacesFor(b - a))).not.toBe(b.toFixed(decimalPlacesFor(b - a)));
  expect(decimalPlacesFor(0)).toBe(6);
});

it("speaks angles as whole degrees", () => {
  expect(formatWholeDegrees(-Math.PI / 6)).toBe("-30");
});
