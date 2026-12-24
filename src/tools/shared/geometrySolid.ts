export type SolidShapeId = "cube" | "cuboid" | "prism" | "pyramid" | "cylinder" | "cone" | "sphere";
export type Point3 = readonly [number, number, number];
export type SolidPolygon = { id: string; tone: "front" | "top" | "side"; points: string; depth: number; number?: string; labelX?: number; labelY?: number };
type Face = { id: string; vertices: Point3[] };

const cross = (a: Point3, b: Point3): Point3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const sub = (a: Point3, b: Point3): Point3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const dot = (a: Point3, b: Point3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const avg = (points: Point3[]): Point3 => [0, 1, 2].map((axis) => points.reduce((sum, point) => sum + point[axis], 0) / points.length) as unknown as Point3;

function outward(id: string, vertices: Point3[]): Face {
  const normal = cross(sub(vertices[1], vertices[0]), sub(vertices[2], vertices[0]));
  return { id, vertices: dot(normal, avg(vertices)) < 0 ? [...vertices].reverse() : vertices };
}

function box(width = 1, height = 1, depth = 1): Face[] {
  const x = width, y = height, z = depth;
  const v: Point3[] = [[-x,-y,-z],[x,-y,-z],[x,y,-z],[-x,y,-z],[-x,-y,z],[x,-y,z],[x,y,z],[-x,y,z]];
  return [[0,3,2,1],[4,5,6,7],[0,1,5,4],[3,7,6,2],[0,4,7,3],[1,2,6,5]].map((indices, i) => outward(`face-${i + 1}`, indices.map((index) => v[index])));
}

function prism(): Face[] {
  const a: Point3[] = [[-1, .8, -.75],[0,-1,-.75],[1,.8,-.75]];
  const b: Point3[] = a.map(([x,y]) => [x,y,.75]);
  return [outward("triangle-a", a), outward("triangle-b", b), ...a.map((point, i) => outward(`side-${i + 1}`, [point,a[(i + 1) % 3],b[(i + 1) % 3],b[i]]))];
}

function pyramid(): Face[] {
  const base: Point3[] = [[-1,.75,-1],[1,.75,-1],[1,.75,1],[-1,.75,1]];
  const apex: Point3 = [0,-1,0];
  return [outward("base", base), ...base.map((point, i) => outward(`triangle-${i + 1}`, [point,base[(i + 1) % 4],apex]))];
}

function curved(shape: "cylinder" | "cone" | "sphere"): Face[] {
  const faces: Face[] = [];
  const segments = shape === "sphere" ? 18 : 32;
  const ring = (y: number, radius: number) => Array.from({ length: segments }, (_, i): Point3 => {
    const angle = (i / segments) * Math.PI * 2;
    return [Math.cos(angle) * radius, y, Math.sin(angle) * radius];
  });
  if (shape === "cylinder") {
    const top = ring(-.85, .82), bottom = ring(.85, .82);
    faces.push(outward("top-base", top), outward("bottom-base", bottom));
    for (let i = 0; i < segments; i++) faces.push(outward(`curved-${i}`, [top[i], top[(i + 1) % segments], bottom[(i + 1) % segments], bottom[i]]));
  } else if (shape === "cone") {
    const base = ring(.9, .9), apex: Point3 = [0,-.95,0];
    faces.push(outward("base", base));
    for (let i = 0; i < segments; i++) faces.push(outward(`curved-${i}`, [base[i], base[(i + 1) % segments], apex]));
  } else {
    const rings = Array.from({ length: 9 }, (_, row) => {
      const latitude = (row / 10) * Math.PI + Math.PI / 20;
      return Array.from({ length: segments }, (_, i): Point3 => {
        const longitude = (i / segments) * Math.PI * 2;
        return [Math.sin(latitude) * Math.cos(longitude), Math.cos(latitude), Math.sin(latitude) * Math.sin(longitude)];
      });
    });
    for (let row = 0; row < rings.length - 1; row++) for (let i = 0; i < segments; i++) {
      const next = (i + 1) % segments;
      faces.push(outward(`surface-${row}-${i}-a`, [rings[row][i], rings[row][next], rings[row + 1][next]]));
      faces.push(outward(`surface-${row}-${i}-b`, [rings[row][i], rings[row + 1][next], rings[row + 1][i]]));
    }
  }
  return faces;
}

function rotate([x,y,z]: Point3, rx: number, ry: number): Point3 {
  const ax = (rx * Math.PI) / 180, ay = (ry * Math.PI) / 180;
  const y1 = y * Math.cos(ax) - z * Math.sin(ax), z1 = y * Math.sin(ax) + z * Math.cos(ax);
  return [x * Math.cos(ay) + z1 * Math.sin(ay), y1, -x * Math.sin(ay) + z1 * Math.cos(ay)];
}

export function getSolidPolygons(shape: SolidShapeId, rotationX: number, rotationY: number): SolidPolygon[] {
  const faces = shape === "cube" ? box() : shape === "cuboid" ? box(1.15,.78,.68) : shape === "prism" ? prism() : shape === "pyramid" ? pyramid() : curved(shape);
  const faceNumber = (id: string): number | undefined => {
    if (shape === "cube" || shape === "cuboid") {
      const map: Record<string, number> = { "face-1": 5, "face-2": 3, "face-3": 1, "face-4": 6, "face-5": 2, "face-6": 4 };
      return map[id];
    }
    if (shape === "prism") return id === "triangle-a" ? 1 : id === "triangle-b" ? 2 : Number(id.replace("side-", "")) + 2;
    if (shape === "pyramid") return id === "base" ? 1 : Number(id.replace("triangle-", "")) + 1;
    if (shape === "cylinder") return id === "top-base" ? 2 : id === "bottom-base" ? 3 : undefined;
    if (shape === "cone") return id === "base" ? 2 : undefined;
    return undefined;
  };
  const polygons = faces.map((face) => {
    const rotated = face.vertices.map((point) => rotate(point, rotationX, rotationY));
    const normal = cross(sub(rotated[1], rotated[0]), sub(rotated[2], rotated[0]));
    const depth = avg(rotated)[2];
    const visible = dot(normal, [0,0,1]) > 0;
    return { face, rotated, depth, visible, normal };
  }).filter(({ visible }) => visible).sort((a,b) => a.depth - b.depth).map(({ face, rotated, depth, normal }) => {
    const scale = 67 / (3.2 - avg(rotated)[2]);
    const points = rotated.map(([x,y]) => `${(150 + x * scale).toFixed(1)},${(110 + y * scale).toFixed(1)}`).join(" ");
    const tone: SolidPolygon["tone"] = Math.abs(normal[1]) > Math.abs(normal[0]) && Math.abs(normal[1]) > Math.abs(normal[2]) && normal[1] < 0 ? "top" : normal[2] > Math.abs(normal[0]) ? "front" : "side";
    const screenPoints = rotated.map(([x,y]) => [150 + x * scale, 110 + y * scale]);
    const labelX = screenPoints.reduce((sum, point) => sum + point[0], 0) / screenPoints.length;
    const labelY = screenPoints.reduce((sum, point) => sum + point[1], 0) / screenPoints.length;
    const number = faceNumber(face.id);
    return { id: face.id, tone, points, depth, ...(number === undefined ? {} : { number: "۰۱۲۳۴۵۶۷۸۹"[number] }), labelX, labelY };
  });
  const curvedId = shape === "cylinder" ? /^curved-/ : shape === "cone" ? /^curved-/ : shape === "sphere" ? /^surface-/ : null;
  if (curvedId) {
    const curvedSurface = polygons.filter((polygon) => curvedId.test(polygon.id)).sort((a,b) => Math.hypot(a.labelX! - 150, a.labelY! - 110) - Math.hypot(b.labelX! - 150, b.labelY! - 110))[0];
    if (curvedSurface) curvedSurface.number = "۱";
  }
  return polygons;
}
