/** Coherent-state mixer, animated 3D view and expectation-value history. */
import { DerivedProperty, type NumberProperty, type TReadOnlyProperty } from "scenerystack/axon";
import { Bounds2, Dimension2, type Range, roundSymmetric, toFixed } from "scenerystack/dot";
import { StringUtils } from "scenerystack/phetcommon";
import { AlignBox, HBox, Node, RichText, Text, VBox } from "scenerystack/scenery";
import { PhetFont, ResetAllButton, TimeControlNode } from "scenerystack/scenery-phet";
import type { ScreenViewOptions } from "scenerystack/sim";
import { AquaRadioButtonGroup, HSlider, NumberSpinner, RectangularPushButton } from "scenerystack/sun";
import { atomicTimeToFs, wavelengthNmForEnergy } from "../../common/model/AtomicUnits.js";
import { SUPERPOSITION_PRESET_IDS } from "../../common/model/orbital/SuperpositionPresets.js";
import {
  FLAT_PANEL_PUSH_BUTTON_OPTIONS,
  FLAT_PLAY_PAUSE_STEP_BUTTON_OPTIONS,
  FLAT_RECTANGULAR_BUTTON_OPTIONS,
  FLAT_RESET_ALL_BUTTON_OPTIONS,
  LIGHT_SURFACE_TEXT_FILL,
} from "../../common/QuantumAtom3DButtonOptions.js";
import { QUANTUM_ATOM_3D_SLIDER_OPTIONS } from "../../common/QuantumAtom3DControlOptions.js";
import { angleValueTextOptions } from "../../common/view/accessibleValueText.js";
import { DEFAULT_LENGTH_UNIT_PROPERTY } from "../../common/view/DisplayDefaults.js";
import { formatLength, lengthUnitSymbol } from "../../common/view/formatters.js";
import { OrbitalColorControl } from "../../common/view/OrbitalColorControl.js";
import { ResponsiveScreenView } from "../../common/view/ResponsiveScreenView.js";
import { StringManager } from "../../i18n/StringManager.js";
import type { QuantumAtom3DPreferencesModel } from "../../preferences/QuantumAtom3DPreferencesModel.js";
import QuantumAtom3DColors from "../../QuantumAtom3DColors.js";
import {
  type PhaseColormap,
  SCREEN_VIEW_MARGIN,
  SUPERPOSITION_SCREEN_VIEW_SETTINGS,
} from "../../QuantumAtom3DConstants.js";
import type { SuperpositionModel } from "../model/SuperpositionModel.js";
import { ExpectationTimeSeriesNode } from "./ExpectationTimeSeriesNode.js";
import { SuperpositionScreenSummaryContent } from "./SuperpositionScreenSummaryContent.js";
import { SuperpositionViewportNode } from "./SuperpositionViewportNode.js";

