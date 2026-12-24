export type SymmetryPoint = { x: number; y: number };

/** Exact point reflection across a vertical or horizontal axis in the board coordinate system. */
export function reflectPoint(point: SymmetryPoint, orientation: "vertical" | "horizontal", position: number): SymmetryPoint {
  return orientation === "vertical"
    ? { x: 2 * position - point.x, y: point.y }
    : { x: point.x, y: 2 * position - point.y };
}

/** A central reflection is a half-turn about the selected center. */
export function rotateHalfTurn(point: SymmetryPoint, center: SymmetryPoint): SymmetryPoint {
  return { x: 2 * center.x - point.x, y: 2 * center.y - point.y };
}

export function distanceToAxis(point: SymmetryPoint, orientation: "vertical" | "horizontal", position: number): number {
  return Math.abs((orientation === "vertical" ? point.x : point.y) - position);
}

export function reflectionTransform(orientation: "vertical" | "horizontal", position: number): string {
  return orientation === "vertical" ? `translate(${2 * position} 0) scale(-1 1)` : `translate(0 ${2 * position}) scale(1 -1)`;
}

export function rotationTransform(center: SymmetryPoint, degrees: number): string {
  return `rotate(${degrees} ${center.x} ${center.y})`;
}

export function centralTransform(center: SymmetryPoint): string {
  return rotationTransform(center, 180);
}

/** Distance from a board-coordinate point to an SVG polyline made of M/L commands. */
export function distanceToPolyline(point: SymmetryPoint, path: string): number {
  const values = (path.match(/-?\d+(?:\.\d+)?/g) ?? []).map(Number);
  if (values.length < 2) return Number.POSITIVE_INFINITY;
  if (values.length === 2) return Math.hypot(point.x - values[0], point.y - values[1]);
  let best = Number.POSITIVE_INFINITY;
  for (let i = 0; i + 3 < values.length; i += 2) {
    const ax = values[i], ay = values[i + 1], bx = values[i + 2], by = values[i + 3];
    const dx = bx - ax, dy = by - ay;
    const t = Math.max(0, Math.min(1, ((point.x - ax) * dx + (point.y - ay) * dy) / (dx * dx + dy * dy || 1)));
    best = Math.min(best, Math.hypot(point.x - (ax + t * dx), point.y - (ay + t * dy)));
  }
  return best;
}
