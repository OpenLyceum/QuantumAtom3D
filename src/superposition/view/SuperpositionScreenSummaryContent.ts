import { DerivedProperty, type TReadOnlyProperty } from "scenerystack/axon";
import { toFixed } from "scenerystack/dot";
import { StringUtils } from "scenerystack/phetcommon";
import { Utterance } from "scenerystack/utterance-queue";
import { atomicTimeToFs } from "../../common/model/AtomicUnits.js";
import { DEFAULT_LENGTH_UNIT_PROPERTY } from "../../common/view/DisplayDefaults.js";
import { DisposableScreenSummaryContent } from "../../common/view/DisposableScreenSummaryContent.js";
import { formatLength, lengthUnitSymbol } from "../../common/view/formatters.js";
import { StringManager } from "../../i18n/StringManager.js";
import type { LengthUnit } from "../../preferences/QuantumAtom3DPreferencesModel.js";
import { SUPERPOSITION_SCREEN_SUMMARY_CONTENT_SETTINGS } from "../../QuantumAtom3DConstants.js";
import type { SuperpositionModel } from "../model/SuperpositionModel.js";

export class SuperpositionScreenSummaryContent extends DisposableScreenSummaryContent {
  public constructor(
    model: SuperpositionModel,
    unitProperty: TReadOnlyProperty<LengthUnit> = DEFAULT_LENGTH_UNIT_PROPERTY,
  ) {
    const strings = StringManager.getInstance().getSuperpositionA11yStrings();
    const detailsProperty = new DerivedProperty(
      [
        model.termsProperty,
        model.timeProperty,
        model.expectationsProperty,
        strings.currentDetailsStringProperty,
        unitProperty,
      ],
      (terms, time, values, pattern, unit) =>
        StringUtils.fillIn(pattern, {
          count: terms.length,
          time: toFixed(atomicTimeToFs(time), SUPERPOSITION_SCREEN_SUMMARY_CONTENT_SETTINGS.DETAILS_DECIMAL_PLACES),
          z: formatLength(values.z, unit),
          r: formatLength(values.r, unit),
          unit: lengthUnitSymbol(unit),
        }),
    );
    super(strings.screenSummary, detailsProperty);

    const stateUtterance = new Utterance();
    const onTermsChange = (terms: typeof model.termsProperty.value): void => {
      stateUtterance.alert = StringUtils.fillIn(strings.responses.stateUpdatedPatternStringProperty.value, {
        count: terms.length,
      });
      this.addAccessibleContextResponse(stateUtterance);
    };
    model.termsProperty.lazyLink(onTermsChange);
    this.disposeEmitter.addListener(() => {
      model.termsProperty.unlink(onTermsChange);
    });
  }
}