type Options = ScreenViewOptions & {
  preferences?: QuantumAtom3DPreferencesModel;
  phaseColormapProperty: TReadOnlyProperty<PhaseColormap>;
};
const FONT = new PhetFont(SUPERPOSITION_SCREEN_VIEW_SETTINGS.FONT_SIZE);
const SIZE: number = SUPERPOSITION_SCREEN_VIEW_SETTINGS.SIZE;
export class SuperpositionScreenView extends ResponsiveScreenView {
  public readonly viewport: SuperpositionViewportNode;
  public constructor(model: SuperpositionModel, options: Options) {
    super({
      ...options,
      screenSummaryContent: new SuperpositionScreenSummaryContent(model, options.preferences?.lengthUnitProperty),
    });
    const unitProperty = options.preferences?.lengthUnitProperty ?? DEFAULT_LENGTH_UNIT_PROPERTY;
    const strings = StringManager.getInstance().getSuperpositionStrings();
    const orbital = StringManager.getInstance().getOrbitalStrings();
    const a11y = StringManager.getInstance().getSuperpositionA11yStrings();
    const commonA11y = StringManager.getInstance().getCommonA11yStrings();
    const text = (
      value: string | TReadOnlyProperty<string>,
      maxWidth: number = SUPERPOSITION_SCREEN_VIEW_SETTINGS.DEFAULT_MAX_WIDTH,
    ) => new RichText(value, { font: FONT, fill: QuantumAtom3DColors.textColorProperty, maxWidth });
    const slider = (
      property: NumberProperty,
      name: TReadOnlyProperty<string>,
      width: number = SUPERPOSITION_SCREEN_VIEW_SETTINGS.DEFAULT_WIDTH,
    ) =>
      new HSlider(property, property.range, {
        ...QUANTUM_ATOM_3D_SLIDER_OPTIONS,
        trackSize: new Dimension2(width, SUPERPOSITION_SCREEN_VIEW_SETTINGS.SLIDER_HEIGHT),
        accessibleName: name,
        keyboardStep:
          property === model.zoomProperty || property === model.nuclearChargeProperty
            ? 1
            : property.range.getLength() / 100,
        ...((property === model.zoomProperty || property === model.nuclearChargeProperty) && {
          shiftKeyboardStep: 1,
          pageKeyboardStep: 1,
          constrainValue: (v: number) => roundSymmetric(v),
        }),
        ...((property === viewport.camera.yawProperty || property === viewport.camera.pitchProperty) &&
          angleValueTextOptions(property)),
      });
    this.viewport = new SuperpositionViewportNode(
      SIZE,
      model,
      options.phaseColormapProperty,
      options.preferences?.qualityProperty,
    );
    this.viewport.left = this.layoutBounds.minX + SCREEN_VIEW_MARGIN;
    this.viewport.top = this.layoutBounds.minY + SUPERPOSITION_SCREEN_VIEW_SETTINGS.TOP_OFFSET;
    const viewport = this.viewport;
    const timeTextProperty = new DerivedProperty(
      [model.timeProperty, model.expectationsProperty, strings.timeStringProperty, unitProperty],
      (time, expectation, name, unit) =>
        `${name}: ${toFixed(atomicTimeToFs(time), SUPERPOSITION_SCREEN_VIEW_SETTINGS.TIME_TEXT_DECIMAL_PLACES)} fs   ⟨z⟩ = ${formatLength(expectation.z, unit)} ${lengthUnitSymbol(unit)}   ⟨r⟩ = ${formatLength(expectation.r, unit)} ${lengthUnitSymbol(unit)}`,
    );
    const timeLabel = text(timeTextProperty, SIZE);
    timeLabel.left = viewport.left;
    timeLabel.bottom = viewport.top - SUPERPOSITION_SCREEN_VIEW_SETTINGS.BOTTOM_OFFSET;
    const timeControls = new TimeControlNode(model.timer.isPlayingProperty, {
      playPauseStepButtonOptions: {
        ...FLAT_PLAY_PAUSE_STEP_BUTTON_OPTIONS,
        stepForwardButtonOptions: {
          ...FLAT_PLAY_PAUSE_STEP_BUTTON_OPTIONS.stepForwardButtonOptions,
          listener: () => model.advance(1 / 60),
        },
      },
    });
    const modes = new AquaRadioButtonGroup(
      model.renderModeProperty,
      (["volume", "dots", "isosurface"] as const).map((mode) => ({
        value: mode,
        createNode: () => text(orbital.volume[`${mode}StringProperty`]),
        options: { accessibleName: orbital.volume[`${mode}StringProperty`] },
      })),
      {
        orientation: "horizontal",
        spacing: SUPERPOSITION_SCREEN_VIEW_SETTINGS.MODES_SPACING,
        radioButtonOptions: { radius: SUPERPOSITION_SCREEN_VIEW_SETTINGS.MODES_RADIUS },
        accessibleName: commonA11y.renderModeStringProperty,
      },
    );
    const coloring = new OrbitalColorControl(
      { sliceColoringProperty: model.coloringProperty },
      options.phaseColormapProperty,
    );
    const below = new VBox({
      align: "left",
      spacing: SUPERPOSITION_SCREEN_VIEW_SETTINGS.BELOW_SPACING,
      left: viewport.left,
      top: viewport.bottom + SUPERPOSITION_SCREEN_VIEW_SETTINGS.BELOW_TOP_OFFSET,
      children: [
        new HBox({
          spacing: SUPERPOSITION_SCREEN_VIEW_SETTINGS.BELOW_PANEL_SPACING,
          children: [
            timeControls,
            text(strings.speedStringProperty),
            slider(
              model.speedProperty,
              strings.speedStringProperty,
              SUPERPOSITION_SCREEN_VIEW_SETTINGS.SPEED_SLIDER_WIDTH,
            ),
          ],
        }),
        modes,
        coloring,
        new HBox({
          spacing: SUPERPOSITION_SCREEN_VIEW_SETTINGS.BELOW_ITEM_4_SPACING,
          children: [
            text(orbital.volume.yawStringProperty, SUPERPOSITION_SCREEN_VIEW_SETTINGS.YAW_TEXT_MAX_WIDTH),
            slider(
              viewport.camera.yawProperty,
              orbital.volume.yawStringProperty,
              SUPERPOSITION_SCREEN_VIEW_SETTINGS.YAW_SLIDER_WIDTH,
            ),
            text(orbital.volume.pitchStringProperty, SUPERPOSITION_SCREEN_VIEW_SETTINGS.PITCH_TEXT_MAX_WIDTH),
            slider(
              viewport.camera.pitchProperty,
              orbital.volume.pitchStringProperty,
              SUPERPOSITION_SCREEN_VIEW_SETTINGS.PITCH_SLIDER_WIDTH,
            ),
          ],
        }),
        new HBox({
          spacing: SUPERPOSITION_SCREEN_VIEW_SETTINGS.BELOW_ITEM_5_SPACING,
          children: [
            text(orbital.zoomStringProperty, SUPERPOSITION_SCREEN_VIEW_SETTINGS.ZOOM_TEXT_MAX_WIDTH),
            slider(
              model.zoomProperty,
              orbital.zoomStringProperty,
              SUPERPOSITION_SCREEN_VIEW_SETTINGS.ZOOM_SLIDER_WIDTH,
            ),
            text(orbital.nuclearChargeStringProperty, SUPERPOSITION_SCREEN_VIEW_SETTINGS.NUCLEAR_CHARGE_TEXT_MAX_WIDTH),
            slider(
              model.nuclearChargeProperty,
              orbital.nuclearChargeStringProperty,
              SUPERPOSITION_SCREEN_VIEW_SETTINGS.NUCLEAR_CHARGE_SLIDER_WIDTH,
            ),
          ],
        }),
      ],
    });
    const rightX = viewport.right + SUPERPOSITION_SCREEN_VIEW_SETTINGS.RIGHT_COLUMN_GAP;
    const spinner = (property: NumberProperty, range: TReadOnlyProperty<Range>, name: TReadOnlyProperty<string>) =>
      new NumberSpinner(property, range, {
        arrowsPosition: "leftRight",
        arrowButtonOptions: FLAT_RECTANGULAR_BUTTON_OPTIONS,
        numberDisplayOptions: { textOptions: { font: FONT }, minBackgroundWidth: 20 },
        accessibleName: name,
      });
    const count = new HBox({
      spacing: SUPERPOSITION_SCREEN_VIEW_SETTINGS.COUNT_SPACING,
      children: [
        text(strings.termsStringProperty),
        spinner(model.termCountProperty, model.termCountProperty.rangeProperty, strings.termsStringProperty),
      ],
    });
    const presetButtons = SUPERPOSITION_PRESET_IDS.map(
      (key) =>
        new RectangularPushButton({
          ...FLAT_PANEL_PUSH_BUTTON_OPTIONS,
          content: new Text(strings.presets[`${key}StringProperty`], {
            font: FONT,
            fill: LIGHT_SURFACE_TEXT_FILL,
            maxWidth: SUPERPOSITION_SCREEN_VIEW_SETTINGS.PRESET_BUTTONS_MAX_WIDTH,
          }),
          accessibleName: strings.presets[`${key}StringProperty`],
          listener: () => {
            model.loadPreset(key);
          },
        }),
    );
    const presetBox = new HBox({
      spacing: SUPERPOSITION_SCREEN_VIEW_SETTINGS.PRESET_BOX_SPACING,
      lineSpacing: 8,
      children: presetButtons,
    });
    const presetRow = new Node({ children: [presetBox] });
    this.portraitProperty.link((portrait) => {
      presetBox.wrap = portrait;
      presetBox.preferredWidth = portrait ? 340 : null;
    });
    const rowBox = (children: Node[]) => {
      const box = new HBox({
        wrap: false,
        lineSpacing: 12,
        spacing: SUPERPOSITION_SCREEN_VIEW_SETTINGS.BOX_SPACING,
        children: children.map(
          (child, index) =>
            new AlignBox(child, {
              alignBounds: new Bounds2(
                0,
                0,
                [15, 80, 80, 80, 120, 120][index] ?? 80,
                SUPERPOSITION_SCREEN_VIEW_SETTINGS.BOX_MAX_Y,
              ),
              xAlign: "center",
              yAlign: "center",
            }),
        ),
      });
      this.portraitProperty.link((portrait) => {
        box.wrap = portrait;
        box.preferredWidth = portrait ? 340 : null;
      });
      return new Node({ children: [box] });
    };
    const coefficientSlider = (property: NumberProperty, name: TReadOnlyProperty<string>) =>
      new VBox({
        spacing: 1,
        children: [
          new RichText(name, {
            font: new PhetFont(SUPERPOSITION_SCREEN_VIEW_SETTINGS.COEFFICIENT_SLIDER_FONT_SIZE),
            fill: QuantumAtom3DColors.textColorProperty,
            maxWidth: SUPERPOSITION_SCREEN_VIEW_SETTINGS.COEFFICIENT_SLIDER_MAX_WIDTH,
            visibleProperty: this.portraitProperty,
          }),
          text(
            new DerivedProperty([property], (value) =>
              toFixed(value, SUPERPOSITION_SCREEN_VIEW_SETTINGS.COEFFICIENT_SLIDER_DECIMAL_PLACES),
            ),
          ),
          slider(property, name, SUPERPOSITION_SCREEN_VIEW_SETTINGS.COEFFICIENT_SLIDER_WIDTH),
        ],
      });
    const rows = model.rows.map((row, index) => {
      const name = (label: TReadOnlyProperty<string>) =>
        new DerivedProperty([strings.termStringProperty, label], (term, part) => `${term} ${index + 1}: ${part}`);
      const q = row.quantumNumbers;
      const result = rowBox([
        text(`${index + 1}`),
        spinner(q.nProperty, q.nProperty.rangeProperty, name(orbital.principalStringProperty)),
        spinner(q.lProperty, q.lRangeProperty, name(orbital.orbitalStringProperty)),
        spinner(q.mProperty, q.mRangeProperty, name(orbital.magneticStringProperty)),
        coefficientSlider(row.magnitudeProperty, name(strings.magnitudeStringProperty)),
        coefficientSlider(row.phaseProperty, name(strings.phaseStringProperty)),
      ]);
      model.termCountProperty.link((value) => {
        result.visible = index < value;
      });
      return result;
    });
    const columns = rowBox([
      text(""),
      text(orbital.principalStringProperty),
      text(orbital.orbitalStringProperty),
      text(orbital.magneticStringProperty),
      text(strings.magnitudeStringProperty),
      text(strings.phaseStringProperty),
    ]);
    const mixer = new VBox({
      align: "left",
      spacing: SUPERPOSITION_SCREEN_VIEW_SETTINGS.MIXER_SPACING,
      children: [presetRow, count, columns, ...rows],
      left: rightX,
      top: this.layoutBounds.minY + SUPERPOSITION_SCREEN_VIEW_SETTINGS.MIXER_TOP_OFFSET,
    });
    const statusProperty = new DerivedProperty(
      [
        model.dynamicsProperty,
        strings.emptyStringProperty,
        strings.stationaryStringProperty,
        strings.pairStringProperty,
        strings.allowedStringProperty,
        strings.allowedTransverseStringProperty,
        strings.forbiddenStringProperty,
        strings.zeroMeanZStringProperty,
        strings.otherTermsStringProperty,
        strings.otherTermsBeatStringProperty,
        a11y.pairBeatPatternStringProperty,
      ],
      (
        dynamics,
        empty,
        stationary,
        pair,
        allowed,
        allowedTransverse,
        forbidden,
        zeroMeanZ,
        otherTerms,
        otherTermsBeat,
        spokenPattern,
      ): { visible: string; spoken: string } => {
        if (dynamics.kind === "empty") {
          return { visible: empty, spoken: empty };
        }
        if (dynamics.kind === "stationary") {
          return { visible: stationary, spoken: stationary };
        }
        if (dynamics.kind === "degenerate") {
          return {
            visible: `${pair}: ΔE = 0<br>${otherTermsBeat}`,
            spoken: `${pair}: ΔE = 0. ${otherTermsBeat}`,
          };
        }
        const places = SUPERPOSITION_SCREEN_VIEW_SETTINGS.STATUS_DECIMAL_PLACES;
        const femtoseconds = atomicTimeToFs(dynamics.period);
        const period = toFixed(femtoseconds, places);
        const frequency = toFixed(1 / femtoseconds, places);
        const wavelength = toFixed(wavelengthNmForEnergy(dynamics.energyGap), 1);
        const pairRule =
          dynamics.dipolePolarization === "z"
            ? allowed
            : dynamics.dipolePolarization === "xy"
              ? allowedTransverse
              : forbidden;
        // ⟨z⟩ belongs to the whole state. The pair fixes it only when there are no other terms.
        const isZeroMeanZ = dynamics.dipolePolarization === "xy" && !dynamics.hasOtherTerms;
        const rules = [
          isZeroMeanZ ? `${pairRule}; ${zeroMeanZ}` : pairRule,
          ...(dynamics.hasOtherTerms ? [otherTerms] : []),
        ];
        return {
          visible: [`${pair}: T = ${period} fs, f = ${frequency} PHz, λ = ${wavelength} nm`, ...rules].join("<br>"),
          spoken: [StringUtils.fillIn(spokenPattern, { pair, period, frequency, wavelength }), ...rules].join(". "),
        };
      },
    );
    const statusLabel = text(
      new DerivedProperty([statusProperty], ({ visible }) => visible),
      SUPERPOSITION_SCREEN_VIEW_SETTINGS.STATUS_LABEL_MAX_WIDTH,
    );
    statusLabel.accessibleParagraph = new DerivedProperty([statusProperty], ({ spoken }) => spoken);
    statusLabel.left = rightX;
    statusLabel.top = this.layoutBounds.minY + SUPERPOSITION_SCREEN_VIEW_SETTINGS.STATUS_LABEL_TOP;
    const chart = new ExpectationTimeSeriesNode(
      SUPERPOSITION_SCREEN_VIEW_SETTINGS.CHART_WIDTH,
      SUPERPOSITION_SCREEN_VIEW_SETTINGS.CHART_HEIGHT,
      model,
      unitProperty,
    );
    chart.left = rightX;
    chart.top = this.layoutBounds.minY + SUPERPOSITION_SCREEN_VIEW_SETTINGS.CHART_TOP;
    const normalization = text(
      strings.normalizationStringProperty,
      SUPERPOSITION_SCREEN_VIEW_SETTINGS.NORMALIZATION_TEXT_MAX_WIDTH,
    );
    normalization.left = rightX;
    normalization.top = this.layoutBounds.minY + SUPERPOSITION_SCREEN_VIEW_SETTINGS.NORMALIZATION_TOP;
    const reset = new ResetAllButton({
      ...FLAT_RESET_ALL_BUTTON_OPTIONS,
      listener: () => {
        model.reset();
        viewport.reset();
      },
      right: this.layoutBounds.maxX - SCREEN_VIEW_MARGIN,
      bottom: this.layoutBounds.maxY - SCREEN_VIEW_MARGIN,
    });
    const content = new Node({
      children: [viewport, timeLabel, below, mixer, normalization, statusLabel, chart, reset],
    });
    this.addChild(content);
    this.pdomPlayAreaNode.pdomOrder = [viewport, statusLabel];
    this.pdomControlAreaNode.pdomOrder = [mixer, below, reset];
    this.setResponsiveContent(content, [
      [viewport, timeLabel],
      [below],
      [mixer],
      [normalization],
      [statusLabel],
      [chart],
      [reset],
    ]);
  }
  public override step(_dt: number): void {
    this.viewport.step();
  }
}
