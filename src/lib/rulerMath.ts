export const RULER_LENGTH_MM = 200;

export type RulerScaleKind = 'cm' | 'mm';
export type RulerTick = { millimeters: number; major: boolean; medium: boolean };

/** Stable logical tick marks: centimeters only, or every millimeter from 0 to 200. */
export function rulerTickMarks(kind: RulerScaleKind): RulerTick[] {
  const step = kind === 'cm' ? 10 : 1;
  return Array.from({ length: RULER_LENGTH_MM / step + 1 }, (_, index) => {
    const millimeters = index * step;
    const major = millimeters % 10 === 0;
    return { millimeters, major, medium: !major && millimeters % 5 === 0 };
  });
}

/** Convert a point on the ruler's logical axis into the nearest integer millimeter. */
export function coordinateToMillimeters(coordinate: number, start: number, end: number): number {
  if (![coordinate, start, end].every(Number.isFinite) || end <= start) return 0;
  const fraction = Math.max(0, Math.min(1, (coordinate - start) / (end - start)));
  return Math.round(fraction * RULER_LENGTH_MM);
}

/** Scale required to make the logical 200 mm span match a physical measurement. */
export function scaleForPhysicalCalibration(currentScale: number, measuredPhysicalMm: number): number | undefined {
  if (!Number.isFinite(currentScale) || currentScale <= 0 || !Number.isFinite(measuredPhysicalMm) || measuredPhysicalMm <= 0) return undefined;
  return currentScale * RULER_LENGTH_MM / measuredPhysicalMm;
}
