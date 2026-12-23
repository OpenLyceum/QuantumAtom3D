import { DerivedProperty, type TReadOnlyProperty } from "scenerystack/axon";
import type { Range } from "scenerystack/dot";
import { roundSymmetric, toFixed } from "scenerystack/dot";
import { HBox, Node, RichText, VBox } from "scenerystack/scenery";
import { PhetFont, ResetAllButton } from "scenerystack/scenery-phet";
import type { ScreenViewOptions } from "scenerystack/sim";
import { AquaRadioButtonGroup, HSlider } from "scenerystack/sun";
import {
  cartesianExpansion,
  cartesianStates,
  oscillatorDegeneracy,
  oscillatorEnergy,
  sphericalStates,
} from "../../common/model/oscillator/OscillatorStates.js";
import { FLAT_RESET_ALL_BUTTON_OPTIONS } from "../../common/QuantumAtom3DButtonOptions.js";
import { QUANTUM_ATOM_3D_SLIDER_OPTIONS } from "../../common/QuantumAtom3DControlOptions.js";
import { angleValueTextOptions, createStateValueTextProperty } from "../../common/view/accessibleValueText.js";
import { createLeftRightSpinner } from "../../common/view/createLeftRightSpinner.js";
import { OrbitalColorControl } from "../../common/view/OrbitalColorControl.js";
import { ResponsiveScreenView } from "../../common/view/ResponsiveScreenView.js";
import { StringManager } from "../../i18n/StringManager.js";
import type { QuantumAtom3DPreferencesModel } from "../../preferences/QuantumAtom3DPreferencesModel.js";
import QuantumAtom3DColors from "../../QuantumAtom3DColors.js";
import type { PhaseColormap } from "../../QuantumAtom3DConstants.js";
import { OSCILLATOR_SCREEN_VIEW_SETTINGS } from "../../QuantumAtom3DConstants.js";
import type { OscillatorModel } from "../model/OscillatorModel.js";
import { BasisOverlapNode } from "./BasisOverlapNode.js";
import { OscillatorScreenSummaryContent } from "./OscillatorScreenSummaryContent.js";
import { OscillatorViewportNode } from "./OscillatorViewportNode.js";
export type OscillatorScreenViewOptions = ScreenViewOptions & {
  preferences?: QuantumAtom3DPreferencesModel;
  phaseColormapProperty: TReadOnlyProperty<PhaseColormap>;
};
export class OscillatorScreenView extends ResponsiveScreenView {
  public readonly viewport: OscillatorViewportNode;
  public constructor(model: OscillatorModel, options: OscillatorScreenViewOptions) {
    super({ ...options, screenSummaryContent: new OscillatorScreenSummaryContent(model) });
    const strings = StringManager.getInstance().getOscillatorStrings();
    const orbital = StringManager.getInstance().getOrbitalStrings();
    const commonA11y = StringManager.getInstance().getCommonA11yStrings();
    const text = (
      value: string | TReadOnlyProperty<string>,
      maxWidth: number = OSCILLATOR_SCREEN_VIEW_SETTINGS.DEFAULT_MAX_WIDTH,
    ) =>
      new RichText(value, {
        font: new PhetFont(OSCILLATOR_SCREEN_VIEW_SETTINGS.TEXT_FONT_SIZE),
        fill: QuantumAtom3DColors.textColorProperty,
        maxWidth,
      });
    const spinner = (
      property: typeof model.shellProperty,
      range: TReadOnlyProperty<Range>,
      name: TReadOnlyProperty<string>,
      spinnerOptions: { offset?: number; valueTextProperty?: TReadOnlyProperty<string> } = {},
    ) => createLeftRightSpinner(property, range, name, { ...spinnerOptions, minBackgroundWidth: 35 });
    this.viewport = new OscillatorViewportNode(
      320,
      model,
      options.phaseColormapProperty,
      options.preferences?.qualityProperty,
    );
    const viewport = this.viewport;
    viewport.left = this.layoutBounds.minX + OSCILLATOR_SCREEN_VIEW_SETTINGS.LEFT_OFFSET;
    viewport.top = this.layoutBounds.minY + OSCILLATOR_SCREEN_VIEW_SETTINGS.TOP_OFFSET;
    const title = text(strings.unitsStringProperty, OSCILLATOR_SCREEN_VIEW_SETTINGS.UNITS_TEXT_MAX_WIDTH);
    title.left = viewport.left;
    title.bottom = viewport.top - OSCILLATOR_SCREEN_VIEW_SETTINGS.BOTTOM_OFFSET;
    const cameraRows = (
      [
        [orbital.volume.yawStringProperty, viewport.camera.yawProperty],
        [orbital.volume.pitchStringProperty, viewport.camera.pitchProperty],
        [orbital.zoomStringProperty, model.zoomProperty],
      ] as const
    ).map(
      ([name, property]) =>
        new HBox({
          spacing: OSCILLATOR_SCREEN_VIEW_SETTINGS.CAMERA_ROWS_SPACING,
          children: [
            text(name, OSCILLATOR_SCREEN_VIEW_SETTINGS.CAMERA_ROWS_MAX_WIDTH),
            new HSlider(property, property.range, {
              ...QUANTUM_ATOM_3D_SLIDER_OPTIONS,
              accessibleName: name,
              keyboardStep: property === model.zoomProperty ? 1 : Math.PI / 36,
              shiftKeyboardStep: property === model.zoomProperty ? 1 : Math.PI / 180,
              pageKeyboardStep: property === model.zoomProperty ? 1 : Math.PI / 6,
              ...(property === model.zoomProperty && { constrainValue: (value: number) => roundSymmetric(value) }),
              ...(property !== model.zoomProperty && angleValueTextOptions(property)),
            }),
          ],
        }),
    );
    const modes = new AquaRadioButtonGroup(
      model.modeProperty,
      (["volume", "isosurface"] as const).map((value) => ({
        value,
        createNode: () => text(orbital.volume[`${value}StringProperty`]),
        options: { accessibleName: orbital.volume[`${value}StringProperty`] },
      })),
      {
        orientation: "horizontal",
        spacing: OSCILLATOR_SCREEN_VIEW_SETTINGS.MODES_SPACING,
        radioButtonOptions: { radius: OSCILLATOR_SCREEN_VIEW_SETTINGS.MODES_RADIUS },
        accessibleName: commonA11y.renderModeStringProperty,
      },
    );
    const below = new VBox({
      align: "left",
      spacing: OSCILLATOR_SCREEN_VIEW_SETTINGS.BELOW_SPACING,
      children: [
        modes,
        new OrbitalColorControl({ sliceColoringProperty: model.coloringProperty }, options.phaseColormapProperty),
        ...cameraRows,
      ],
      left: viewport.left,
      top: viewport.bottom + OSCILLATOR_SCREEN_VIEW_SETTINGS.BELOW_TOP_OFFSET,
    });
    const right = this.layoutBounds.minX + OSCILLATOR_SCREEN_VIEW_SETTINGS.RIGHT_COLUMN_LEFT;
    const bases = new AquaRadioButtonGroup(
      model.basisProperty,
      (["cartesian", "spherical"] as const).map((value) => ({
        value,
        createNode: () => text(strings[`${value}StringProperty`]),
        options: { accessibleName: strings[`${value}StringProperty`] },
      })),
      {
        orientation: "horizontal",
        spacing: OSCILLATOR_SCREEN_VIEW_SETTINGS.BASES_SPACING,
        radioButtonOptions: { radius: OSCILLATOR_SCREEN_VIEW_SETTINGS.BASES_RADIUS },
        accessibleName: StringManager.getInstance().getOscillatorA11yStrings().controls.basisStringProperty,
      },
    );
    const cartLabelProperty = new DerivedProperty(
      [model.shellProperty, model.cartesianIndexProperty],
      (N, index) => `(${(cartesianStates(N)[index] ?? cartesianStates(N)[0])?.join(",")})`,
    );
    const sphereLabelProperty = new DerivedProperty([model.shellProperty, model.sphericalIndexProperty], (N, index) => {
      const s = sphericalStates(N)[index] ?? sphericalStates(N)[0];
      return s ? `(${s.nr},${s.l},${s.m})` : "";
    });
    const countProperty = new DerivedProperty([model.shellProperty], (N) => oscillatorDegeneracy(N));
    const controls = new VBox({
      align: "left",
      spacing: OSCILLATOR_SCREEN_VIEW_SETTINGS.CONTROLS_SPACING,
      children: [
        new HBox({
          spacing: OSCILLATOR_SCREEN_VIEW_SETTINGS.CONTROL_COLUMN_SPACING,
          children: [
            text(strings.shellStringProperty),
            spinner(model.shellProperty, model.shellProperty.rangeProperty, strings.shellStringProperty),
          ],
        }),
        bases,
        new HBox({
          spacing: OSCILLATOR_SCREEN_VIEW_SETTINGS.CONTROLS_ITEM_3_SPACING,
          children: [
            text(strings.cartStateStringProperty),
            spinner(model.cartesianIndexProperty, model.indexRangeProperty, strings.cartStateStringProperty, {
              offset: 1,
              valueTextProperty: createStateValueTextProperty(
                model.cartesianIndexProperty,
                countProperty,
                cartLabelProperty,
              ),
            }),
            text(cartLabelProperty),
          ],
        }),
        new HBox({
          spacing: OSCILLATOR_SCREEN_VIEW_SETTINGS.CONTROLS_ITEM_4_SPACING,
          children: [
            text(strings.sphereStateStringProperty),
            spinner(model.sphericalIndexProperty, model.indexRangeProperty, strings.sphereStateStringProperty, {
              offset: 1,
              valueTextProperty: createStateValueTextProperty(
                model.sphericalIndexProperty,
                countProperty,
                sphereLabelProperty,
              ),
            }),
            text(sphereLabelProperty),
          ],
        }),
      ],
      left: right,
      top: this.layoutBounds.minY + OSCILLATOR_SCREEN_VIEW_SETTINGS.CONTROLS_TOP_OFFSET,
    });
    const energy = text(
      new DerivedProperty(
        [model.shellProperty],
        (N) =>
          `E = ${oscillatorEnergy(N)} ℏω; d<sub>N</sub> = ${oscillatorDegeneracy(N)}; l = ${[...new Set(sphericalStates(N).map((s) => s.l))].join(", ")}`,
      ),
    );
    energy.left = right;
    energy.top = this.layoutBounds.minY + OSCILLATOR_SCREEN_VIEW_SETTINGS.ENERGY_TOP;
    const matrixTitle = text(strings.overlapStringProperty);
    matrixTitle.left = right;
    matrixTitle.top = this.layoutBounds.minY + OSCILLATOR_SCREEN_VIEW_SETTINGS.MATRIX_TITLE_TOP;
    const coefficientProperty = new DerivedProperty(
      [model.shellProperty, model.cartesianIndexProperty, model.sphericalIndexProperty],
      (N, row, column) => {
        const c = cartesianStates(N)[row];
        const s = sphericalStates(N)[column];
        const t =
          c && s
            ? cartesianExpansion(c).find((entry) => entry.n === s.nr && entry.l === s.l && entry.m === s.m)
            : undefined;
        return `⟨${c?.join(",") ?? ""}|${s ? `${s.nr},${s.l},${s.m}` : ""}⟩ = ${toFixed(t?.re ?? 0, OSCILLATOR_SCREEN_VIEW_SETTINGS.COEFFICIENT_DECIMAL_PLACES)} ${-(t?.im ?? 0) < 0 ? "−" : "+"} ${toFixed(Math.abs(t?.im ?? 0), OSCILLATOR_SCREEN_VIEW_SETTINGS.COEFFICIENT_DECIMAL_PLACES)}i`;
      },
    );
    const coefficientLabel = text(coefficientProperty);
    coefficientLabel.left = right;
    coefficientLabel.top = this.layoutBounds.minY + OSCILLATOR_SCREEN_VIEW_SETTINGS.COEFFICIENT_LABEL_TOP;
    const overlap = new BasisOverlapNode(model);
    overlap.left = right;
    overlap.top = this.layoutBounds.minY + OSCILLATOR_SCREEN_VIEW_SETTINGS.OVERLAP_TOP;
    const ladder = text(
      new DerivedProperty(
        [model.shellProperty, strings.comparisonStringProperty],
        (N, caption) =>
          `${caption}<br>${Array.from({ length: 5 }, (_, shell) => `${shell === N ? "▶ " : ""}N=${shell}: ${oscillatorDegeneracy(shell)} / n=${shell + 1}: ${(shell + 1) ** 2}`).join("<br>")}`,
      ),
      OSCILLATOR_SCREEN_VIEW_SETTINGS.LADDER_MAX_WIDTH,
    );
    ladder.left = right + OSCILLATOR_SCREEN_VIEW_SETTINGS.LADDER_LEFT_OFFSET;
    ladder.top = this.layoutBounds.minY + OSCILLATOR_SCREEN_VIEW_SETTINGS.LADDER_TOP;
    ladder.maxWidth = OSCILLATOR_SCREEN_VIEW_SETTINGS.MAX_WIDTH_MAX_WIDTH;
    ladder.lineWrap = OSCILLATOR_SCREEN_VIEW_SETTINGS.LINE_WRAP;
    const note = text(strings.noteStringProperty, OSCILLATOR_SCREEN_VIEW_SETTINGS.NOTE_TEXT_MAX_WIDTH);
    note.left = viewport.left;
    note.bottom = this.layoutBounds.maxY - OSCILLATOR_SCREEN_VIEW_SETTINGS.NOTE_BOTTOM_OFFSET;
    const reset = new ResetAllButton({
      ...FLAT_RESET_ALL_BUTTON_OPTIONS,
      listener: () => {
        model.reset();
        viewport.reset();
      },
      right: this.layoutBounds.maxX - OSCILLATOR_SCREEN_VIEW_SETTINGS.RESET_RIGHT_OFFSET,
      bottom: this.layoutBounds.maxY - OSCILLATOR_SCREEN_VIEW_SETTINGS.RESET_BOTTOM_OFFSET,
    });
    const content = new Node({
      children: [viewport, title, below, controls, energy, matrixTitle, coefficientLabel, overlap, ladder, note, reset],
    });
    this.addChild(content);
    this.pdomPlayAreaNode.pdomOrder = [viewport];
    this.pdomControlAreaNode.pdomOrder = [controls, below, reset];
    this.setResponsiveContent(content, [
      [viewport, title],
      [below],
      [controls, energy],
      [matrixTitle, coefficientLabel, overlap],
      [ladder],
      [note],
      [reset],
    ]);
  }
  public override step(_dt: number): void {
    this.viewport.step();
  }
}
