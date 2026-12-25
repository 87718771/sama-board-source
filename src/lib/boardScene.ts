import type { BoardImageState } from '../components/BoardImage';
import type { BoardInstrumentState } from '../components/BoardInstrument';

export type BoardScene = {
  version: 1;
  drawing: string;
  images: BoardImageState[];
  instruments: BoardInstrumentState[];
};

const object = (value: unknown): value is Record<string, unknown> => !!value && typeof value === 'object' && !Array.isArray(value);
const finite = (value: unknown): value is number => typeof value === 'number' && Number.isFinite(value);
const id = (value: unknown) => typeof value === 'string' && value.length > 0 && value.length < 200;
const kinds = ['ruler', 'rulerCm', 'rulerMm', 'protractor', 'triangle', 'triangle3060', 'compass', 'numberLine', 'pattern', 'shapes', 'cube', 'cuisenaire', 'placeValue', 'text', 'division', 'clock', 'fraction', 'fractionCalculator'];
const precisionRulers = new Set(['rulerCm', 'rulerMm']);

function validRulerState(tool: Record<string, unknown>) {
  const isPrecisionRuler = precisionRulers.has(String(tool.kind));
  const fields = ['rulerCalibrationScale', 'rulerCalibrationWidth', 'rulerCalibrationHeight', 'rulerCalibrationMeasuredMm', 'rulerCalibrationOrientation'];
  const hasCalibration = fields.some((field) => tool[field] !== undefined);
  if (!isPrecisionRuler) return fields.every((field) => tool[field] === undefined) && tool.rulerOrientation === undefined && tool.rulerLocked === undefined && tool.rulerVisible === undefined;
  if (tool.rulerOrientation !== undefined && tool.rulerOrientation !== 'horizontal' && tool.rulerOrientation !== 'vertical') return false;
  if (tool.rulerLocked !== undefined && typeof tool.rulerLocked !== 'boolean') return false;
  if (tool.rulerVisible !== undefined && typeof tool.rulerVisible !== 'boolean') return false;
  if (!hasCalibration) return true;
  return fields.every((field) => tool[field] !== undefined)
    && finite(tool.rulerCalibrationScale) && tool.rulerCalibrationScale >= .55 && tool.rulerCalibrationScale <= 3.25
    && finite(tool.rulerCalibrationWidth) && tool.rulerCalibrationWidth >= 1 && tool.rulerCalibrationWidth <= 100000
    && finite(tool.rulerCalibrationHeight) && tool.rulerCalibrationHeight >= 1 && tool.rulerCalibrationHeight <= 100000
    && finite(tool.rulerCalibrationMeasuredMm) && tool.rulerCalibrationMeasuredMm >= 10 && tool.rulerCalibrationMeasuredMm <= 1000
    && (tool.rulerCalibrationOrientation === 'horizontal' || tool.rulerCalibrationOrientation === 'vertical');
}

/** Accept only the versioned local scene format, not arbitrary JSON files. */
export function isBoardScene(value: unknown): value is BoardScene {
  if (!object(value) || value.version !== 1 || typeof value.drawing !== 'string' || !value.drawing.startsWith('data:image/png;base64,')) return false;
  if (!Array.isArray(value.images) || value.images.length > 100 || !Array.isArray(value.instruments) || value.instruments.length > 100) return false;
  if (!value.images.every(image => object(image) && id(image.id) && typeof image.src === 'string' && /^data:image\/(png|jpeg|webp);base64,/.test(image.src)
    && [image.x, image.y, image.width, image.height].every(finite) && Number(image.width) > 0 && Number(image.height) > 0
    && (image.aspectRatio === undefined || (finite(image.aspectRatio) && image.aspectRatio > 0)))) return false;
  return value.instruments.every(tool => object(tool) && id(tool.id) && typeof tool.kind === 'string' && kinds.includes(tool.kind)
    && [tool.x, tool.y, tool.scale, tool.rotation].every(finite) && Number(tool.scale) > 0
    && validRulerState(tool)
    && (tool.cuisenaireBlocks === undefined || (Array.isArray(tool.cuisenaireBlocks) && tool.cuisenaireBlocks.length <= 2000 && tool.cuisenaireBlocks.every(block => [1, 10, 100, 1000].includes(block))))
    && (tool.text === undefined || (typeof tool.text === 'string' && tool.text.length <= 5000))
    && (tool.fontSize === undefined || (finite(tool.fontSize) && tool.fontSize >= 12 && tool.fontSize <= 96))
    && (tool.divisionDividend === undefined || (typeof tool.divisionDividend === 'string' && tool.divisionDividend.length <= 100))
    && (tool.divisionDivisor === undefined || (typeof tool.divisionDivisor === 'string' && tool.divisionDivisor.length <= 100))
    && (tool.divisionNotes === undefined || (typeof tool.divisionNotes === 'string' && tool.divisionNotes.length <= 5000))
    && (tool.clockHour === undefined || (finite(tool.clockHour) && tool.clockHour >= 1 && tool.clockHour <= 12))
    && (tool.clockMinute === undefined || (finite(tool.clockMinute) && tool.clockMinute >= 0 && tool.clockMinute <= 59))
    && (tool.clockSecond === undefined || (finite(tool.clockSecond) && tool.clockSecond >= 0 && tool.clockSecond <= 59))
    && (tool.clockRunning === undefined || typeof tool.clockRunning === 'boolean')
    && (tool.clockMinuteStep === undefined || tool.clockMinuteStep === 1 || tool.clockMinuteStep === 5)
    && (tool.clockHourColor === undefined || (typeof tool.clockHourColor === 'string' && /^#[0-9a-f]{6}$/i.test(tool.clockHourColor)))
    && (tool.clockMinuteColor === undefined || (typeof tool.clockMinuteColor === 'string' && /^#[0-9a-f]{6}$/i.test(tool.clockMinuteColor)))
    && (tool.fractionModel === undefined || tool.fractionModel === 'circle' || tool.fractionModel === 'rectangle')
    && (tool.fractionNumerator === undefined || (finite(tool.fractionNumerator) && tool.fractionNumerator >= 0 && tool.fractionNumerator <= (finite(tool.fractionDenominator) ? Number(tool.fractionDenominator) : 12)))
    && (tool.fractionDenominator === undefined || (finite(tool.fractionDenominator) && tool.fractionDenominator >= 1 && tool.fractionDenominator <= 12))
    && (tool.fractionFilled === undefined || (Array.isArray(tool.fractionFilled) && tool.fractionFilled.length <= 12 && tool.fractionFilled.every(index => Number.isInteger(index) && Number(index) >= 0 && Number(index) <= 11 && (!finite(tool.fractionDenominator) || Number(index) < Number(tool.fractionDenominator)))))
    && (tool.fractionColor === undefined || (typeof tool.fractionColor === 'string' && /^#[0-9a-f]{6}$/i.test(tool.fractionColor)))
    && (tool.fractionOrientation === undefined || tool.fractionOrientation === 'horizontal' || tool.fractionOrientation === 'vertical'));
}
