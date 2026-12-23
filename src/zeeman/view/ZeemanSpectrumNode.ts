/** Wavelength positions, without intensities or a line-broadening model. */

import { Multilink, type UnknownMultilink } from "scenerystack/axon";
import { toFixed } from "scenerystack/dot";
import { StringUtils } from "scenerystack/phetcommon";
import { Line, Node, Text } from "scenerystack/scenery";
import { PhetFont } from "scenerystack/scenery-phet";
import { zeemanLevels, zeemanTransitions } from "../../common/model/angular/ZeemanLevels.js";
import { decimalPlacesFor, formatSignificant } from "../../common/view/formatters.js";
import { StringManager } from "../../i18n/StringManager.js";
import QuantumAtom3DColors from "../../QuantumAtom3DColors.js";
import { ZEEMAN_SPECTRUM_NODE_SETTINGS } from "../../QuantumAtom3DConstants.js";
import type { ZeemanModel } from "../model/ZeemanModel.js";
import { polarizationColor } from "./ZeemanDiagramNode.js";
import { createZeemanSpectrumLayout } from "./ZeemanSpectrumLayout.js";

const PM_PER_NM = 1000;

export class ZeemanSpectrumNode extends Node {
  private readonly link: UnknownMultilink;
  public constructor(width: number, model: ZeemanModel) {
    const strings = StringManager.getInstance().getZeemanStrings();
    const layer = new Node();
    super({ children: [layer] });
    this.link = Multilink.multilink(
      [
        model.transitionsProperty,
        model.upperNProperty,
        model.lowerNProperty,
        model.nuclearChargeProperty,
        model.capProperty,
        model.modeProperty,
        strings.spectrumScaleStringProperty,
        strings.spectrumMagnifiedScaleStringProperty,
      ],
      (transitions, upper, lower, z, cap, mode, scalePattern, magnifiedScalePattern) => {
        for (const child of layer.children.slice()) {
          child.disposeSubtree();
        }
        layer.children = [];
        const atCap = zeemanTransitions(zeemanLevels(upper, z, cap, mode), zeemanLevels(lower, z, cap, mode), mode);
        const spectrum = createZeemanSpectrumLayout(atCap, width);
        if (!spectrum) {
          return;
        }
        const { panels, halfRange, magnification, getX } = spectrum;
        const createLabel = (string: string) =>
          new Text(string, {
            font: new PhetFont(ZEEMAN_SPECTRUM_NODE_SETTINGS.LINK_FONT_SIZE),
            fill: QuantumAtom3DColors.textColorProperty,
            maxWidth: width,
          });

        // Enough digits to tell neighbouring panels apart.
        const spacings = panels
          .slice(1)
          .map((panel, index) => panel.centerWavelength - (panels[index]?.centerWavelength ?? 0));
        const decimalPlaces = decimalPlacesFor(spacings.length > 0 ? Math.min(...spacings) : 0);
        for (const { centerWavelength, left, right } of panels) {
          const axisY = ZEEMAN_SPECTRUM_NODE_SETTINGS.LINK_START_Y;
          const centerX = (left + right) / 2;
          layer.addChild(new Line(left, axisY, right, axisY, { stroke: QuantumAtom3DColors.textColorProperty }));
          layer.addChild(
            new Line(centerX, axisY, centerX, axisY + ZEEMAN_SPECTRUM_NODE_SETTINGS.CENTER_TICK_LENGTH, {
              stroke: QuantumAtom3DColors.textColorProperty,
            }),
          );
          const label = createLabel(toFixed(centerWavelength, decimalPlaces));
          label.centerX = centerX;
          label.top = ZEEMAN_SPECTRUM_NODE_SETTINGS.LINK_TOP;
          layer.addChild(label);
        }

        const seen = new Set<string>();
        for (const transition of transitions) {
          const x = getX(transition);
          const row = transition.polarization === "pi" ? 0 : transition.polarization === "sigmaPlus" ? 1 : 2;
          const key = `${row},${toFixed(x, ZEEMAN_SPECTRUM_NODE_SETTINGS.KEY_DECIMAL_PLACES)}`;
          if (seen.has(key)) {
            continue;
          }
          seen.add(key);
          layer.addChild(
            new Line(x, 8 + row * 20, x, 23 + row * 20, {
              stroke: polarizationColor(transition.polarization),
              lineWidth: ZEEMAN_SPECTRUM_NODE_SETTINGS.LINK_LINE_WIDTH,
            }),
          );
        }

        const scaleLabel = createLabel(
          StringUtils.fillIn(panels.length === 1 ? scalePattern : magnifiedScalePattern, {
            range: formatSignificant(
              PM_PER_NM * halfRange,
              ZEEMAN_SPECTRUM_NODE_SETTINGS.SCALE_LABEL_SIGNIFICANT_FIGURES,
            ),
            factor: formatSignificant(magnification, ZEEMAN_SPECTRUM_NODE_SETTINGS.SCALE_LABEL_SIGNIFICANT_FIGURES),
          }),
        );
        scaleLabel.right = width;
        scaleLabel.top = ZEEMAN_SPECTRUM_NODE_SETTINGS.SCALE_LABEL_TOP;
        layer.addChild(scaleLabel);
      },
    );
  }
  public override dispose(): void {
    this.link.dispose();
    for (const child of this.children.slice()) {
      child.disposeSubtree();
    }
    super.dispose();
  }
}
