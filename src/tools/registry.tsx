import type { ComponentType } from "react";
import { TenFrameTool } from "./grade1/TenFrameTool";
import { NumberLineTool } from "./grade1/NumberLineTool";
import { PatternTool } from "./grade1/PatternTool";
import { PlaceValueTool } from "./grade2/PlaceValueTool";
import { ClockTool } from "./grade2/ClockTool";
import { AddSubtractTool } from "./grade2/AddSubtractTool";
import { MultiplicationGridTool } from "./grade3/MultiplicationGridTool";
import { FractionStripsTool } from "./grade3/FractionStripsTool";
import { PerimeterAreaTool } from "./grade3/PerimeterAreaTool";
import { FractionCompareTool } from "./grade4/FractionCompareTool";
import { AngleLabTool } from "./grade4/AngleLabTool";
import { BigNumbersTool } from "./grade4/BigNumbersTool";
import { DecimalLabTool } from "./grade5/DecimalLabTool";
import { PercentBarTool } from "./grade5/PercentBarTool";
import { VolumeLabTool } from "./grade5/VolumeLabTool";
import { RatioMixerTool } from "./grade6/RatioMixerTool";
import { BalanceEquationTool } from "./grade6/BalanceEquationTool";
import { ProbabilitySpinnerTool } from "./grade6/ProbabilitySpinnerTool";
import { AbacusTool } from "./shared/AbacusTool";
import { CalculationTool } from "./shared/CalculationTool";
import { CoordinatePlaneTool } from "./shared/CoordinatePlaneTool";
import { GeometryNetsTool } from "./shared/GeometryNetsTool";
import { GridBoardTool } from "./shared/GridBoardTool";
import { PenEraserTool } from "./shared/PenEraserTool";
import { PlaceValueBundlesTool } from "./shared/PlaceValueBundlesTool";
import { PlaceValueSmartTool } from "./shared/PlaceValueSmartTool";
import { RulerProtractorTool } from "./shared/RulerProtractorTool";
import { SymmetryTool } from "./shared/SymmetryTool";

const toolRegistry: Record<string, ComponentType> = {
  "ten-frame": TenFrameTool,
  "number-line": NumberLineTool,
  "shape-pattern": PatternTool,
  "place-value": PlaceValueTool,
  clock: ClockTool,
  "add-subtract": AddSubtractTool,
  "multiplication-grid": MultiplicationGridTool,
  "fraction-strips": FractionStripsTool,
  "perimeter-area": PerimeterAreaTool,
  "fraction-compare": FractionCompareTool,
  "angle-lab": AngleLabTool,
  "big-numbers": BigNumbersTool,
  "decimal-lab": DecimalLabTool,
  "percent-bar": PercentBarTool,
  "volume-lab": VolumeLabTool,
  "ratio-mixer": RatioMixerTool,
  "balance-equation": BalanceEquationTool,
  "probability-spinner": ProbabilitySpinnerTool,
  "pen-eraser": PenEraserTool,
  "number-line-common": NumberLineTool,
  "abacus-common": AbacusTool,
  "place-value-table": PlaceValueTool,
  "place-value-smart": PlaceValueSmartTool,
  "place-value-bundles": PlaceValueBundlesTool,
  "symmetry-lab": SymmetryTool,
  "geometry-shapes": GeometryNetsTool,
  "ruler-protractor": RulerProtractorTool,
  "grid-board": GridBoardTool,
  "fraction-tool": FractionStripsTool,
  "calculation-lab": CalculationTool,
  "clock-class": ClockTool,
  "cube-3d": VolumeLabTool,
  "coordinate-plane": CoordinatePlaneTool,
};

export const getToolComponent = (toolId: string) => toolRegistry[toolId];
