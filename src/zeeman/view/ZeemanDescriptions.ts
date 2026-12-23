/** Spoken descriptions of the Zeeman levels and of the transitions the diagram draws. */

import { DerivedProperty, type TReadOnlyProperty } from "scenerystack/axon";
import { StringUtils } from "scenerystack/phetcommon";
import type { ZeemanLevel, ZeemanMode } from "../../common/model/angular/ZeemanLevels.js";
import { StringManager } from "../../i18n/StringManager.js";
import type { ZeemanModel } from "../model/ZeemanModel.js";

/** The quantum numbers that identify a level within its shell; j exists only with spin. */
export function formatZeemanState({ l, j, m }: ZeemanLevel, mode: ZeemanMode): string {
  return mode === "anomalous" ? `l = ${l}, j = ${j}, m = ${m}` : `l = ${l}, m = ${m}`;
}

/** Lists the polarization and lower level of each visible transition from the selected level. */
export function createTransitionsDescriptionProperty(model: ZeemanModel): TReadOnlyProperty<string> {
  const strings = StringManager.getInstance().getZeemanA11yStrings().transitions;
  return new DerivedProperty(
    [
      model.transitionsProperty,
      model.selectedLevelProperty,
      model.modeProperty,
      strings.listPatternStringProperty,
      strings.itemPatternStringProperty,
      strings.noneStringProperty,
      strings.piStringProperty,
      strings.sigmaPlusStringProperty,
      strings.sigmaMinusStringProperty,
    ],
    (transitions, selected, mode, listPattern, itemPattern, none, pi, sigmaPlus, sigmaMinus) => {
      const names = { pi, sigmaPlus, sigmaMinus };
      const items = transitions
        .filter((transition) => transition.upper === selected)
        .map(({ polarization, lower }) =>
          StringUtils.fillIn(itemPattern, {
            polarization: names[polarization],
            state: formatZeemanState(lower, mode),
          }),
        );
      return items.length > 0 ? StringUtils.fillIn(listPattern, { transitions: items.join("; ") }) : none;
    },
  );
}
