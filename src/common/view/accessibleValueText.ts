/**
 * accessibleValueText.ts
 *
 * Options that make a slider or spinner speak a value a listener can use (degrees, a length with its
 * unit, a named quantum state) in place of the raw number its Property holds.
 */

import { DerivedProperty, type TReadOnlyProperty } from "scenerystack/axon";
import { StringUtils } from "scenerystack/phetcommon";
import { StringManager } from "../../i18n/StringManager.js";
import type { LengthUnit } from "../../preferences/QuantumAtom3DPreferencesModel.js";
import { formatLength, formatWholeDegrees, lengthUnitSymbol } from "./formatters.js";

type ValueTextOptions = {
  readonly pdomCreateAriaValueText: () => string;
  readonly pdomDependencies: TReadOnlyProperty<unknown>[];
};

/** Speaks `valueTextProperty`, and speaks it again whenever it changes for any reason. */
export function valueTextOptions(valueTextProperty: TReadOnlyProperty<string>): ValueTextOptions {
  return {
    pdomCreateAriaValueText: () => valueTextProperty.value,
    pdomDependencies: [valueTextProperty],
  };
}

/** Speaks an angle held in radians as whole degrees. */
export function angleValueTextOptions(angleProperty: TReadOnlyProperty<number>): ValueTextOptions {
  const pattern = StringManager.getInstance().getCommonA11yStrings().degreesPatternStringProperty;
  return {
    pdomCreateAriaValueText: () =>
      StringUtils.fillIn(pattern.value, { value: formatWholeDegrees(angleProperty.value) }),
    pdomDependencies: [pattern],
  };
}

/** Speaks a slider's fraction of the view half-width as a length in the display unit. */
export function lengthValueTextOptions(
  fractionProperty: TReadOnlyProperty<number>,
  halfWidthProperty: TReadOnlyProperty<number>,
  unitProperty: TReadOnlyProperty<LengthUnit>,
): ValueTextOptions {
  return {
    pdomCreateAriaValueText: () =>
      `${formatLength(fractionProperty.value * halfWidthProperty.value, unitProperty.value)} ${lengthUnitSymbol(unitProperty.value)}`,
    pdomDependencies: [halfWidthProperty, unitProperty],
  };
}

/** "2 of 9: l = 1, m = -1" for a selector that steps through a list by zero-based index. */
export function createStateValueTextProperty(
  indexProperty: TReadOnlyProperty<number>,
  countProperty: TReadOnlyProperty<number>,
  stateProperty: TReadOnlyProperty<string>,
): TReadOnlyProperty<string> {
  const pattern = StringManager.getInstance().getCommonA11yStrings().stateSelectorPatternStringProperty;
  return new DerivedProperty([indexProperty, countProperty, stateProperty, pattern], (index, count, state, text) =>
    StringUtils.fillIn(text, { index: index + 1, count, state }),
  );
}
