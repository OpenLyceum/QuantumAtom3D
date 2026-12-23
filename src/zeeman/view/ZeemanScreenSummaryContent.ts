import { DerivedProperty } from "scenerystack/axon";
import { toFixed } from "scenerystack/dot";
import { StringUtils } from "scenerystack/phetcommon";
import { Utterance } from "scenerystack/utterance-queue";
import { atomicFieldToTesla, wavelengthNmForEnergy } from "../../common/model/AtomicUnits.js";
import { distinctPhotonEnergies } from "../../common/model/angular/ZeemanLevels.js";
import { DisposableScreenSummaryContent } from "../../common/view/DisposableScreenSummaryContent.js";
import { decimalPlacesFor, formatSignificant } from "../../common/view/formatters.js";
import { StringManager } from "../../i18n/StringManager.js";
import { ZEEMAN_SCREEN_SUMMARY_CONTENT_SETTINGS } from "../../QuantumAtom3DConstants.js";
import type { ZeemanModel } from "../model/ZeemanModel.js";
import { formatZeemanState } from "./ZeemanDescriptions.js";
export class ZeemanScreenSummaryContent extends DisposableScreenSummaryContent {
  public constructor(model: ZeemanModel) {
    const s = StringManager.getInstance().getZeemanA11yStrings();
    const detailsProperty = new DerivedProperty(
      [
        model.fieldProperty,
        model.capProperty,
        model.transitionsProperty,
        s.currentDetailsStringProperty,
        model.upperLevelsProperty,
        model.selectedIndexProperty,
        model.modeProperty,
      ],
      (field, cap, transitions, pattern, levels, index, mode) => {
        const selected = levels[index];
        const wavelengths = transitions.map((t) => wavelengthNmForEnergy(t.photonEnergy));
        const minimum = Math.min(...wavelengths);
        const maximum = Math.max(...wavelengths);
        const decimalPlaces = decimalPlacesFor(maximum - minimum);
        return StringUtils.fillIn(pattern, {
          field: formatSignificant(
            atomicFieldToTesla(field),
            ZEEMAN_SCREEN_SUMMARY_CONTENT_SETTINGS.DETAILS_SIGNIFICANT_FIGURES,
          ),
          cap: formatSignificant(
            atomicFieldToTesla(cap),
            ZEEMAN_SCREEN_SUMMARY_CONTENT_SETTINGS.DETAILS_SIGNIFICANT_FIGURES,
          ),
          count: distinctPhotonEnergies(transitions).length,
          minimum: wavelengths.length > 0 ? toFixed(minimum, decimalPlaces) : "—",
          maximum: wavelengths.length > 0 ? toFixed(maximum, decimalPlaces) : "—",
          state: selected
            ? `n = ${selected.n}, ${formatZeemanState(selected, mode)}${mode === "anomalous" ? `, g = ${toFixed(selected.g, ZEEMAN_SCREEN_SUMMARY_CONTENT_SETTINGS.G_FACTOR_DECIMAL_PLACES)}` : ""}`
            : "—",
        });
      },
    );
    super(s.screenSummary, detailsProperty);

    const modeUtterance = new Utterance();
    const onModeChange = (mode: typeof model.modeProperty.value): void => {
      modeUtterance.alert =
        mode === "normal" ? s.responses.modeNormalStringProperty : s.responses.modeAnomalousStringProperty;
      this.addAccessibleContextResponse(modeUtterance);
    };
    model.modeProperty.lazyLink(onModeChange);
    this.disposeEmitter.addListener(() => {
      model.modeProperty.unlink(onModeChange);
    });
  }
}
