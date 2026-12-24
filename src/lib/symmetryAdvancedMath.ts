/** A point in board coordinates (x increases rightward; y increases downward). */
export type BoardPoint = { x: number; y: number };

/** A finite boundary-to-boundary segment of a regular polygon's reflection axis. */
export type ReflectionAxisSegment = {
  start: BoardPoint;
  end: BoardPoint;
  /** Direction of the segment from start to end, in degrees. */
  angleDegrees: number;
};

const DEG_TO_RAD = Math.PI / 180;

function assertPoint(point: BoardPoint, name = "point"): void {
  if (!point || !Number.isFinite(point.x) || !Number.isFinite(point.y)) {
    throw new TypeError(`${name} must have finite x and y coordinates`);
  }
}

function radians(degrees: number): number {
  if (!Number.isFinite(degrees)) throw new TypeError("angle must be finite");
  // Reducing first avoids unnecessarily large arguments to sin/cos.
  return (((degrees % 360) + 360) % 360) * DEG_TO_RAD;
}

function lineDirection(angleDegrees: number): BoardPoint {
  const angle = radians(angleDegrees);
  return { x: Math.cos(angle), y: Math.sin(angle) };
}

function assertPolygonParameters(n: number, radius: number): void {
  if (!Number.isSafeInteger(n) || n < 3) {
    throw new RangeError("n must be a safe integer of at least 3");
  }
  if (!Number.isFinite(radius) || radius <= 0) {
    throw new RangeError("radius must be finite and greater than 0");
  }
}

/**
 * Reflect a point across the infinite line through `linePoint` at `angleDegrees`.
 * Angles increase visually clockwise in board coordinates because y points down;
 * 0° points right and 90° points down.
 */
export function reflectPointAcrossLine(
  point: BoardPoint,
  linePoint: BoardPoint,
  angleDegrees: number,
): BoardPoint {
  assertPoint(point);
  assertPoint(linePoint, "linePoint");
  const direction = lineDirection(angleDegrees);
  const dx = point.x - linePoint.x;
  const dy = point.y - linePoint.y;
  const along = dx * direction.x + dy * direction.y;
  return {
    x: 2 * (linePoint.x + along * direction.x) - point.x,
    y: 2 * (linePoint.y + along * direction.y) - point.y,
  };
}

/** Reflect every point in an array across the same infinite line. */
export function reflectPointsAcrossLine(
  points: readonly BoardPoint[],
  linePoint: BoardPoint,
  angleDegrees: number,
): BoardPoint[] {
  if (!Array.isArray(points)) throw new TypeError("points must be an array");
  return points.map((point) => reflectPointAcrossLine(point, linePoint, angleDegrees));
}

/** SVG matrix() string whose action exactly matches reflectPointAcrossLine(). */
export function reflectionMatrixTransform(linePoint: BoardPoint, angleDegrees: number): string {
  assertPoint(linePoint, "linePoint");
  const direction = lineDirection(angleDegrees);
  const a = 2 * direction.x * direction.x - 1;
  const b = 2 * direction.x * direction.y;
  const c = b;
  const d = 2 * direction.y * direction.y - 1;
  const e = linePoint.x - a * linePoint.x - c * linePoint.y;
  const f = linePoint.y - b * linePoint.x - d * linePoint.y;
  return `matrix(${a} ${b} ${c} ${d} ${e} ${f})`;
}

/** Return the non-negative perpendicular distance from a point to an infinite line. */
export function perpendicularDistanceToLine(
  point: BoardPoint,
  linePoint: BoardPoint,
  angleDegrees: number,
): number {
  assertPoint(point);
  assertPoint(linePoint, "linePoint");
  const direction = lineDirection(angleDegrees);
  const dx = point.x - linePoint.x;
  const dy = point.y - linePoint.y;
  return Math.abs(dx * -direction.y + dy * direction.x);
}

/** Return the closest point on an infinite line to `point`. */
export function projectPointToLine(
  point: BoardPoint,
  linePoint: BoardPoint,
  angleDegrees: number,
): BoardPoint {
  assertPoint(point);
  assertPoint(linePoint, "linePoint");
  const direction = lineDirection(angleDegrees);
  const along = (point.x - linePoint.x) * direction.x + (point.y - linePoint.y) * direction.y;
  return {
    x: linePoint.x + along * direction.x,
    y: linePoint.y + along * direction.y,
  };
}

