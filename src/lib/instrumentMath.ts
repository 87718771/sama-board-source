export const MIN_INSTRUMENT_SCALE = 0.55;
export const MAX_INSTRUMENT_SCALE = 3.25;

export function clampScale(value: number): number {
  if (!Number.isFinite(value)) return 1;
  return Math.max(MIN_INSTRUMENT_SCALE, Math.min(MAX_INSTRUMENT_SCALE, value));
}

export function normalizeRotation(value: number): number {
  if (!Number.isFinite(value)) return 0;
  if (value === 360) return 360;
  return ((value % 360) + 360) % 360;
}

export function pointerAngle(x: number, y: number, centerX: number, centerY: number): number {
  return normalizeRotation(Math.atan2(y - centerY, x - centerX) * 180 / Math.PI + 90);
}

export function scaleFromDrag(startScale: number, startRadius: number, radius: number): number {
  if (startRadius < 1 || !Number.isFinite(radius)) return clampScale(startScale);
  return clampScale(startScale * radius / startRadius);
}