/**
 * Generate the vertices of a regular n-sided polygon in increasing angular order.
 * `radius` is the center-to-vertex distance. Angles are visually clockwise on
 * the board: 0° is rightward and 90° is downward.
 */
export function regularPolygonVertices(
  center: BoardPoint,
  n: number,
  radius: number,
  rotationDegrees = 0,
): BoardPoint[] {
  assertPoint(center, "center");
  assertPolygonParameters(n, radius);
  if (!Number.isFinite(rotationDegrees)) throw new TypeError("rotationDegrees must be finite");
  return Array.from({ length: n }, (_, index) => {
    const angle = radians(rotationDegrees + (360 * index) / n);
    return {
      x: center.x + radius * Math.cos(angle),
      y: center.y + radius * Math.sin(angle),
    };
  });
}

/**
 * Return all n full reflection-axis segments of a regular polygon, in angular order.
 * Even polygons alternate vertex-to-vertex and side-midpoint-to-side-midpoint axes.
 * Odd polygons have one vertex-to-opposite-side-midpoint segment per vertex; these
 * are the finite portions of the n distinct symmetry lines inside the polygon.
 */
export function regularPolygonReflectionAxes(
  center: BoardPoint,
  n: number,
  radius: number,
  rotationDegrees = 0,
): ReflectionAxisSegment[] {
  assertPoint(center, "center");
  assertPolygonParameters(n, radius);
  if (!Number.isFinite(rotationDegrees)) throw new TypeError("rotationDegrees must be finite");
  const apothem = radius * Math.cos(Math.PI / n);

  return Array.from({ length: n }, (_, index) => {
    if (n % 2 === 1) {
      // Each axis follows one vertex ray; its opposite boundary point is a side midpoint.
      const angleDegrees = rotationDegrees + (360 * index) / n;
      const direction = lineDirection(angleDegrees);
      return {
        start: { x: center.x - apothem * direction.x, y: center.y - apothem * direction.y },
        end: { x: center.x + radius * direction.x, y: center.y + radius * direction.y },
        angleDegrees,
      };
    }

    // Axis directions advance by half a vertex step: vertex and edge-normal axes alternate.
    const angleDegrees = rotationDegrees + (180 * index) / n;
    const direction = lineDirection(angleDegrees);
    const axisRadius = index % 2 === 0 ? radius : apothem;
    return {
      start: { x: center.x - axisRadius * direction.x, y: center.y - axisRadius * direction.y },
      end: { x: center.x + axisRadius * direction.x, y: center.y + axisRadius * direction.y },
      angleDegrees,
    };
  });
}

/**
 * Check whether reflecting the polygon's vertices across a line preserves its vertex
 * set (independent of winding/order). A one-to-one tolerant match is used.
 */
export function isPolygonReflectionSymmetric(
  vertices: readonly BoardPoint[],
  linePoint: BoardPoint,
  angleDegrees: number,
  tolerance = 1e-9,
): boolean {
  if (!Array.isArray(vertices)) throw new TypeError("vertices must be an array");
  if (!Number.isFinite(tolerance) || tolerance < 0) {
    throw new RangeError("tolerance must be finite and non-negative");
  }
  if (vertices.length === 0) return false;
  const reflected = reflectPointsAcrossLine(vertices, linePoint, angleDegrees);
  const unmatched = vertices.map((point) => {
    assertPoint(point);
    return { ...point };
  });
  for (const image of reflected) {
    const matchIndex = unmatched.findIndex(
      (candidate) => Math.hypot(candidate.x - image.x, candidate.y - image.y) <= tolerance,
    );
    if (matchIndex < 0) return false;
    unmatched.splice(matchIndex, 1);
  }
  return unmatched.length === 0;
}

/** Fold a point into the closed first quadrant by reflecting negative coordinates. */
export function toFirstQuadrant(point: BoardPoint): BoardPoint {
  assertPoint(point);
  return { x: Math.abs(point.x), y: Math.abs(point.y) };
}

/** Reflect across the x-axis (keep x, negate y). */
export function reflectAcrossXAxis(point: BoardPoint): BoardPoint {
  assertPoint(point);
  return { x: point.x, y: -point.y };
}

/** Reflect across the y-axis (negate x, keep y). */
export function reflectAcrossYAxis(point: BoardPoint): BoardPoint {
  assertPoint(point);
  return { x: -point.x, y: point.y };
}
