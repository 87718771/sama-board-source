import { useEffect, useRef, useState } from "react";
import { Check, Download, Eraser, Expand, Grid2X2, HelpCircle, Minus, Pencil, Printer, RotateCcw, Shapes, Undo2, Redo2, ZoomIn, ZoomOut } from "lucide-react";
import { toPng } from "html-to-image";
import { toPersianNumber } from "../../data/grades";
import { rotationTransform, reflectionTransform, distanceToPolyline } from "../../lib/symmetryMath";
import { reflectionMatrixTransform, regularPolygonReflectionAxes, regularPolygonVertices } from "../../lib/symmetryAdvancedMath";
import { symmetryQuestionBanks } from "./symmetryQuestions";
import { SymmetryCoordinateBoard } from "./SymmetryCoordinateBoard";
import "./symmetry-tool.css";
import symmetryExample01 from "../../assets/symmetry-examples/01-rotation-around-point.jpg";
import symmetryExample02 from "../../assets/symmetry-examples/02-grid-shape.jpg";
import symmetryExample03 from "../../assets/symmetry-examples/03-parallelogram-center.jpg";
import symmetryExample04 from "../../assets/symmetry-examples/04-external-center.jpg";
import symmetryExample05 from "../../assets/symmetry-examples/05-cross-center.jpg";
import symmetryExample06 from "../../assets/symmetry-examples/06-two-way-arrow.jpg";

type Section = "discover" | "fold" | "axes" | "pattern" | "grid" | "center" | "rotation" | "rotational" | "games" | "quiz" | "coordinates";
type DrawMode = "select" | "free" | "line" | "erase";
type AxisDirection = "vertical" | "horizontal" | "diagonal";
type SavedAxis = { direction: AxisDirection; position: number; angle: number };
type Stroke = { d: string; color: string; width: number; mode: "free" | "line" };
type RotationDirection = "clockwise" | "counterclockwise";
type AxisDragState = { mode: "move"; direction: AxisDirection; startPosition: number; startPoint: { x: number; y: number }; angle: number } | { mode: "rotate"; pivot: { x: number; y: number }; pointerStartAngle: number; lineStartAngle: number };
type RandomChallenge = { id: string; shape: number; axis: AxisDirection; position: number; angle: number; answer: boolean; difficulty: "آسان" | "متوسط" | "دشوار"; prompt: string };
const grades = ["کشف شباهت و هماهنگی", "تجربهٔ عملی تقارن", "محور تقارن", "تقارن در الگوها", "قرینه‌سازی روی شبکه", "تقارن محوری و مرکزی"];
const sections: { id: Section; title: string; icon: string }[] = [
  { id: "discover", title: "کشف تقارن", icon: "۱" }, { id: "fold", title: "تا زدن کاغذ", icon: "۲" },
  { id: "axes", title: "محورهای شکل", icon: "۳" }, { id: "pattern", title: "الگوی متقارن", icon: "۴" },
  { id: "grid", title: "شبکهٔ قرینه", icon: "۵" }, { id: "center", title: "تقارن مرکزی", icon: "۶" },
  { id: "rotation", title: "دوران مرحله‌ای", icon: "↻" }, { id: "rotational", title: "تقارن چرخشی", icon: "⟳" },
  { id: "games", title: "بازی‌ها", icon: "★" }, { id: "quiz", title: "آزمون", icon: "؟" },
  { id: "coordinates", title: "مختصات", icon: "x·y" },
];
const sectionGroups: { id: string; title: string; icon: string; sectionIds: Section[] }[] = [
  { id: "axial", title: "تقارن محوری", icon: "↔", sectionIds: ["discover", "fold", "axes", "pattern", "grid"] },
  { id: "central", title: "تقارن مرکزی", icon: "◎", sectionIds: ["center"] },
  { id: "rotation", title: "دوران", icon: "↻", sectionIds: ["rotation"] },
  { id: "rotational", title: "تقارن چرخشی", icon: "⟳", sectionIds: ["rotational"] },
  { id: "practice", title: "تمرین‌ها", icon: "✦", sectionIds: ["games", "quiz", "coordinates"] },
];
const symmetryImageExamples = [
  { src: symmetryExample01, title: "دوران پیرامون نقطه", alt: "شکل پیکانی روی شبکه با نقطهٔ قرمز بیرون شکل", note: "جای شکل را پس از چرخش حول نقطهٔ مشخص پیش‌بینی کن." },
  { src: symmetryExample02, title: "رسم روی صفحهٔ نقطه‌ای", alt: "شکل سبز روی صفحهٔ نقطه‌ای و نشانهٔ یک نقطه در بالای آن", note: "رأس‌های شکل را روی نقطه‌ها دنبال کن؛ کدام جفت‌ها متناظرند؟" },
  { src: symmetryExample03, title: "متوازی‌الأضلاع", alt: "متوازی‌الأضلاع صورتی روی شبکه با نقطهٔ سیاه در مرکز", note: "نقطهٔ سیاه وسط قطرهاست؛ مرکز تقارن شکل را بررسی کن." },
  { src: symmetryExample04, title: "مرکز بیرون شکل", alt: "شکل سبز روی شبکه با نقطهٔ قرمز دور از آن", note: "نقطهٔ قرمز بیرون شکل است؛ دوران ۱۸۰ درجه را پیش‌بینی کن." },
  { src: symmetryExample05, title: "مرکز در شکل چهارشاخه", alt: "شکل صلیبی زرد روی شبکه با نقطهٔ قرمز در مرکز", note: "نقطهٔ قرمز را ثابت بگیر و شکل را نیم‌دور بچرخان." },
  { src: symmetryExample06, title: "شکل دوسرپیکان", alt: "پیکان دوسویهٔ بنفش روی شبکه با نقطهٔ قرمز در مرکز", note: "بررسی کن آیا چرخش ۱۸۰ درجه تصویر را بر شکل منطبق می‌کند." },
];
function SymmetryExamplesGallery() {
  return <section className="symmetry-example-gallery" aria-label="نمونه‌های تصویری از تقارن مرکزی و دوران">
    <div className="symmetry-example-gallery__heading"><div><strong>نمونه‌های تصویری از کتاب</strong><span>هر قاب جدا شده است؛ برای دیدن تصویر بزرگ‌تر روی آن بزن.</span></div><small>{fa(symmetryImageExamples.length)} نمونه</small></div>
    <div className="symmetry-example-gallery__grid" role="list">
      {symmetryImageExamples.map((example, index) => <figure key={example.title} role="listitem">
        <a href={example.src} target="_blank" rel="noopener noreferrer" aria-label={`بازکردن تصویر بزرگ‌تر: ${example.title}`}>
          <img src={example.src} alt={example.alt} loading="lazy" decoding="async" />
          <span>تصویر {fa(index + 1)}</span>
        </a>
        <figcaption><strong>{example.title}</strong><span>{example.note}</span></figcaption>
      </figure>)}
    </div>
  </section>;
}
const games = ["شکارچی محور تقارن", "نیمهٔ گمشده", "آینهٔ جادویی", "معمار تقارن", "نقطه‌یاب", "چالش مرکز تقارن"];
const gameInstructions = [
  "یک شکل را انتخاب کن، تعداد محورهای واقعی‌اش را حدس بزن و سپس محورهای درست را آشکار کن.",
  "نیمهٔ چپ را رسم کن و ببین که همتای آینه‌ای آن چگونه در طرف دیگر محور ساخته می‌شود.",
  "محور را جابه‌جا کن و شکل را تغییر بده؛ قرینه باید همیشه فاصله‌های برابر داشته باشد.",
  "یک شکل انتخاب کن، آن را اندازه‌گذاری و جابه‌جا کن و بررسی کن کدام تغییرها تقارن را حفظ می‌کنند.",
  "رأس‌ها را روی شبکه قرار بده، مختصاتشان را بخوان و تصویر قرینه را دنبال کن.",
  "شکل‌های مختلف را حول مرکز بچرخان و تشخیص بده کدام‌یک پس از نیم‌دور بر خود منطبق می‌شوند.",
];
const gameTargets: Section[] = ["axes", "discover", "discover", "pattern", "grid", "center"];
const rotationStops = [0, 45, 90, 120, 180, 270, 360];
const rotationStopLabel = (degrees: number) => ({ 0: "آغاز", 45: "یک‌هشتم دور", 90: "یک‌چهارم دور", 120: "یک‌سوم دور", 180: "نیم‌دور", 270: "سه‌چهارم دور", 360: "یک دور کامل" } as Record<number, string>)[degrees] ?? `${fa(degrees)} درجه`;
const rotationPlaybackMs = { slow: 1300, normal: 850, fast: 450 } as const;
const rotationGuidePoints = [
  { angle: 0, x: 50, y: 15, labelX: 50, labelY: 9, anchor: "middle" },
  { angle: 90, x: 85, y: 50, labelX: 93, labelY: 51, anchor: "middle" },
  { angle: 180, x: 50, y: 85, labelX: 50, labelY: 96, anchor: "middle" },
  { angle: 270, x: 15, y: 50, labelX: 7, labelY: 51, anchor: "middle" },
];
const rotationArcPath = (degrees: number, direction: RotationDirection) => {
  if (degrees <= 0) return "";
  const sweep = direction === "clockwise" ? 1 : 0;
  if (degrees >= 360) return `M50 15 A35 35 0 1 ${sweep} 50 85 A35 35 0 1 ${sweep} 50 15`;
  const radians = (direction === "clockwise" ? 1 : -1) * degrees * Math.PI / 180;
  const x = (50 + 35 * Math.sin(radians)).toFixed(3);
  const y = (50 - 35 * Math.cos(radians)).toFixed(3);
  return `M50 15 A35 35 0 ${degrees > 180 ? 1 : 0} ${sweep} ${x} ${y}`;
};
type AxisCount = number | "infinite";
type LabShape = { name: string; path: string; axes: AxisCount; center: boolean; pointA: { x: number; y: number }; regularSides?: number; axisDirections?: number[]; rotationalOrder?: AxisCount };
const regularPolygonPath = (sides: number, radius = 35, rotation = -90) => {
  const points = regularPolygonVertices({ x: 50, y: 50 }, sides, radius, rotation);
  return `${points.map((point, index) => `${index ? "L" : "M"}${point.x.toFixed(3)} ${point.y.toFixed(3)}`).join(" ")}Z`;
};
const regularStarPath = (tips = 5, outerRadius = 38, innerRadius = 16) => Array.from({ length: tips * 2 }, (_, index) => {
  const angle = (-90 + index * 180 / tips) * Math.PI / 180;
  const radius = index % 2 === 0 ? outerRadius : innerRadius;
  return { x: 50 + radius * Math.cos(angle), y: 50 + radius * Math.sin(angle) };
}).map((point, index) => `${index ? "L" : "M"}${point.x.toFixed(3)} ${point.y.toFixed(3)}`).join(" ") + "Z";
const shapes: LabShape[] = [
  { name: "پروانه", path: "M50 19 C43 5 27 10 32 27 C10 16 12 42 38 47 C15 60 23 81 42 68 C42 87 49 92 50 92 C51 92 58 87 58 68 C77 81 85 60 62 47 C88 42 90 16 68 27 C73 10 57 5 50 19Z", axes: 1, center: false, pointA: { x: 50, y: 19 }, axisDirections: [90] },
  { name: "گل", path: "M50 18 C42 28 28 28 32 45 C20 48 23 68 40 67 C40 83 60 83 60 67 C77 68 80 48 68 45 C72 28 58 28 50 18Z", axes: 1, center: false, pointA: { x: 50, y: 18 }, axisDirections: [90] },
  { name: "قلب", path: "M50 84 C8 58 16 18 50 38 C84 18 92 58 50 84Z", axes: 1, center: false, pointA: { x: 50, y: 84 }, axisDirections: [90] },
  { name: "برگ", path: "M50 12 C38 34 30 45 36 62 C41 76 58 78 66 64 C74 48 60 29 50 12Z M50 20V78", axes: 0, center: false, pointA: { x: 50, y: 12 } },
  { name: "بادبادک", path: "M50 13 L82 40 L50 85 L18 40 Z", axes: 1, center: false, pointA: { x: 50, y: 13 }, axisDirections: [90] },
  { name: "مربع", path: "M25 25H75V75H25Z", axes: 4, center: true, pointA: { x: 25, y: 25 } },
  { name: "مستطیل", path: "M18 32H82V68H18Z", axes: 2, center: true, pointA: { x: 18, y: 32 } },
  { name: "مثلث متساوی‌الساقین", path: "M50 16 L82 78 H18Z", axes: 1, center: false, pointA: { x: 50, y: 16 }, axisDirections: [90] },
  { name: "شش‌ضلعی منتظم", path: regularPolygonPath(6, 35, -90), axes: 6, center: true, pointA: { x: 50, y: 15 }, regularSides: 6 },
  { name: "نامتقارن", path: "M20 20 L75 24 L63 48 L82 74 L28 80 L38 55Z", axes: 0, center: false, pointA: { x: 20, y: 20 } },
  { name: "دایره", path: "M50 12 A38 38 0 1 1 49.99 12 Z", axes: "infinite", center: true, pointA: { x: 50, y: 12 } },
  { name: "مثلث متساوی‌الاضلاع", path: "M50 14 L86 78 H14 Z", axes: 3, center: false, pointA: { x: 50, y: 14 }, regularSides: 3 },
  { name: "متوازی‌الأضلاع", path: "M31 22 H77 L69 78 H23 Z", axes: 0, center: true, pointA: { x: 31, y: 22 } },
  { name: "لوزی", path: "M50 14 L84 50 L50 86 L16 50 Z", axes: 2, center: true, pointA: { x: 50, y: 14 }, axisDirections: [0, 90] },
  { name: "ذوزنقهٔ متساوی‌الساقین", path: "M31 25 H69 L88 76 H12 Z", axes: 1, center: false, pointA: { x: 31, y: 25 }, axisDirections: [90] },
  { name: "ذوزنقه با یک جفت ضلع موازی", path: "M25 25 H72 L88 76 H12 Z", axes: 0, center: false, pointA: { x: 25, y: 25 } },
  { name: "پنج‌ضلعی منتظم", path: regularPolygonPath(5, 37, -90), axes: 5, center: false, pointA: { x: 50, y: 13 }, regularSides: 5 },
  { name: "هشت‌ضلعی منتظم", path: regularPolygonPath(8, 37, -90), axes: 8, center: true, pointA: { x: 50, y: 13 }, regularSides: 8 },
  { name: "بیضی", path: "M50 15 A35 24 0 1 1 49.99 15 Z", axes: 2, center: true, pointA: { x: 50, y: 15 }, axisDirections: [0, 90] },
  { name: "مثلث مختلف‌الاضلاع", path: "M24 18 L83 34 L43 82 Z", axes: 0, center: false, pointA: { x: 24, y: 18 } },
  { name: "ستارهٔ پنج‌پر", path: regularStarPath(), axes: 5, center: false, pointA: { x: 50, y: 12 }, axisDirections: [18, 54, 90, 126, 162], rotationalOrder: 5 },
  { name: "مثلث قائم‌الزاویه", path: "M22 22 H82 V70 Z", axes: 0, center: false, pointA: { x: 22, y: 22 } },
  { name: "مثلث قائم‌الزاویهٔ متساوی‌الساقین", path: "M20 20 H80 V80 Z", axes: 1, center: false, pointA: { x: 20, y: 20 }, axisDirections: [45] },
  { name: "نیم‌دایره", path: "M15 50 A35 35 0 0 1 85 50 L15 50 Z", axes: 1, center: false, pointA: { x: 15, y: 50 }, axisDirections: [90] },
  { name: "فلش", path: "M14 40 H60 V24 L88 50 L60 76 V60 H14 Z", axes: 1, center: false, pointA: { x: 14, y: 40 }, axisDirections: [0] },
  { name: "+", path: "M40 15 H60 V40 H85 V60 H60 V85 H40 V60 H15 V40 H40 Z", axes: 4, center: true, pointA: { x: 40, y: 15 }, axisDirections: [0, 45, 90, 135], rotationalOrder: 4 },
  { name: "T", path: "M18 20 H82 V38 H58 V82 H42 V38 H18 Z", axes: 1, center: false, pointA: { x: 18, y: 20 }, axisDirections: [90] },
  { name: "L", path: "M22 18 H42 V62 H82 V82 H22 Z", axes: 0, center: false, pointA: { x: 22, y: 18 } },
  { name: "ستارهٔ چهارپر", path: regularStarPath(4, 38, 16), axes: 4, center: true, pointA: { x: 50, y: 12 }, axisDirections: [0, 45, 90, 135], rotationalOrder: 4 },
  { name: "ستارهٔ شش‌پر", path: regularStarPath(6, 38, 19), axes: 6, center: true, pointA: { x: 50, y: 12 }, axisDirections: [0, 30, 60, 90, 120, 150], rotationalOrder: 6 },
  { name: "ستارهٔ هشت‌پر", path: regularStarPath(8, 38, 22), axes: 8, center: true, pointA: { x: 50, y: 12 }, axisDirections: [0, 22.5, 45, 67.5, 90, 112.5, 135, 157.5], rotationalOrder: 8 },
];
const rotationalOrderFor = (item: LabShape): AxisCount => item.rotationalOrder ?? (item.name === "دایره" ? "infinite" : item.name === "مربع" ? 4 : item.regularSides ?? (item.center ? 2 : 1));
const centralShapeScale = .45;
const centralQuarterOffset = (point: { x: number; y: number }) => ({ x: point.x - 74, y: point.y - 74 });
const banks = symmetryQuestionBanks;
const gridPath = (count: number) => Array.from({ length: count - 1 }, (_, i) => { const n = ((i + 1) * 100 / count).toFixed(2); return `M0 ${n}H100 M${n} 0V100`; }).join(" ");
const fa = (n: number) => toPersianNumber(n);
const countLabel = (count: AxisCount) => count === "infinite" ? "بی‌شمار" : fa(count);
const lineSegmentInBoard = (point: { x: number; y: number }, angleDegrees: number): [number, number, number, number] => {
  const angle = angleDegrees * Math.PI / 180, dx = Math.cos(angle), dy = Math.sin(angle), hits: { x: number; y: number; t: number }[] = [];
  if (Math.abs(dx) > 1e-8) for (const x of [0, 100]) { const t = (x - point.x) / dx, y = point.y + t * dy; if (y >= -1e-7 && y <= 100 + 1e-7) hits.push({ x, y: Math.max(0, Math.min(100, y)), t }); }
  if (Math.abs(dy) > 1e-8) for (const y of [0, 100]) { const t = (y - point.y) / dy, x = point.x + t * dx; if (x >= -1e-7 && x <= 100 + 1e-7) hits.push({ x: Math.max(0, Math.min(100, x)), y, t }); }
  const unique = hits.filter((item, i) => hits.findIndex((other) => Math.hypot(other.x - item.x, other.y - item.y) < 1e-6) === i).sort((a, b) => a.t - b.t);
  if (unique.length < 2) return [0, 0, 100, 100];
  return [unique[0].x, unique[0].y, unique[unique.length - 1].x, unique[unique.length - 1].y];
};
const axisGeometry = (direction: AxisDirection, position: number, angleDegrees: number) => {
  const angle = direction === "vertical" ? 90 : direction === "horizontal" ? 0 : angleDegrees, radians = angle * Math.PI / 180;
  const point = direction === "vertical" ? { x: position, y: 50 } : direction === "horizontal" ? { x: 50, y: position } : { x: 50 - Math.sin(radians) * (position - 50), y: 50 + Math.cos(radians) * (position - 50) };
  const line = direction === "vertical" ? [position, 0, position, 100] as [number, number, number, number] : direction === "horizontal" ? [0, position, 100, position] as [number, number, number, number] : lineSegmentInBoard(point, angle);
  return { angle, point, line };
};
const shapeAxisLines = (selected: LabShape, angle: number): [number, number, number, number][] => {
  const name = selected.name;
  if (name === "مربع") return [[50, 25, 50, 75], [25, 50, 75, 50], [25, 25, 75, 75], [75, 25, 25, 75]];
  if (name === "دایره") { const a = angle * Math.PI / 180, dx = Math.cos(a) * 38, dy = Math.sin(a) * 38; return [[50 - dx, 50 - dy, 50 + dx, 50 + dy]]; }
  if (selected?.regularSides) return regularPolygonReflectionAxes({ x: 50, y: 50 }, selected.regularSides, 37, -90).map(({ start, end }) => [start.x, start.y, end.x, end.y]);
  if (selected?.axisDirections?.length) return selected.axisDirections.map((degrees) => { const a = degrees * Math.PI / 180, dx = Math.cos(a) * 45, dy = Math.sin(a) * 45; return [50 - dx, 50 - dy, 50 + dx, 50 + dy] as [number, number, number, number]; });
  if (name === "مثلث متساوی‌الاضلاع") return [[50, 14, 50, 78], [86, 78, 32, 46], [14, 78, 68, 46]];
  if (name === "مستطیل") return [[50, 32, 50, 68], [18, 50, 82, 50]];
  if (name === "متوازی‌الأضلاع") return [];
  const count = selected?.axes;
  if (typeof count !== "number" || count === 0) return [];
  return Array.from({ length: count }, (_, i) => { const a = Math.PI * i / count, dx = Math.cos(a) * 45, dy = Math.sin(a) * 45; return [50 - dx, 50 - dy, 50 + dx, 50 + dy] as [number, number, number, number]; });
};

type ShapeBounds = { minX: number; maxX: number; minY: number; maxY: number };
const separatedReflectionGapFor = (gridSize: number, gapCells: number) => gapCells * 100 / gridSize;
const isSeparateReflectionSection = (section: Section) => ["discover", "fold", "pattern", "grid"].includes(section);
const transformedShapeBounds = (bounds: ShapeBounds, scale: number, rotation: number): ShapeBounds => {
  const radians = rotation * Math.PI / 180, cosine = Math.cos(radians), sine = Math.sin(radians);
  const corners = [{ x: bounds.minX, y: bounds.minY }, { x: bounds.minX, y: bounds.maxY }, { x: bounds.maxX, y: bounds.minY }, { x: bounds.maxX, y: bounds.maxY }]
    .map(({ x, y }) => ({ x: 50 + (x - 50) * scale * cosine - (y - 50) * scale * sine, y: 50 + (x - 50) * scale * sine + (y - 50) * scale * cosine }));
  return { minX: Math.min(...corners.map((point) => point.x)), maxX: Math.max(...corners.map((point) => point.x)), minY: Math.min(...corners.map((point) => point.y)), maxY: Math.max(...corners.map((point) => point.y)) };
};
const separateShapeOffset = (bounds: ShapeBounds, direction: "vertical" | "horizontal", position: number, scale: number, rotation: number, gap: number) => {
  const placed = transformedShapeBounds(bounds, scale, rotation);
  return direction === "vertical"
    ? { x: position - gap - placed.maxX, y: 50 - (placed.minY + placed.maxY) / 2 }
    : { x: 50 - (placed.minX + placed.maxX) / 2, y: position - gap - placed.maxY };
};
const separatedScaleFor = (bounds: ShapeBounds, direction: "vertical" | "horizontal", position: number, currentScale: number, rotation: number, gap: number) => {
  const unitBounds = transformedShapeBounds(bounds, 1, rotation), span = direction === "vertical" ? unitBounds.maxX - unitBounds.minX : unitBounds.maxY - unitBounds.minY;
  const available = Math.max(.1, Math.min(position, 100 - position) - gap - 1);
  const movableScale = available * .75 / Math.max(span, .001);
  return Math.max(.1, Math.min(currentScale, 1.5, Math.floor((movableScale + 1e-8) * 20) / 20));
};
const clampShapeOffsetToSide = (offset: { x: number; y: number }, bounds: ShapeBounds, direction: "vertical" | "horizontal", position: number, scale: number, rotation: number, gap: number) => {
  const placed = transformedShapeBounds(bounds, scale, rotation);
  if (direction === "vertical") {
    const minX = Math.max(-placed.minX, 2 * position - 100 - placed.minX), maxX = position - gap - placed.maxX;
    return { x: minX <= maxX ? Math.max(minX, Math.min(maxX, offset.x)) : offset.x, y: Math.max(-placed.minY, Math.min(100 - placed.maxY, offset.y)) };
  }
  const minY = Math.max(-placed.minY, 2 * position - 100 - placed.minY), maxY = position - gap - placed.maxY;
  return { x: Math.max(-placed.minX, Math.min(100 - placed.maxX, offset.x)), y: minY <= maxY ? Math.max(minY, Math.min(maxY, offset.y)) : offset.y };
};
const axisPositionRangeFor = (direction: AxisDirection, bounds: ShapeBounds, offset: { x: number; y: number }, scale: number, angle: number, shapeRotation = 0) => {
  const margin = 1;
  const transformed = transformedShapeBounds(bounds, scale, shapeRotation);
  const minX = transformed.minX + offset.x - margin, maxX = transformed.maxX + offset.x + margin;
  const minY = transformed.minY + offset.y - margin, maxY = transformed.maxY + offset.y + margin;
  if (direction === "diagonal") {
    const radians = angle * Math.PI / 180, nx = -Math.sin(radians), ny = Math.cos(radians);
    const corners = [{ x: minX, y: minY }, { x: minX, y: maxY }, { x: maxX, y: minY }, { x: maxX, y: maxY }];
    const feasible: number[] = [];
    for (let position = 0; position <= 100; position += 1) {
      const pivot = { x: 50 - Math.sin(radians) * (position - 50), y: 50 + Math.cos(radians) * (position - 50) };
      const reflected = corners.map((point) => { const distance = (point.x - pivot.x) * nx + (point.y - pivot.y) * ny; return { x: point.x - 2 * distance * nx, y: point.y - 2 * distance * ny }; });
      if (reflected.every((point) => point.x >= 0 && point.x <= 100 && point.y >= 0 && point.y <= 100)) feasible.push(position);
    }
    if (!feasible.length) return { min: 50, max: 50 };
    return { min: feasible[0], max: feasible[feasible.length - 1] };
  }
  const low = direction === "vertical" ? maxX / 2 : maxY / 2;
  const high = direction === "vertical" ? (100 + minX) / 2 : (100 + minY) / 2;
  const min = Math.max(0, Math.min(100, low));
  const max = Math.max(0, Math.min(100, high));
  if (min <= max) return { min, max };
  const nearest = Math.max(0, Math.min(100, (low + high) / 2));
  return { min: nearest, max: nearest };
};
const clampAxisPosition = (value: number, range: { min: number; max: number }) => Math.max(range.min, Math.min(range.max, value));
const halfPlaneClipPath = (pivot: { x: number; y: number }, angleDegrees: number, sourceSide: boolean) => {
  const radians = angleDegrees * Math.PI / 180, nx = -Math.sin(radians), ny = Math.cos(radians), sign = sourceSide ? 1 : -1;
  let points = [{ x: 0, y: 0 }, { x: 100, y: 0 }, { x: 100, y: 100 }, { x: 0, y: 100 }];
  const inside = (point: { x: number; y: number }) => sign * ((point.x - pivot.x) * nx + (point.y - pivot.y) * ny) >= -1e-7;
  const intersection = (a: { x: number; y: number }, b: { x: number; y: number }) => {
    const da = (a.x - pivot.x) * nx + (a.y - pivot.y) * ny, db = (b.x - pivot.x) * nx + (b.y - pivot.y) * ny, t = da / (da - db);
    return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t };
  };
  const output: { x: number; y: number }[] = [];
  points.forEach((current, index) => {
    const previous = points[(index + points.length - 1) % points.length], currentInside = inside(current), previousInside = inside(previous);
    if (currentInside) { if (!previousInside) output.push(intersection(previous, current)); output.push(current); }
    else if (previousInside) output.push(intersection(previous, current));
  });
  points = output;
  return `${points.map((point, index) => `${index ? "L" : "M"}${point.x.toFixed(3)} ${point.y.toFixed(3)}`).join(" ")}Z`;
};

export function SymmetryTool() {
  const [grade, setGrade] = useState(1);
  const [storageReady, setStorageReady] = useState(false);
  const [section, setSection] = useState<Section>("discover");
  const [drawMode, setDrawMode] = useState<DrawMode>("free");
  const [color, setColor] = useState("#e05b72");
  const [lineWidth, setLineWidth] = useState(1.3);
  const [axis, setAxis] = useState<AxisDirection>("vertical");
  const [requestedAxisPosition, setAxisPosition] = useState(50);
  const [reflectionAngle, setReflectionAngle] = useState(45);
  const [savedAxes, setSavedAxes] = useState<SavedAxis[]>([]);
  const [center, setCenter] = useState({ x: 50, y: 50 });
  const [showGrid, setShowGrid] = useState(true);
  const [showAxis, setShowAxis] = useState(true);
  const [showKnownAxes, setShowKnownAxes] = useState(false);
  const [axisAngle, setAxisAngle] = useState(0);
  const [showMirror, setShowMirror] = useState(true);
  const [showCorrespondingPoints, setShowCorrespondingPoints] = useState(false);
  const [halfDrawing, setHalfDrawing] = useState(false);
  const [shape, setShape] = useState(0);
  const [customPolygonSides, setCustomPolygonSides] = useState(5);
  const [shapeOffset, setShapeOffset] = useState({ x: 0, y: 0 });
  const [shapeScale, setShapeScale] = useState(.3);
  const [shapeBounds, setShapeBounds] = useState<ShapeBounds>({ minX: 12, maxX: 88, minY: 12, maxY: 88 });
  const shapeDrag = useRef<{ x: number; y: number } | null>(null);
  const shapePlacementPending = useRef(true);
  const axisDrag = useRef<AxisDragState | null>(null);
  const centerDrag = useRef(false);
  const rotationDrag = useRef<{ lastPointerAngle: number; currentRotation: number } | null>(null);
  const [rotationDragging, setRotationDragging] = useState(false);
  const [rotation, setRotation] = useState(0);
  const [rotationCenterOverride, setRotationCenterOverride] = useState<{ x: number; y: number } | null>(null);
  const [selectingCenter, setSelectingCenter] = useState(false);
  const [pointAOverride, setPointAOverride] = useState<{ x: number; y: number } | null>(null);
  const pointADrag = useRef(false);
  const [centerAnimationPlaying, setCenterAnimationPlaying] = useState(false);
  const centerAnimationTimer = useRef<number | null>(null);
  const [rotationDirection, setRotationDirection] = useState<RotationDirection>("clockwise");
  const [rotationSpeed, setRotationSpeed] = useState<"slow" | "normal" | "fast">("normal");
  const [independentMirror, setIndependentMirror] = useState(false);
  const [mirrorRotation, setMirrorRotation] = useState(0);
  const [rotationPlaying, setRotationPlaying] = useState(false);
  const [showRotationTrail, setShowRotationTrail] = useState(false);
  const [showRotationOrigin, setShowRotationOrigin] = useState(false);
  const [snapRotationStops, setSnapRotationStops] = useState(true);
  const [showPointATrace, setShowPointATrace] = useState(true);
  const [rotationPrediction, setRotationPrediction] = useState<string | null>(null);
  const [rotationPredictionAnswered, setRotationPredictionAnswered] = useState(false);
  const [rotationalAngle, setRotationalAngle] = useState(90);
  const [axisGuess, setAxisGuess] = useState<AxisCount>(0);
  const [zoom, setZoom] = useState(1);
  const [strokes, setStrokes] = useState<Stroke[]>([]);
  const [undoStack, setUndoStack] = useState<Stroke[][]>([]);
  const [redoStack, setRedoStack] = useState<Stroke[][]>([]);
  const [quizIndex, setQuizIndex] = useState(0);
  const [choice, setChoice] = useState<number | null>(null);
  const [score, setScore] = useState(0);
  const [attempts, setAttempts] = useState(0);
  const [correctPredictions, setCorrectPredictions] = useState(0);
  const [randomChallenge, setRandomChallenge] = useState<RandomChallenge | null>(null);
  const [challengePrediction, setChallengePrediction] = useState<boolean | null>(null);
  const [challengeChecked, setChallengeChecked] = useState(false);
  const previousChallenge = useRef<string | null>(null);
  const scoreClaims = useRef(new Set<string>());
  const [checked, setChecked] = useState(false);
  const [help, setHelp] = useState(false);
  const [feedback, setFeedback] = useState("");
  const [lessonOpen, setLessonOpen] = useState(true);
  const [folded, setFolded] = useState(false);
  const [gridSize, setGridSize] = useState(10);
  const [reflectionGapCells, setReflectionGapCells] = useState(2);
  const [snapToGrid, setSnapToGrid] = useState(false);
  const svgRef = useRef<SVGSVGElement>(null);
  const drawingRef = useRef(false);
  const [livePath, setLivePath] = useState("");
  const pointerKind = useRef<"free" | "line">("free");
  const strokeStart = useRef<{ x: number; y: number } | null>(null);
  const reflectionGap = separatedReflectionGapFor(gridSize, reflectionGapCells);
  const useSeparatedCopies = isSeparateReflectionSection(section) && !halfDrawing && (axis === "vertical" || axis === "horizontal");
  const baseAxisRange = axisPositionRangeFor(axis, shapeBounds, shapeOffset, shapeScale, reflectionAngle, rotation);
  const placedShapeBounds = transformedShapeBounds(shapeBounds, shapeScale, rotation);
  const separatedExtent = axis === "vertical" ? placedShapeBounds.maxX - placedShapeBounds.minX : placedShapeBounds.maxY - placedShapeBounds.minY;
  const separatedRangeMin = separatedExtent + reflectionGap + 1;
  const axisPositionRange = useSeparatedCopies
    ? separatedRangeMin <= 50 ? { min: separatedRangeMin, max: 100 - separatedRangeMin } : { min: 50, max: 50 }
    : baseAxisRange;
  const axisPosition = clampAxisPosition(requestedAxisPosition, axisPositionRange);
  const unitShapeBounds = transformedShapeBounds(shapeBounds, 1, rotation);
  const shapeSpan = axis === "vertical" ? unitShapeBounds.maxX - unitShapeBounds.minX : unitShapeBounds.maxY - unitShapeBounds.minY;
  const availableShapeScale = Math.max(.1, Math.min(axisPosition, 100 - axisPosition) - reflectionGap - 1);
  const shapeScaleMax = useSeparatedCopies ? Math.max(.1, Math.min(1.5, Math.floor((availableShapeScale * .75 / Math.max(shapeSpan, .001) + 1e-8) * 20) / 20)) : section === "rotation" ? 1.1 : 1.5;
  const activeQuestion = banks[grade - 1][quizIndex % 10];
  const changeGrade = (nextGrade: number) => {
    shapePlacementPending.current = true;
    setGrade(nextGrade);
    setSection(nextGrade === 5 ? "grid" : nextGrade === 6 ? "center" : "discover");
    if (nextGrade === 6) { setCenter({ x: 50, y: 50 }); setRotation(180); setShapeScale(centralShapeScale); setShapeOffset(centralQuarterOffset({ x: 50, y: 50 })); setShowMirror(true); }
    setQuizIndex(0); setChoice(null); setChecked(false); setFeedback("");
  };
  useEffect(() => {
    try {
      const stored = localStorage.getItem("sama-symmetry-lab-v1");
      if (stored) {
        const data = JSON.parse(stored);
        const restoredCenter = data.center && Number.isFinite(data.center.x) && Number.isFinite(data.center.y) ? data.center : { x: 50, y: 50 };
        if (Array.isArray(data.strokes)) setStrokes(data.strokes.slice(-200));
        if (Array.isArray(data.savedAxes)) setSavedAxes(data.savedAxes.filter((item: unknown): item is SavedAxis => !!item && typeof item === "object" && ["vertical", "horizontal", "diagonal"].includes((item as SavedAxis).direction) && Number.isFinite((item as SavedAxis).position) && Number.isFinite((item as SavedAxis).angle)).slice(-12));
        if (Number.isInteger(data.grade) && data.grade >= 1 && data.grade <= 6) setGrade(data.grade);
        if (["vertical", "horizontal", "diagonal"].includes(data.axis)) setAxis(data.axis);
        if (Number.isFinite(data.axisPosition)) setAxisPosition(Math.max(0, Math.min(100, data.axisPosition)));
        if (Number.isFinite(data.reflectionAngle)) setReflectionAngle(data.reflectionAngle);
        if (Number.isInteger(data.customPolygonSides) && data.customPolygonSides >= 3 && data.customPolygonSides <= 12) setCustomPolygonSides(data.customPolygonSides);
        if (Number.isInteger(data.shape) && data.shape >= 0 && data.shape <= shapes.length) setShape(data.shape);
        if (data.shapeOffset && Number.isFinite(data.shapeOffset.x) && Number.isFinite(data.shapeOffset.y)) setShapeOffset({ x: data.shapeOffset.x, y: data.shapeOffset.y });
        if (Number.isFinite(data.shapeScale)) setShapeScale(Math.max(.1, Math.min(1.5, data.shapeScale)));
        if (data.shapePlacementVersion === 4) shapePlacementPending.current = false;
        else shapePlacementPending.current = true;
        if (Number.isInteger(data.rotation)) setRotation(data.rotation % 360);
        if (data.center && Number.isFinite(data.center.x) && Number.isFinite(data.center.y)) setCenter(data.center);
        if (typeof data.showGrid === "boolean") setShowGrid(data.showGrid);
        if (typeof data.showAxis === "boolean") setShowAxis(data.showAxis);
        if (typeof data.showMirror === "boolean") setShowMirror(data.showMirror);
        if ([5, 10, 15, 20].includes(data.gridSize)) setGridSize(data.gridSize);
        if (Number.isInteger(data.reflectionGapCells) && data.reflectionGapCells >= 0 && data.reflectionGapCells <= 2) setReflectionGapCells(data.reflectionGapCells);
        if (typeof data.section === "string" && sections.some((item) => item.id === data.section) && (data.section !== "center" && data.section !== "coordinates" && data.section !== "rotational" || data.grade === 6)) {
          setSection(data.section);
          if (data.section === "center") {
            setRotation(180);
            if (data.centerLayoutVersion !== 1) { setShapeScale(centralShapeScale); setShapeOffset(centralQuarterOffset(restoredCenter)); setShowMirror(true); }
          }
        }
      }
    } catch { /* Storage is optional; the lab still works without it. */ } finally { setStorageReady(true); }
  }, []);
  useEffect(() => {
    const path = svgRef.current?.querySelector<SVGPathElement>('[data-symmetry-half="source"] .symmetry-shape path');
    if (!path) return;
    const bounds = path.getBBox();
    const measuredBounds = { minX: bounds.x, maxX: bounds.x + bounds.width, minY: bounds.y, maxY: bounds.y + bounds.height };
    setShapeBounds(measuredBounds);
    if (!storageReady || !shapePlacementPending.current) return;
    if (!isSeparateReflectionSection(section) || halfDrawing || (axis !== "vertical" && axis !== "horizontal")) { shapePlacementPending.current = false; return; }
    const unitBounds = transformedShapeBounds(measuredBounds, 1, rotation);
    const span = axis === "vertical" ? unitBounds.maxX - unitBounds.minX : unitBounds.maxY - unitBounds.minY;
    const minimumPosition = Math.min(50, span * .1 + reflectionGap + 1);
    const position = clampAxisPosition(requestedAxisPosition, { min: minimumPosition, max: 100 - minimumPosition });
    const nextScale = separatedScaleFor(measuredBounds, axis, position, shapeScale, rotation, reflectionGap);
    setAxisPosition(position);
    setShapeScale(nextScale);
    setShapeOffset(separateShapeOffset(measuredBounds, axis, position, nextScale, rotation, reflectionGap));
    shapePlacementPending.current = false;
  }, [shape, customPolygonSides, section, storageReady, halfDrawing, axis, requestedAxisPosition, shapeScale, rotation, gridSize, reflectionGap]);
  useEffect(() => {
    if (Math.abs(requestedAxisPosition - axisPosition) > .05) setAxisPosition(axisPosition);
  }, [requestedAxisPosition, axisPosition]);
  useEffect(() => { if (!storageReady) return; try { localStorage.setItem("sama-symmetry-lab-v1", JSON.stringify({ grade, section, strokes: strokes.slice(-200), savedAxes, axis, axisPosition, reflectionAngle, shape, customPolygonSides, shapeOffset, shapeScale, shapePlacementVersion: 4, centerLayoutVersion: 1, rotation, center, showGrid, showAxis, showMirror, gridSize, reflectionGapCells })); } catch { /* Private browsing may disable the lab without persistence. */ } }, [grade, section, strokes, savedAxes, axis, axisPosition, reflectionAngle, shape, customPolygonSides, shapeOffset, shapeScale, rotation, center, showGrid, showAxis, showMirror, gridSize, reflectionGapCells, storageReady]);
  useEffect(() => { if (section !== "discover" && halfDrawing) setHalfDrawing(false); }, [section, halfDrawing]);
  useEffect(() => {
    if (!rotationPlaying || section !== "rotation") return;
    if (rotation >= 360) { setRotationPlaying(false); setFeedback("یک دور کامل شد؛ شکل به جای آغاز برگشت."); return; }
    const timer = window.setTimeout(() => setRotation((value) => rotationStops.find((stop) => stop > value + .01) ?? 360), rotationPlaybackMs[rotationSpeed]);
    return () => window.clearTimeout(timer);
  }, [rotationPlaying, section, rotation, rotationSpeed]);
  useEffect(() => () => { if (centerAnimationTimer.current !== null) window.clearTimeout(centerAnimationTimer.current); }, []);

  const toggleHalfDrawing = () => {
    if (halfDrawing) { setHalfDrawing(false); setFeedback("حالت رسم نیمه پایان یافت؛ محور دوباره قابل تنظیم است."); return; }
    setShowAxis(true); setShowMirror(true); setDrawMode("free"); setHalfDrawing(true);
    setFeedback("محور قرمز قفل شد. یک نیمه را بکش؛ نیمهٔ دیگر نسبت به محور انتخاب‌شده هم‌زمان قرینه می‌شود.");
  };
  const openSection = (next: Section) => {
    shapePlacementPending.current = true;
    setSection(next); setFeedback("");
    if (centerAnimationTimer.current !== null) window.clearTimeout(centerAnimationTimer.current);
    centerAnimationTimer.current = null; setCenterAnimationPlaying(false);
    if (next !== "rotation") setRotationPlaying(false);
    if (next === "center") { setRotation(180); setShapeScale(centralShapeScale); setShapeOffset(centralQuarterOffset(center)); setShowMirror(true); }
    if (next === "rotation") { setAxis("vertical"); setAxisPosition(50); setRotation(0); setRotationPlaying(false); setShowRotationTrail(false); setShowRotationOrigin(false); setShapeOffset({ x: 0, y: 0 }); setShapeScale(1); setRotationCenterOverride(null); setSelectingCenter(false); setDrawMode("select"); setRotationPrediction(null); setRotationPredictionAnswered(false); }
    if (next === "fold") { setAxis("vertical"); setAxisPosition(50); }
    if (next === "rotational") { setRotation(0); setRotationalAngle(90); setShapeOffset({ x: 0, y: 0 }); setDrawMode("select"); }
  };
  const animateCentralSymmetry = () => {
    if (centerAnimationTimer.current !== null) window.clearTimeout(centerAnimationTimer.current);
    setCenterAnimationPlaying(false); setRotation(0);
    centerAnimationTimer.current = window.setTimeout(() => {
      setCenterAnimationPlaying(true); setRotation(180);
      centerAnimationTimer.current = window.setTimeout(() => { setCenterAnimationPlaying(false); centerAnimationTimer.current = null; }, 900);
    }, 250);
  };
  const chooseRotation = (degrees: number) => { setRotationPlaying(false); setRotation(degrees); setFeedback(""); };
  const chooseShape = (nextShape: number) => {
    shapePlacementPending.current = true;
    if (centerAnimationTimer.current !== null) window.clearTimeout(centerAnimationTimer.current);
    centerAnimationTimer.current = null; setCenterAnimationPlaying(false);
    setShape(nextShape); setShapeOffset(section === "center" ? centralQuarterOffset(center) : { x: 0, y: 0 }); setAxisGuess(0); setRotation(section === "center" ? 180 : 0); setRotationCenterOverride(null); setShowCorrespondingPoints(false); setMirrorRotation(0); setRotationPlaying(false);
    if (section === "rotation") { setShapeScale(1); setRotationPrediction(null); setRotationPredictionAnswered(false); }
    else if (section === "center") setShapeScale(centralShapeScale);
    else if (isSeparateReflectionSection(section)) setShapeScale(.3);
    setFeedback("");
  };
  const stepRotation = (direction: -1 | 1) => {
    setRotationPlaying(false);
    setRotation((current) => direction > 0 ? rotationStops.find((stop) => stop > current + .01) ?? 360 : [...rotationStops].reverse().find((stop) => stop < current - .01) ?? 0);
    setFeedback("");
  };
  const toggleRotationPlayback = () => {
    if (rotationPlaying) { setRotationPlaying(false); return; }
    if (!rotationPredictionAnswered) { setFeedback("پیش از پخش، پیش‌بینی‌ات را انتخاب و بررسی کن؛ فاصلهٔ نقطهٔ A تا مرکز چه تغییری می‌کند؟"); return; }
    if (rotation >= 360) setRotation(0);
    setFeedback("");
    setRotationPlaying(true);
  };
  const checkRotationPrediction = () => {
    if (rotationPrediction === null) { setFeedback("اول پیش‌بینی کن فاصلهٔ نقطهٔ A تا مرکز دوران چه تغییری می‌کند."); return; }
    if (rotationPrediction === "ثابت می‌ماند") {
      setRotationPredictionAnswered(true);
      setFeedback("آفرین! فاصلهٔ A تا مرکز ثابت می‌ماند؛ دوران فقط جهت نقطه را عوض می‌کند.");
    } else {
      setRotationPredictionAnswered(false);
      setFeedback("هنوز نه؛ شکل را حول مرکز ثابت می‌چرخانیم. آیا فاصلهٔ نقطهٔ A از مرکز تغییر می‌کند؟");
    }
  };
  const commit = (next: Stroke[]) => { setUndoStack((items) => [...items.slice(-29), strokes]); setRedoStack([]); setStrokes(next); };
  const saveCurrentAxis = () => {
    const candidate: SavedAxis = { direction: axis, position: axisPosition, angle: reflectionAngle };
    if (savedAxes.some((item) => item.direction === candidate.direction && Math.abs(item.position - candidate.position) < .5 && (candidate.direction !== "diagonal" || Math.abs(item.angle - candidate.angle) < .5))) { setFeedback("این محور قبلاً ثبت شده است."); return; }
    setSavedAxes((items) => [...items, candidate].slice(-12));
    setFeedback("محور ثبت شد و روی بوم باقی می‌ماند.");
  };
  const removeLastSavedAxis = () => { setSavedAxes((items) => items.slice(0, -1)); setFeedback("آخرین محور ثبت‌شده حذف شد."); };
  const point = (event: React.PointerEvent<SVGSVGElement>) => {
    const svg = svgRef.current, matrix = svg?.getScreenCTM();
    if (svg && matrix) { const local = new DOMPoint(event.clientX, event.clientY).matrixTransform(matrix.inverse()); return { x: Math.max(0, Math.min(100, local.x)), y: Math.max(0, Math.min(100, local.y)) }; }
    const box = svg?.getBoundingClientRect(); if (!box) return { x: 0, y: 0 };
    return { x: Math.max(0, Math.min(100, (event.clientX - box.left) / box.width * 100)), y: Math.max(0, Math.min(100, (event.clientY - box.top) / box.height * 100)) };
  };
  const rotationPointerAngle = (p: { x: number; y: number }, pivot = { x: 50, y: 50 }) => (Math.atan2(p.x - pivot.x, pivot.y - p.y) * 180 / Math.PI + 360) % 360;
  const drawingPoint = (event: React.PointerEvent<SVGSVGElement>) => {
    const p = point(event); if (!snapToGrid) return p;
    const step = 100 / gridSize;
    return { x: Math.max(0, Math.min(100, Math.round(p.x / step) * step)), y: Math.max(0, Math.min(100, Math.round(p.y / step) * step)) };
  };
  const startDrawing = (event: React.PointerEvent<SVGSVGElement>) => {
    const target = event.target as Element;
    if (selectingCenter && (section === "center" || section === "rotation")) { event.preventDefault(); const p = point(event); if (section === "center") setCenter(p); else setRotationCenterOverride(p); setSelectingCenter(false); setFeedback("مرکز دوران در نقطهٔ انتخاب‌شده قرار گرفت."); return; }
    if (target.closest("[data-point-a-handle]") && showCorrespondingPoints) { event.preventDefault(); event.currentTarget.setPointerCapture(event.pointerId); pointADrag.current = true; setPointAOverride(point(event)); return; }
    if (section === "center" && target.closest("[data-center-handle]")) { event.preventDefault(); event.currentTarget.setPointerCapture(event.pointerId); centerDrag.current = true; return; }
    if (section === "rotation") {
      if (target.closest("[data-rotation-handle], [data-rotation-active]")) {
        event.preventDefault(); event.currentTarget.setPointerCapture(event.pointerId);
        rotationDrag.current = { lastPointerAngle: rotationPointerAngle(point(event), rotationCenter), currentRotation: rotation };
        setRotationDragging(true); setRotationPlaying(false); setFeedback("");
      }
      return;
    }
    if (section !== "center" && showAxis && !halfDrawing && target.closest(".symmetry-board-axis")) {
      event.preventDefault(); event.currentTarget.setPointerCapture(event.pointerId);
      const p = point(event), axisLineAngle = axis === "vertical" ? 90 : axis === "horizontal" ? 0 : reflectionAngle;
      if (target.closest(".symmetry-axis-endpoint")) {
        const pivot = axisGeometry(axis, axisPosition, reflectionAngle).point;
        const radians = axisLineAngle * Math.PI / 180, nx = -Math.sin(radians), ny = Math.cos(radians);
        const initialPosition = Math.max(0, Math.min(100, 50 + (pivot.x - 50) * nx + (pivot.y - 50) * ny));
        axisDrag.current = { mode: "rotate", pivot, pointerStartAngle: Math.atan2(p.y - pivot.y, p.x - pivot.x) * 180 / Math.PI, lineStartAngle: axisLineAngle };
        setAxis("diagonal"); setReflectionAngle(axisLineAngle); setAxisPosition(initialPosition);
      } else {
        axisDrag.current = { mode: "move", direction: axis, startPosition: axisPosition, startPoint: p, angle: axisLineAngle };
      }
      return;
    }
    if (drawMode === "select") { if (target.closest(".symmetry-shape")) { event.preventDefault(); event.currentTarget.setPointerCapture(event.pointerId); const p = point(event); shapeDrag.current = { x: p.x - shapeOffset.x, y: p.y - shapeOffset.y }; } return; }
    if (section === "quiz" || section === "games") return;
    event.preventDefault(); event.currentTarget.setPointerCapture(event.pointerId);
    if (drawMode === "erase") { const p = point(event); let nearest = -1, distance = Number.POSITIVE_INFINITY; strokes.forEach((stroke, index) => { const d = distanceToPolyline(p, stroke.d); if (d < distance) { distance = d; nearest = index; } }); if (nearest >= 0 && distance < 5) commit(strokes.filter((_, index) => index !== nearest)); return; }
    const p = drawingPoint(event); setLivePath(`M${p.x.toFixed(2)} ${p.y.toFixed(2)} L${p.x.toFixed(2)} ${p.y.toFixed(2)}`); strokeStart.current = p; pointerKind.current = drawMode; drawingRef.current = true;
  };
  const moveDrawing = (event: React.PointerEvent<SVGSVGElement>) => {
    if (pointADrag.current) { setPointAOverride(point(event)); return; }
    if (centerDrag.current) { const p = point(event); setCenter({ x: Math.max(5, Math.min(95, p.x)), y: Math.max(5, Math.min(95, p.y)) }); return; }
    if (axisDrag.current) {
      const p = point(event);
      if (axisDrag.current.mode === "rotate") {
        const drag = axisDrag.current;
        const pointerAngle = Math.atan2(p.y - drag.pivot.y, p.x - drag.pivot.x) * 180 / Math.PI;
        let delta = pointerAngle - drag.pointerStartAngle;
        if (delta > 90) delta -= 180;
        if (delta < -90) delta += 180;
        const degrees = ((drag.lineStartAngle + delta) % 180 + 180) % 180;
        const radians = degrees * Math.PI / 180, nx = -Math.sin(radians), ny = Math.cos(radians);
        setReflectionAngle(degrees);
        setAxisPosition(Math.max(0, Math.min(100, 50 + (drag.pivot.x - 50) * nx + (drag.pivot.y - 50) * ny)));
      } else {
        const { direction, startPosition, startPoint, angle } = axisDrag.current;
        const radians = angle * Math.PI / 180, nx = -Math.sin(radians), ny = Math.cos(radians);
        const delta = direction === "vertical" ? p.x - startPoint.x : direction === "horizontal" ? p.y - startPoint.y : (p.x - startPoint.x) * nx + (p.y - startPoint.y) * ny;
        const nextPosition = useSeparatedCopies ? clampAxisPosition(startPosition + delta, axisPositionRange) : Math.max(0, Math.min(100, startPosition + delta));
        setAxisPosition(nextPosition);
        if (useSeparatedCopies && (direction === "vertical" || direction === "horizontal")) setShapeOffset(separateShapeOffset(shapeBounds, direction, nextPosition, shapeScale, rotation, reflectionGap));
        if (direction !== axis) setAxis(direction);
      }
      return;
    }
    if (shapeDrag.current) {
      const p = point(event), desired = { x: p.x - shapeDrag.current.x, y: p.y - shapeDrag.current.y };
      const nextOffset = useSeparatedCopies
        ? clampShapeOffsetToSide(desired, shapeBounds, axis, axisPosition, shapeScale, rotation, reflectionGap)
        : (() => { const bounds = transformedShapeBounds(shapeBounds, shapeScale, rotation); return { x: Math.max(-bounds.minX, Math.min(100 - bounds.maxX, desired.x)), y: Math.max(-bounds.minY, Math.min(100 - bounds.maxY, desired.y)) }; })();
      setShapeOffset(nextOffset); return;
    }
    if (rotationDrag.current) {
      const pointerAngle = rotationPointerAngle(point(event), rotationCenter);
      let delta = pointerAngle - rotationDrag.current.lastPointerAngle;
      if (delta > 180) delta -= 360;
      if (delta < -180) delta += 360;
      const direction = rotationDirection === "clockwise" ? 1 : -1;
      const rawRotation = Math.max(0, Math.min(360, rotationDrag.current.currentRotation + delta * direction));
      const nearestStop = rotationStops.reduce((closest, stop) => Math.abs(stop - rawRotation) < Math.abs(closest - rawRotation) ? stop : closest, rotationStops[0]);
      const nextRotation = snapRotationStops && Math.abs(nearestStop - rawRotation) <= 7 ? nearestStop : rawRotation;
      rotationDrag.current = { lastPointerAngle: pointerAngle, currentRotation: rawRotation };
      setRotation(nextRotation);
      return;
    }
    if (!drawingRef.current) return;
    const p = drawingPoint(event);
    const nextPath = pointerKind.current === "line" && strokeStart.current
      ? `M${strokeStart.current.x.toFixed(2)} ${strokeStart.current.y.toFixed(2)} L${p.x.toFixed(2)} ${p.y.toFixed(2)}`
      : `${livePath} L${p.x.toFixed(2)} ${p.y.toFixed(2)}`;
    setLivePath(nextPath);
  };
  const finishDrawing = () => { if (pointADrag.current) { pointADrag.current = false; return; } if (centerDrag.current) { centerDrag.current = false; return; } if (axisDrag.current) { axisDrag.current = null; return; } if (shapeDrag.current) { shapeDrag.current = null; return; } if (rotationDrag.current) { rotationDrag.current = null; setRotationDragging(false); return; } if (!drawingRef.current) return; drawingRef.current = false; const d = livePath; setLivePath(""); if (d) commit([...strokes, { d, color, width: lineWidth, mode: pointerKind.current }]); };
  const clear = () => { if (!strokes.length) return; commit([]); setFeedback("صفحه پاک شد؛ می‌توانی با برگشت آن را برگردانی."); };
  const awardScore = (key: string) => { if (scoreClaims.current.has(key)) return; scoreClaims.current.add(key); setScore((value) => value + 1); };
  const resetAxis = () => { setAxis("vertical"); setAxisPosition(50); setReflectionAngle(45); setShowAxis(true); setFolded(false); if (isSeparateReflectionSection(section)) { shapePlacementPending.current = true; setShapeOffset({ x: 0, y: 0 }); } setFeedback("محور به حالت عمودی و مرکزی برگشت؛ رسم‌ها و تمرین‌های قبلی حفظ شدند."); };
  const resetCenter = () => { setCenter({ x: 50, y: 50 }); setRotationCenterOverride(null); setSelectingCenter(false); setFeedback("مرکز دوران به نقطهٔ آغاز برگشت."); };
  const recordAttempt = (correct: boolean) => { setAttempts((value) => value + 1); if (correct) setCorrectPredictions((value) => value + 1); };
  const startRandomChallenge = () => {
    const indexOf = (name: string) => shapes.findIndex((item) => item.name === name);
    const candidates = ([
      { shape: indexOf("مربع"), axis: "vertical", position: 50, angle: 90, answer: true, difficulty: "آسان", prompt: "آیا مربع با بازتاب نسبت به محور عمودیِ وسط، بر خودش منطبق می‌شود؟" },
      { shape: indexOf("مربع"), axis: "diagonal", position: 50, angle: 22, answer: false, difficulty: "دشوار", prompt: "آیا مربع با بازتاب نسبت به محور مورب ۲۲ درجه، بر خودش منطبق می‌شود؟" },
      { shape: indexOf("مستطیل"), axis: "diagonal", position: 50, angle: 45, answer: false, difficulty: "متوسط", prompt: "آیا مستطیلِ غیرمربع با بازتاب نسبت به قطر ۴۵ درجه، بر خودش منطبق می‌شود؟" },
      { shape: indexOf("مثلث متساوی‌الساقین"), axis: "vertical", position: 50, angle: 90, answer: true, difficulty: "آسان", prompt: "آیا مثلث متساوی‌الساقین با بازتاب نسبت به محور عمودی، بر خودش منطبق می‌شود؟" },
      { shape: indexOf("مثلث متساوی‌الساقین"), axis: "horizontal", position: 50, angle: 0, answer: false, difficulty: "متوسط", prompt: "آیا مثلث متساوی‌الساقین با بازتاب نسبت به محور افقی، بر خودش منطبق می‌شود؟" },
      { shape: indexOf("متوازی‌الأضلاع"), axis: "vertical", position: 50, angle: 90, answer: false, difficulty: "دشوار", prompt: "آیا متوازی‌الأضلاع معمولی با بازتاب نسبت به محور عمودی، بر خودش منطبق می‌شود؟" },
      { shape: indexOf("ذوزنقهٔ متساوی‌الساقین"), axis: "vertical", position: 50, angle: 90, answer: true, difficulty: "متوسط", prompt: "آیا ذوزنقهٔ متساوی‌الساقین با بازتاب نسبت به محور عمودی، بر خودش منطبق می‌شود؟" },
      { shape: indexOf("نامتقارن"), axis: "horizontal", position: 50, angle: 0, answer: false, difficulty: "آسان", prompt: "آیا این چندضلعی نامتقارن با بازتاب نسبت به محور افقی، بر خودش منطبق می‌شود؟" },
    ] satisfies Omit<RandomChallenge, "id">[]).filter((item) => item.shape >= 0);
    const pool = candidates.filter((item) => `${item.shape}:${item.axis}:${item.angle}` !== previousChallenge.current);
    const selected = (pool.length ? pool : candidates)[Math.floor(Math.random() * (pool.length || candidates.length))];
    const id = `${selected.shape}:${selected.axis}:${selected.angle}`;
    previousChallenge.current = id;
    setSection("axes"); setShape(selected.shape); setAxis(selected.axis); setAxisPosition(selected.position); setReflectionAngle(selected.angle); setShapeOffset({ x: 0, y: 0 }); setShapeScale(.78); setShowAxis(true); setShowMirror(true); setShowCorrespondingPoints(false); setDrawMode("select");
    setRandomChallenge({ ...selected, id }); setChallengePrediction(null); setChallengeChecked(false); setFeedback(`چالش ${selected.difficulty}: اول پیش‌بینی کن، بعد تصویر را روی بوم بررسی کن.`);
  };
  const submitRandomChallenge = () => {
    if (!randomChallenge || challengePrediction === null) { setFeedback("پیش از آزمایش، یکی از دو پیش‌بینی را انتخاب کن."); return; }
    setChallengeChecked(true); recordAttempt(challengePrediction === randomChallenge.answer);
    setFeedback(challengePrediction === randomChallenge.answer
      ? `آفرین! پیش‌بینی‌ات درست بود. ${randomChallenge.answer ? "تصویر قرینه دقیقاً بر شکل منطبق شد." : "تصویر قرینه بر شکل منطبق نشد."}`
      : `این بار پیش‌بینی درست نبود. نتیجهٔ آزمایش: ${randomChallenge.answer ? "تصویر قرینه بر شکل منطبق می‌شود." : "تصویر قرینه بر شکل منطبق نمی‌شود."}`);
  };
  const undo = () => { if (!undoStack.length) return; setRedoStack((items) => [...items, strokes]); setStrokes(undoStack.at(-1)!); setUndoStack((items) => items.slice(0, -1)); };
  const redo = () => { if (!redoStack.length) return; setUndoStack((items) => [...items, strokes]); setStrokes(redoStack.at(-1)!); setRedoStack((items) => items.slice(0, -1)); };
  const checkAnswer = () => {
    if (section === "axes") {
      const expected = selectedShape.axes;
      const correct = axisGuess === expected;
      recordAttempt(correct);
      setFeedback(correct ? `آفرین! ${selectedShape.name} ${countLabel(expected)} محور تقارن دارد.` : `دوباره بررسی کن؛ ${selectedShape.name} ${countLabel(expected)} محور تقارن دارد.`);
      if (correct) awardScore(`axes:${grade}:${shape}`);
      return;
    }
    if (section === "center") {
      const centerMatches = Math.abs(center.x - (pointAForPair.x + pointAPrime.x) / 2) < .6 && Math.abs(center.y - (pointAForPair.y + pointAPrime.y) / 2) < .6;
      const correct = selectedShape.center && centerMatches && rotation === 180;
      recordAttempt(correct);
      if (correct) awardScore(`center:${grade}:${shape}`);
      setFeedback(correct ? "درست است؛ دوران ۱۸۰ درجه حول مرکز انتخاب‌شده، هر نقطه را به نقطهٔ متناظرِ طرف مقابل می‌رساند و مرکز میان آن دو است." : !selectedShape.center ? `${selectedShape.name} مرکز تقارن ندارد؛ بازتاب محوری با دوران نیم‌دور فرق می‌کند.` : !centerMatches ? "مرکز باید دقیقاً وسط دو نقطهٔ متناظر باشد؛ شکل را ۱۸۰ درجه بچرخان." : "شکل مرکز تقارن دارد؛ تصویر را دقیقاً ۱۸۰ درجه بچرخان.");
      return;
    }
    if (section === "rotational") {
      const order = rotationalOrderFor(selectedShape);
      const correct = order === "infinite" || (typeof order === "number" && order > 1 && Math.abs(rotationalAngle / (360 / order) - Math.round(rotationalAngle / (360 / order))) < .01);
      recordAttempt(correct);
      if (correct) awardScore(`rotational:${grade}:${shape}:${rotationalAngle}`);
      setFeedback(correct ? `آفرین! چرخش ${fa(rotationalAngle)} درجه، ${selectedShape.name} را بر خودش منطبق می‌کند.` : `${selectedShape.name} با چرخش ${fa(rotationalAngle)} درجه بر خودش منطبق نمی‌شود؛ مرکز را ثابت نگه دار و دوباره بررسی کن.`);
      return;
    }
    if (choice === null) { setFeedback("اول یک پاسخ را انتخاب کن."); return; }
    setChecked(true);
    const ok = choice === activeQuestion.answer;
    recordAttempt(ok);
    if (ok) awardScore(`quiz:${grade}:${quizIndex}`);
    setFeedback(ok ? `آفرین! ${activeQuestion.explain}` : `این بار نه؛ ${activeQuestion.explain}`);
  };
  const nextQuestion = () => { setQuizIndex((i) => (i + 1) % 10); setChoice(null); setChecked(false); setFeedback(""); };
  const restart = () => { shapePlacementPending.current = true; setQuizIndex(0); setChoice(null); setChecked(false); setScore(0); setAttempts(0); setCorrectPredictions(0); scoreClaims.current.clear(); setRandomChallenge(null); setChallengePrediction(null); setChallengeChecked(false); setFeedback(""); setStrokes([]); setUndoStack([]); setRedoStack([]); setSavedAxes([]); setAxis("vertical"); setAxisPosition(50); setReflectionAngle(45); setCenter({ x: 50, y: 50 }); setRotationCenterOverride(null); setSelectingCenter(false); setPointAOverride(null); setAxisGuess(0); setShape(0); setCustomPolygonSides(5); setShapeOffset(section === "center" ? centralQuarterOffset({ x: 50, y: 50 }) : { x: 0, y: 0 }); setShapeScale(section === "center" ? centralShapeScale : isSeparateReflectionSection(section) ? .3 : 1); setRotation(section === "center" ? 180 : 0); setMirrorRotation(0); setIndependentMirror(false); setRotationSpeed("normal"); setRotationPlaying(false); setRotationDirection("clockwise"); setShowRotationTrail(false); setShowRotationOrigin(false); setSnapRotationStops(true); setShowPointATrace(true); setRotationPrediction(null); setRotationPredictionAnswered(false); setFolded(false); setHalfDrawing(false); };
  const toggleFullscreen = () => { const el = svgRef.current?.closest(".symmetry-workbench"); if (!document.fullscreenElement) void el?.requestFullscreen?.(); else void document.exitFullscreen?.(); };
  const currentAxisGeometry = axisGeometry(axis, axisPosition, reflectionAngle);
  const lineAngle = currentAxisGeometry.angle;
  const reflectionLinePoint = currentAxisGeometry.point;
  const axisLine = currentAxisGeometry.line;
  const savedAxisLines = savedAxes.map((item) => axisGeometry(item.direction, item.position, item.angle).line);
  const mirroredTransform = axis === "diagonal" ? reflectionMatrixTransform(reflectionLinePoint, lineAngle) : reflectionTransform(axis, axisPosition);
  const customPolygon: LabShape = { name: "چندضلعی دلخواه", path: regularPolygonPath(customPolygonSides), axes: customPolygonSides, center: customPolygonSides % 2 === 0, pointA: { x: 50, y: 13 }, regularSides: customPolygonSides };
  const selectedShape = shape === shapes.length ? customPolygon : shapes[shape] ?? shapes[0];
  const appliedRotationAngle = section === "rotation" && rotationDirection === "counterclockwise" ? -rotation : rotation;
  const rotationCenter = rotationCenterOverride ?? { x: 50 + shapeOffset.x, y: 50 + shapeOffset.y };
  const shapeGroupTransform = section === "rotation"
    ? `translate(${rotationCenter.x} ${rotationCenter.y}) rotate(${appliedRotationAngle}) translate(${-rotationCenter.x} ${-rotationCenter.y}) translate(${shapeOffset.x} ${shapeOffset.y}) translate(50 50) scale(${shapeScale}) translate(-50 -50)`
    : `translate(${shapeOffset.x} ${shapeOffset.y}) translate(50 50) ${section === "center" ? "" : `rotate(${rotation}) `}scale(${shapeScale}) translate(-50 -50)`;
  const localCenter = { x: 50 + (center.x - 50 - shapeOffset.x) / shapeScale, y: 50 + (center.y - 50 - shapeOffset.y) / shapeScale };
  const centerTransform = rotationTransform(localCenter, rotation);
  const knownAxes = shapeAxisLines(selectedShape, axisAngle);
  const activeSections = sections.filter((item) => (grade === 6 || item.id !== "center") && (grade === 6 || item.id !== "coordinates") && (grade === 6 || item.id !== "rotational"));
  const visibleSectionGroups = sectionGroups.map((group) => ({ ...group, sections: activeSections.filter((item) => group.sectionIds.includes(item.id)) })).filter((group) => group.sections.length > 0);
  const currentSectionGroup = visibleSectionGroups.find((group) => group.sections.some((item) => item.id === section)) ?? visibleSectionGroups[0]!;
  const currentRotationalOrder = rotationalOrderFor(selectedShape);
  const rotationMilestone = rotationStops.includes(rotation) ? rotationStopLabel(rotation) : `چرخش ${fa(rotation)} درجه`;
  const rotationTrailStops = rotationStops.filter((degrees) => degrees > 0 && degrees < rotation);
  const transformAtRotation = (degrees: number) => `translate(${rotationCenter.x} ${rotationCenter.y}) rotate(${rotationDirection === "clockwise" ? degrees : -degrees}) translate(${-rotationCenter.x} ${-rotationCenter.y}) translate(${shapeOffset.x} ${shapeOffset.y}) translate(50 50) scale(${shapeScale}) translate(-50 -50)`;
  const rotationRadians = appliedRotationAngle * Math.PI / 180;
  const rotationRayPoint = { x: rotationCenter.x + 39 * Math.sin(rotationRadians), y: rotationCenter.y - 39 * Math.cos(rotationRadians) };
  const pointAStart = { x: 50 + shapeOffset.x + (selectedShape.pointA.x - 50) * shapeScale, y: 50 + shapeOffset.y + (selectedShape.pointA.y - 50) * shapeScale };
  const pointARadius = Math.hypot(pointAStart.x - rotationCenter.x, pointAStart.y - rotationCenter.y);
  const pointAtAngle = (angle: number) => { const radians = angle * Math.PI / 180, dx = pointAStart.x - rotationCenter.x, dy = pointAStart.y - rotationCenter.y; return { x: rotationCenter.x + dx * Math.cos(radians) - dy * Math.sin(radians), y: rotationCenter.y + dx * Math.sin(radians) + dy * Math.cos(radians) }; };
  const pointACurrent = pointAtAngle(rotationRadians * 180 / Math.PI);
  const pointAUnrotated = { x: 50 + (selectedShape.pointA.x - 50) * shapeScale, y: 50 + (selectedShape.pointA.y - 50) * shapeScale };
  const pointARotation = section === "center" ? 0 : rotation * Math.PI / 180;
  const pointAOnShape = pointAOverride ?? { x: 50 + shapeOffset.x + (pointAUnrotated.x - 50) * Math.cos(pointARotation) - (pointAUnrotated.y - 50) * Math.sin(pointARotation), y: 50 + shapeOffset.y + (pointAUnrotated.x - 50) * Math.sin(pointARotation) + (pointAUnrotated.y - 50) * Math.cos(pointARotation) };
  const pointAForPair = section === "rotation" ? pointACurrent : pointAOnShape;
  const axisNormal = { x: -Math.sin(lineAngle * Math.PI / 180), y: Math.cos(lineAngle * Math.PI / 180) };
  const axisSignedDistance = (point: { x: number; y: number }) => (point.x - reflectionLinePoint.x) * axisNormal.x + (point.y - reflectionLinePoint.y) * axisNormal.y;
  const pointAPrime = section === "center"
    ? { x: center.x * 2 - pointAForPair.x, y: center.y * 2 - pointAForPair.y }
    : section === "rotation" ? pointAForPair : { x: pointAForPair.x - 2 * axisSignedDistance(pointAForPair) * axisNormal.x, y: pointAForPair.y - 2 * axisSignedDistance(pointAForPair) * axisNormal.y };
  const pointAAxisFoot = { x: pointAForPair.x - axisSignedDistance(pointAForPair) * axisNormal.x, y: pointAForPair.y - axisSignedDistance(pointAForPair) * axisNormal.y };
  const correspondingDistance = Math.hypot(pointAForPair.x - pointAPrime.x, pointAForPair.y - pointAPrime.y);
  const pointAArcPath = Math.abs(appliedRotationAngle) < .01 ? "" : Math.abs(appliedRotationAngle) >= 359.99
    ? (() => { const halfway = pointAtAngle(appliedRotationAngle / 2); return `M${pointAStart.x} ${pointAStart.y} A${pointARadius} ${pointARadius} 0 0 ${appliedRotationAngle > 0 ? 1 : 0} ${halfway.x} ${halfway.y} A${pointARadius} ${pointARadius} 0 0 ${appliedRotationAngle > 0 ? 1 : 0} ${pointACurrent.x} ${pointACurrent.y}`; })()
    : `M${pointAStart.x} ${pointAStart.y} A${pointARadius} ${pointARadius} 0 ${Math.abs(appliedRotationAngle) > 180 ? 1 : 0} ${appliedRotationAngle > 0 ? 1 : 0} ${pointACurrent.x} ${pointACurrent.y}`;
  const exportPng = async () => {
    const node = svgRef.current?.closest(".symmetry-board-wrap") as HTMLElement | null;
    if (!node) return;
    try { const dataUrl = await toPng(node, { cacheBust: true, pixelRatio: 2, backgroundColor: "#fffefa" }); const link = document.createElement("a"); link.download = "آزمایشگاه-تقارن.png"; link.href = dataUrl; link.click(); setFeedback("تصویر بوم با موفقیت ذخیره شد."); }
    catch { setFeedback("خروجی تصویر آماده نشد؛ دوباره تلاش کن یا از چاپ مرورگر استفاده کن."); }
  };

  return <div className="tool-workbench symmetry-workbench" dir="rtl">
    <div className="symmetry-hero"><div><span className="symmetry-eyebrow">تختهٔ هوشمند ریاضی · سما سروستان</span><h2>آزمایشگاه تعاملی تقارن</h2><p>ببین، رسم کن، تا بزن و قرینه‌ها را کشف کن.</p></div><button className="symmetry-icon-btn" type="button" aria-label="نمایش تمام‌صفحه" title="تمام‌صفحه" onClick={toggleFullscreen}><Expand size={19}/></button></div>
    <div className="symmetry-gradebar" role="group" aria-label="انتخاب پایه"><label className="symmetry-grade-select"><span>پایهٔ تحصیلی</span><select aria-label="انتخاب پایه" value={grade} onChange={(event) => changeGrade(Number(event.target.value))}>{grades.map((label, index) => <option key={label} value={index + 1}>پایهٔ {fa(index + 1)} · {label}</option>)}</select></label><span className="symmetry-active-lesson" aria-live="polite">{currentSectionGroup.title === sections.find((item) => item.id === section)?.title ? currentSectionGroup.title : `${currentSectionGroup.title} · ${sections.find((item) => item.id === section)?.title}`}</span></div>
    <div className="symmetry-tabs" role="tablist" aria-label="موضوع‌های اصلی آزمایشگاه">{visibleSectionGroups.map((group) => <button type="button" role="tab" aria-selected={currentSectionGroup.id === group.id} key={group.id} className={currentSectionGroup.id === group.id ? "is-active" : ""} onClick={() => openSection(group.sections.some((item) => item.id === section) ? section : group.sections[0].id)}>{group.icon} <span>{group.title}</span></button>)}</div>
    {currentSectionGroup.sections.length > 1 && <div className="symmetry-subtabs" role="tablist" aria-label={`زیربخش‌های ${currentSectionGroup.title}`}>{currentSectionGroup.sections.map((item) => <button type="button" role="tab" aria-selected={section === item.id} key={item.id} className={section === item.id ? "is-active" : ""} onClick={() => openSection(item.id)}>{item.icon} <span>{item.title}</span></button>)}</div>}
    <div className={`symmetry-toolbar${section === "coordinates" || section === "rotational" || section === "rotation" ? " is-hidden" : ""}`} aria-label="ابزارهای رسم">
      {[{ id: "select" as const, title: "انتخاب و جابه‌جایی", icon: <Shapes size={17}/> }, { id: "free" as const, title: "رسم آزاد", icon: <Pencil size={17}/> }, { id: "line" as const, title: "خط مستقیم", icon: <Minus size={17}/> }, { id: "erase" as const, title: "پاک‌کن", icon: <Eraser size={17}/> }].map((item) => <button type="button" key={item.id} className={drawMode === item.id ? "is-active" : ""} aria-label={item.title} onClick={() => setDrawMode(item.id)}>{item.icon}<span>{item.title}</span></button>)}
      <label className="symmetry-color" title="رنگ قلم"><input aria-label="رنگ قلم" type="color" value={color} onChange={(e) => setColor(e.target.value)}/><span>رنگ</span></label>
      <label className="symmetry-width">ضخامت<input aria-label="ضخامت خط" type="range" min="0.5" max="4" step="0.5" value={lineWidth} onChange={(e) => setLineWidth(Number(e.target.value))}/></label>
      <button type="button" aria-label="برگشت" disabled={!undoStack.length} onClick={undo}><Undo2 size={17}/></button><button type="button" aria-label="تکرار" disabled={!redoStack.length} onClick={redo}><Redo2 size={17}/></button>
      <button type="button" aria-label="کوچک‌نمایی" onClick={() => setZoom((z) => Math.max(.7, z - .1))}><ZoomOut size={17}/></button><span className="symmetry-zoom">{fa(Math.round(zoom * 100))}٪</span><button type="button" aria-label="بزرگ‌نمایی" onClick={() => setZoom((z) => Math.min(1.4, z + .1))}><ZoomIn size={17}/></button>
      <button type="button" onClick={() => setShowGrid((v) => !v)} aria-pressed={showGrid}><Grid2X2 size={17}/> شبکه</button><button type="button" onClick={() => setShowAxis((v) => !v)} aria-pressed={showAxis} disabled={halfDrawing}>محور</button><button type="button" className="symmetry-clear" onClick={clear}>پاک‌کردن</button>
    </div>
    <div className="symmetry-content">
      <section className={`symmetry-stage-card${section === "rotation" ? " is-rotation-lesson" : ""}${rotationPlaying ? " is-rotation-playing" : ""}`}>
        <div className="symmetry-stage-heading">
          <div><strong>{section === "quiz" ? "آزمون تقارن" : section === "games" ? "بازی‌های تقارن" : section === "rotation" ? "آزمایشگاه دوران" : section === "rotational" ? "تقارن چرخشی" : section === "center" ? "تقارن مرکزی و مرکز تقارن" : section === "coordinates" ? "تقارن در صفحهٔ مختصات" : `پایهٔ ${fa(grade)} · ${grades[grade - 1]}`}</strong><small>{section === "center" ? "نیم‌دور (۱۸۰ درجه) حول یک نقطه؛ نقطهٔ مرکز، وسط فاصلهٔ هر جفت نقطهٔ متناظر است." : section === "rotation" ? "شکل را حول مرکز ثابت بچرخان و مسیر آن را از یک‌چهارم دور تا یک دور کامل دنبال کن." : section === "rotational" ? "شکل را حول مرکز بچرخان؛ آیا پیش از یک دور کامل دوباره دقیقاً روی خودش می‌افتد؟" : section === "coordinates" ? "مختصات رأس‌ها و تصویر قرینه را روی شبکه دنبال کن." : halfDrawing ? "محور قرمز ثابت است؛ نیمهٔ چپ را بکش تا نیمهٔ راست آینه‌ای ساخته شود." : "روی بوم رسم کن؛ تصویر قرینه هم‌زمان نمایش داده می‌شود."}</small></div>
          <div className="symmetry-stage-actions"><button type="button" onClick={exportPng} aria-label="ذخیرهٔ بوم به صورت PNG" title="ذخیرهٔ تصویر"><Download size={17}/></button><button type="button" onClick={() => window.print()} aria-label="چاپ فعالیت" title="چاپ"><Printer size={17}/></button><button type="button" onClick={() => setHelp((v) => !v)} aria-label="راهنمای آموزشی"><HelpCircle size={18}/></button><button type="button" onClick={restart} aria-label="شروع دوبارهٔ فعالیت" title="شروع دوباره"><RotateCcw size={17}/></button></div>
        </div>
        {section === "discover" && <div className="symmetry-practice-actions" role="group" aria-label="انتخاب روش تمرین"><div><strong>محور قرمز و شکل آماده‌اند.</strong><span>تا زدن کاغذ، بازتاب را انیمیشنی نشان می‌دهد؛ رسم نیمه هم‌زمان قرینه می‌سازد.</span></div><button type="button" className={`symmetry-half-draw ${halfDrawing ? "is-active" : ""}`} onClick={toggleHalfDrawing} aria-pressed={halfDrawing}>{halfDrawing ? "پایان رسم نیمه" : "قفل محور و رسم نیمه"}</button><button type="button" className="symmetry-fold-start" onClick={() => { setSection("fold"); setFolded(true); setFeedback("کاغذ روی محور قرمز تا شد؛ با «بازکردن کاغذ» می‌توانی دوباره آن را باز کنی."); }}>تا زدن کاغذ</button></div>}
        {help && <div className="symmetry-help"><strong>راهنمای فعالیت</strong><span>{halfDrawing ? "محور قرمز انتخاب‌شده قفل است. در یکی از دو سوی آن رسم کن؛ هر نقطه در سوی دیگر با فاصلهٔ برابر بازتاب می‌شود. با «پایان رسم نیمه» تنظیم محور دوباره فعال می‌شود." : "ابزار رسم را انتخاب کن و در یک سوی خط قرمز بکش. هر نقطه در سوی دیگر با فاصلهٔ برابر بازتاب می‌شود. خط محور را می‌توانی با لغزنده جابه‌جا کنی. در حالت تقارن مرکزی، هر نقطه را ۱۸۰ درجه حول مرکز می‌چرخانیم."}</span></div>}
        {section === "rotation" && <div className="symmetry-rotation-panel" aria-label="فعالیت مرحله‌به‌مرحلهٔ دوران" data-rotation-angle={rotation}>
          <div className="symmetry-rotation-panel__top"><div className="symmetry-rotation-panel__intro"><strong>شکل را بچرخان؛ مسیرش را ببین</strong><span>مرکز ثابت می‌ماند. خود شکل یا دستگیرهٔ بنفش را بکش؛ با کلیدهای جهت هم می‌توانی زاویه را تغییر دهی.</span></div><div className="symmetry-rotation-directions" role="group" aria-label="جهت دوران"><button type="button" aria-pressed={rotationDirection === "clockwise"} onClick={() => { setRotationDirection("clockwise"); setRotationPlaying(false); }}>ساعت‌گرد ↻</button><button type="button" aria-pressed={rotationDirection === "counterclockwise"} onClick={() => { setRotationDirection("counterclockwise"); setRotationPlaying(false); }}>پادساعت‌گرد ↺</button></div></div>
          <div className="symmetry-rotation-center-tools"><button type="button" aria-pressed={selectingCenter} onClick={() => setSelectingCenter((value) => !value)}>{selectingCenter ? "اکنون روی بوم نقطهٔ مرکز را بزن" : "انتخاب مرکز با کلیک روی بوم"}</button><button type="button" onClick={resetCenter}>بازگرداندن مرکز</button><span>مرکز: ({fa(Math.round(rotationCenter.x))}، {fa(Math.round(rotationCenter.y))})</span></div>
          <div className="symmetry-rotation-prediction" role="group" aria-label="پیش‌بینی پیش از پخش" data-answered={rotationPredictionAnswered}>
            <div><strong>پیش از پخش پیش‌بینی کن</strong><span>با دوران شکل، فاصلهٔ نقطهٔ A تا مرکز چه تغییری می‌کند؟</span></div>
            <div className="symmetry-rotation-prediction__choices" role="radiogroup" aria-label="پیش‌بینی تغییر فاصلهٔ نقطهٔ A">
              {["کم می‌شود", "ثابت می‌ماند", "زیاد می‌شود"].map((answer) => <button type="button" role="radio" aria-checked={rotationPrediction === answer} key={answer} onClick={() => { setRotationPrediction(answer); setFeedback(""); }}>{answer}</button>)}
            </div>
            <button type="button" className="symmetry-rotation-prediction__check" onClick={checkRotationPrediction}>بررسی پیش‌بینی</button>
            <small>{rotationPredictionAnswered ? "پاسخ درست است؛ حالا می‌توانی دوران را پخش کنی." : "پخش پس از انتخاب و بررسی پاسخ درست فعال می‌شود."}</small>
          </div>
          <div className="symmetry-rotation-milestones" role="group" aria-label="گام‌های کلیدی دوران">{rotationStops.map((degrees) => <button type="button" key={degrees} aria-label={`چرخش ${fa(degrees)} درجه`} aria-pressed={rotation === degrees} onClick={() => chooseRotation(degrees)}><span>{fa(degrees)}°</span><small>{rotationStopLabel(degrees)}</small></button>)}</div>
          <div className="symmetry-rotation-progress"><span>{rotationMilestone}</span><div className="symmetry-rotation-progress__track" role="progressbar" aria-label="پیشرفت دوران" aria-valuemin={0} aria-valuemax={360} aria-valuenow={rotation}><i style={{ width: `${rotation / 3.6}%` }}/></div><output aria-live="polite">{fa(rotation)}°</output></div>
          <div className="symmetry-rotation-playback" role="group" aria-label="کنترل پخش دوران"><button type="button" aria-label="گام قبلی دوران" onClick={() => stepRotation(-1)} disabled={rotation === 0}>گام قبلی</button><button type="button" className="symmetry-rotation-play" aria-label={rotationPlaying ? "توقف پخش دوران" : "پخش دوران"} aria-pressed={rotationPlaying} onClick={toggleRotationPlayback}>{rotationPlaying ? "توقف پخش" : rotation >= 360 ? "پخش دوباره" : "پخش گام‌به‌گام"}</button><button type="button" aria-label="گام بعدی دوران" onClick={() => stepRotation(1)} disabled={rotation >= 360}>گام بعدی</button><label>زاویهٔ دلخواه<input aria-label="زاویه دوران" type="range" min="0" max="360" step="1" value={rotation} onChange={(event) => chooseRotation(Number(event.target.value))}/></label></div>
          <div className="symmetry-rotation-options"><label><input type="checkbox" aria-label="جذب به زاویه‌های اصلی" checked={snapRotationStops} onChange={(event) => setSnapRotationStops(event.target.checked)}/> جذب نزدیک زاویه‌های اصلی (۴۵°، ۹۰°، ۱۲۰°، ۱۸۰°، ۲۷۰° و ۳۶۰°)</label><label><input type="checkbox" aria-label="چرخش مستقل شکل و قرینه" checked={independentMirror} onChange={(event) => setIndependentMirror(event.target.checked)}/> نمایش قرینه با دوران مستقل</label>{independentMirror && <label className="symmetry-mirror-angle">زاویهٔ قرینه<input aria-label="زاویه دوران قرینه" type="range" min="0" max="360" step="1" value={mirrorRotation} onChange={(event) => setMirrorRotation(Number(event.target.value))}/><span>{fa(mirrorRotation)}°</span></label>}<label className="symmetry-speed-select">سرعت پخش<select aria-label="سرعت پخش دوران" value={rotationSpeed} onChange={(event) => setRotationSpeed(event.target.value as "slow" | "normal" | "fast")}><option value="slow">آهسته</option><option value="normal">معمولی</option><option value="fast">تند</option></select></label><label><input type="checkbox" aria-label="ردگیری نقطهٔ A" checked={showPointATrace} onChange={(event) => setShowPointATrace(event.target.checked)}/> نمایش مسیر نقطهٔ A و شعاع</label><label><input type="checkbox" aria-label="نمایش رد مسیر دوران" checked={showRotationTrail} onChange={(event) => setShowRotationTrail(event.target.checked)}/> نمایش رد موقعیت‌های قبلی</label><label><input type="checkbox" aria-label="نمایش شکل آغازین" checked={showRotationOrigin} onChange={(event) => setShowRotationOrigin(event.target.checked)}/> نمایش جای آغازین</label><div className="symmetry-rotation-legend" aria-label="راهنمای تصویر"><span><i/>شکلِ در حال دوران</span><span><i className="is-origin"/>جای آغازین</span><span><i className="is-trail"/>رد مسیر</span></div></div>
          <p className="symmetry-rotation-rule">نیم‌دور = ۱۸۰°؛ زاویه‌های ۴۵° و ۱۲۰° هم گام‌های ویژهٔ این آزمایش‌اند. در پایان یک دور (۳۶۰°)، شکل به جهت آغاز برمی‌گردد.</p>
        </div>}
        {section === "center" && <div className="symmetry-concept-card" aria-label="درس تقارن مرکزی">
          <article><strong>مرکز تقارن چیست؟</strong><p>نقطه‌ای است که اگر شکل را ۱۸۰ درجه حول آن بچرخانیم، شکل بر تصویر خودش منطبق می‌شود.</p></article>
          <article><strong>چطور پیدایش کنیم؟</strong><p>دو نقطهٔ متناظر را به هم وصل کن؛ مرکز، وسط پاره‌خط است و فاصلهٔ دو نقطه تا آن برابر می‌ماند: OA = OA′.</p></article>
          <article><strong>یادت بماند</strong><p>تقارن مرکزی یعنی دوران دقیقاً ۱۸۰ درجه؛ هر تقارن چرخشی الزاماً مرکزی نیست. مثلاً پنج‌ضلعی منتظم تقارن چرخشی دارد، اما مرکز تقارن ندارد.</p></article>
          <button type="button" className="symmetry-center-animate" aria-label="نمایش انیمیشنی تقارن مرکزی" onClick={animateCentralSymmetry} disabled={centerAnimationPlaying}>{centerAnimationPlaying ? "در حال نمایش نیم‌دور…" : "نمایش انیمیشنی نیم‌دور (۱۸۰°)"}</button>
        </div>}
        {section === "rotational" && <div className="symmetry-rotational-panel" aria-label="آزمایش تقارن چرخشی">
          <div className="symmetry-rotational-intro"><strong>آزمایش تقارن چرخشی</strong><span>از انتخابگر شکل کنار بوم، هر شکل را برگزین؛ مرکز صورتی ثابت می‌ماند و تصویرهای کم‌رنگ، جای شکل در یک دور کامل را نشان می‌دهند.</span></div>
          <div className="symmetry-rotational-test"><label>زاویهٔ آزمایش <input aria-label="زاویهٔ آزمایش تقارن چرخشی" type="range" min="1" max="359" step="1" value={rotationalAngle} onChange={(event) => { setRotationalAngle(Number(event.target.value)); setFeedback(""); }}/></label><output aria-live="polite">{fa(rotationalAngle)}°</output><span>مرتبهٔ شکل: <b>{currentRotationalOrder === "infinite" ? "بی‌نهایت" : fa(currentRotationalOrder)}</b>{currentRotationalOrder !== "infinite" && currentRotationalOrder > 1 && <> · کمترین زاویه: <b>{fa(360 / currentRotationalOrder)}°</b></>}</span><button type="button" className="symmetry-check" onClick={checkAnswer}>بررسی انطباق</button></div>
          <p className="symmetry-rotational-rule">مرتبه یعنی تعداد دفعاتی که شکل در یک دور کامل بر خودش منطبق می‌شود؛ زاویهٔ کوچک‌ترین چرخش برابر است با ۳۶۰° ÷ مرتبه. دایره با هر زاویه‌ای منطبق می‌شود.</p>
        </div>}
        {section === "games" && <><div className="symmetry-gamebar">{games.map((g, i) => <button key={g} type="button" className={quizIndex === i ? "is-active" : ""} onClick={() => { setQuizIndex(i); setChoice(null); setChecked(false); setFeedback(""); }}><b>{fa(i + 1)}</b>{g}</button>)}</div><div className="symmetry-game-launch"><div><strong>{games[quizIndex % games.length]}</strong><p>{gameInstructions[quizIndex % gameInstructions.length]}</p><small>با انجام فعالیت، مفهوم را کشف کن؛ برای تمرین پرسش‌وپاسخ به بخش «آزمون» برو.</small></div><button type="button" onClick={() => { if (quizIndex === 1) { setSection("discover"); setAxis("vertical"); setAxisPosition(50); setShowAxis(true); setShowMirror(true); setDrawMode("free"); setHalfDrawing(true); setFeedback("نیمهٔ چپ را رسم کن؛ همتای آینه‌ای هر بخش در سوی دیگر ساخته می‌شود."); } else openSection(gameTargets[quizIndex % gameTargets.length]); }}>شروع فعالیت</button></div></>}
        <div className="symmetry-board-wrap"><svg ref={svgRef} className="symmetry-board" viewBox="0 0 100 100" role="img" aria-label="بوم تعاملی تقارن" data-folded={section === "fold" ? folded : undefined} style={{ transform: `scale(${zoom})`, touchAction: "none", cursor: drawMode === "free" || drawMode === "line" ? "crosshair" : drawMode === "erase" ? "cell" : "default" }} onPointerDown={startDrawing} onPointerMove={moveDrawing} onPointerUp={finishDrawing} onPointerCancel={finishDrawing}>
          <rect width="100" height="100" fill="#fffefa"/><defs><clipPath id="symmetry-source-half"><path d={halfPlaneClipPath(reflectionLinePoint, lineAngle, axis !== "horizontal")}/></clipPath><clipPath id="symmetry-mirror-half"><path d={halfPlaneClipPath(reflectionLinePoint, lineAngle, axis === "horizontal")}/></clipPath></defs>{showGrid && <path d={gridPath(gridSize)} stroke="#d7e9e3" strokeWidth=".28"/>}
          {section === "rotation" ? <g className="symmetry-rotation-demo" data-rotation-angle={rotation} data-rotation-direction={rotationDirection} data-applied-angle={appliedRotationAngle}>
            <g className="symmetry-rotation-orbit" aria-hidden="true" pointerEvents="none"><defs><marker id="symmetry-rotation-arrow" viewBox="0 0 4 4" refX="3.4" refY="2" markerWidth="3.3" markerHeight="3.3" orient="auto" markerUnits="userSpaceOnUse"><path d="M0 0 L4 2 L0 4 Z" fill="#7054aa"/></marker></defs><circle cx={rotationCenter.x} cy={rotationCenter.y} r="35" fill="none" stroke="#b9b2cb" strokeWidth=".45" strokeDasharray="1.1 1.3"/><path className="symmetry-rotation-arc" d={rotationArcPath(rotation, rotationDirection)} transform={`translate(${shapeOffset.x} ${shapeOffset.y})`} fill="none" stroke="#7054aa" strokeWidth="1.05" markerEnd="url(#symmetry-rotation-arrow)"/><line x1={rotationCenter.x} y1={rotationCenter.y} x2={rotationRayPoint.x} y2={rotationRayPoint.y} stroke="#7054aa" strokeWidth=".65" strokeDasharray="1.4 1"/>{rotationGuidePoints.map((point) => <g key={`rotation-guide-${point.angle}`}><circle cx={point.x + shapeOffset.x} cy={point.y + shapeOffset.y} r="1.25" fill={rotation === point.angle ? "#7054aa" : "#fff"} stroke="#7054aa" strokeWidth=".55"/><text x={point.labelX + shapeOffset.x} y={point.labelY + shapeOffset.y} textAnchor="middle" fill="#625b78" fontSize="3.1" fontWeight="800">{fa(point.angle)}°</text></g>)}</g>
            {showRotationTrail && rotationTrailStops.map((degrees) => <g key={`rotation-trail-${degrees}`} className="symmetry-rotation-trail" data-rotation-trail={degrees} transform={transformAtRotation(degrees)} pointerEvents="none"><path d={selectedShape.path} fill="#8ca8d8" fillOpacity=".12" stroke="#627baa" strokeWidth=".75" strokeDasharray="1.5 1"/></g>)}
            {showRotationOrigin && <g className="symmetry-rotation-origin" data-rotation-origin="true" transform={transformAtRotation(0)} pointerEvents="none"><path d={selectedShape.path} fill="none" stroke="#2f8b70" strokeWidth=".9" strokeDasharray="1.8 1.2"/></g>}
            <circle className="symmetry-rotation-handle" data-rotation-handle="true" cx={rotationRayPoint.x} cy={rotationRayPoint.y} r="3.2" role="slider" aria-label="دستگیرهٔ دوران" aria-valuemin={0} aria-valuemax={360} aria-valuenow={Math.round(rotation)} aria-valuetext={`${fa(Math.round(rotation))} درجه`} tabIndex={0} onKeyDown={(event) => { if (event.key === "ArrowRight" || event.key === "ArrowUp") { event.preventDefault(); chooseRotation(Math.min(360, Math.round(rotation) + 5)); } else if (event.key === "ArrowLeft" || event.key === "ArrowDown") { event.preventDefault(); chooseRotation(Math.max(0, Math.round(rotation) - 5)); } else if (event.key === "Home") { event.preventDefault(); chooseRotation(0); } else if (event.key === "End") { event.preventDefault(); chooseRotation(360); } }}/>
            {independentMirror && <g className="symmetry-rotation-mirror" data-independent-mirror="true" data-mirror-rotation={mirrorRotation} transform={`translate(${shapeOffset.x} ${shapeOffset.y}) translate(50 50) rotate(${rotationDirection === "clockwise" ? mirrorRotation : -mirrorRotation}) scale(-1 1) scale(${shapeScale}) translate(-50 -50)`} style={{ transition: rotationDragging ? "none" : `transform ${Math.round(rotationPlaybackMs[rotationSpeed] * .8)}ms cubic-bezier(.2,.75,.25,1)` }} pointerEvents="none"><path d={selectedShape.path} fill="#f29caa" fillOpacity=".55" stroke="#9c4353" strokeWidth=".8" strokeDasharray="1.8 1"/></g>}
            <g className="symmetry-rotation-active symmetry-shape" data-rotation-active="true" data-rotation-angle={rotation} data-applied-angle={appliedRotationAngle} transform={shapeGroupTransform} style={{ transition: rotationDragging ? "none" : `transform ${Math.round(rotationPlaybackMs[rotationSpeed] * .8)}ms cubic-bezier(.2,.75,.25,1)`, cursor: "grab" }}><path d={selectedShape.path} fill="#f6c85f" stroke="#624a22" strokeWidth=".8"/></g>
            {showPointATrace && <g className="symmetry-rotation-point-trace" data-point-a-trace="true" data-rotation-radius={pointARadius.toFixed(4)} data-current-point-x={pointACurrent.x.toFixed(4)} data-current-point-y={pointACurrent.y.toFixed(4)} pointerEvents="none"><path className="symmetry-point-a-orbit" d={pointAArcPath}/><line className="symmetry-point-a-radius" x1={rotationCenter.x} y1={rotationCenter.y} x2={pointACurrent.x} y2={pointACurrent.y}/><circle className="symmetry-point-a-start" cx={pointAStart.x} cy={pointAStart.y} r="1.15"/><circle className="symmetry-point-a-marker" cx={pointACurrent.x} cy={pointACurrent.y} r="1.75"/><text className="symmetry-point-a-label" x={pointACurrent.x + 2.2} y={pointACurrent.y - 2.2}>A</text></g>}
            <circle cx={rotationCenter.x} cy={rotationCenter.y} r="2.2" fill="#d84288" stroke="#fff" strokeWidth=".7" data-rotation-center="true" aria-label="مرکز ثابت دوران" pointerEvents="none"/><text x={rotationCenter.x + 3} y={rotationCenter.y + 5} fill="#9b2c65" fontSize="3" fontWeight="800" pointerEvents="none">مرکز ثابت</text>
          </g> : section === "rotational" ? <g className="symmetry-rotational-drawing" data-rotational-order={currentRotationalOrder} data-test-angle={rotationalAngle}>
            {Array.from({ length: currentRotationalOrder === "infinite" ? 1 : currentRotationalOrder }, (_, index) => { const degrees = currentRotationalOrder === "infinite" ? 0 : index * 360 / currentRotationalOrder; const transform = `translate(${shapeOffset.x} ${shapeOffset.y}) translate(50 50) rotate(${degrees}) scale(${shapeScale}) translate(-50 -50)`; return <g key={`rotation-copy-${index}`} data-rotation-copy={index} className={index === 0 ? "symmetry-shape" : "symmetry-rotation-copy"} transform={transform} opacity={index === 0 ? 1 : .3} pointerEvents={index === 0 ? "auto" : "none"}><path d={selectedShape.path} fill={index === 0 ? "#f6c85f" : "#8ca8d8"} stroke={index === 0 ? "#624a22" : "#627baa"} strokeWidth=".7"/></g>; })}
            <path className="symmetry-rotation-test-image" data-test-rotation="true" d={selectedShape.path} fill="none" stroke="#d94d83" strokeWidth=".9" strokeDasharray="1.7 1.1" pointerEvents="none" transform={`translate(${shapeOffset.x} ${shapeOffset.y}) translate(50 50) rotate(${rotationalAngle}) scale(${shapeScale}) translate(-50 -50)`}/>
            <circle cx={50 + shapeOffset.x} cy={50 + shapeOffset.y} r="1.8" fill="#d84288" stroke="#fff" strokeWidth=".7" data-rotational-center="true" aria-label="مرکز دوران" pointerEvents="none"/>
          </g> : section === "center" ? <g className="symmetry-shape" transform={shapeGroupTransform}><path d={selectedShape.path} fill="#f6c85f" stroke="#624a22" strokeWidth=".7"/>{showMirror && <path className="symmetry-center-mirror" data-center-mirror="true" data-center-angle={rotation} d={selectedShape.path} fill="#f29caa" stroke="#9c4353" strokeWidth=".7" transform={centerTransform} style={{ transition: centerAnimationPlaying ? "transform 850ms cubic-bezier(.2,.75,.25,1)" : "none" }}/>}</g> : <>
            <g data-symmetry-half="source" data-shape-copy="source" data-rotation-angle={rotation} clipPath={halfDrawing ? "url(#symmetry-source-half)" : section === "fold" && folded ? "url(#symmetry-mirror-half)" : undefined}><g className="symmetry-shape" transform={shapeGroupTransform}><path d={selectedShape.path} fill="#f6c85f" stroke="#624a22" strokeWidth=".7"/></g></g>
            {showMirror && section !== "fold" && <g data-symmetry-half="mirror" data-shape-copy="mirror" data-rotation-angle={rotation} clipPath={halfDrawing ? "url(#symmetry-mirror-half)" : undefined} pointerEvents="none"><g transform={mirroredTransform}><g transform={shapeGroupTransform}><path d={selectedShape.path} fill="#f29caa" fillOpacity={halfDrawing ? 1 : .14} stroke="#9c4353" strokeWidth=".7" strokeDasharray={halfDrawing ? undefined : "1.6 1"}/></g></g></g>}
          </>}
          {strokes.map((stroke, i) => <g key={`stroke-${i}`} data-drawing-stroke="true" fill="none" strokeLinecap="round" strokeLinejoin="round">{section === "center" ? <g transform={shapeGroupTransform}><path d={stroke.d} stroke={stroke.color} strokeWidth={stroke.width}/>{showMirror && <path d={stroke.d} stroke={stroke.color} strokeWidth={stroke.width} transform={centerTransform}/>}</g> : <><g data-symmetry-half="source" data-rotation-angle={rotation} clipPath="url(#symmetry-source-half)"><path d={stroke.d} stroke={stroke.color} strokeWidth={stroke.width}/></g>{showMirror && section !== "fold" && <g data-symmetry-half="mirror" data-rotation-angle={rotation} clipPath="url(#symmetry-mirror-half)"><g transform={mirroredTransform}><path d={stroke.d} stroke={stroke.color} strokeWidth={stroke.width}/></g></g>}</>}</g>)}
          {section === "fold" && <g className={`symmetry-fold-overlay ${folded ? "is-folded" : ""}`} data-fold-state={folded ? "folded" : "open"} pointerEvents="none" style={{ transform: folded ? axis === "vertical" ? "scaleX(-1)" : "scaleY(-1)" : "none", transformOrigin: axis === "vertical" ? `${axisPosition}% 50%` : `50% ${axisPosition}%`, transformBox: "view-box", opacity: folded ? 1 : 0, transition: "transform 550ms cubic-bezier(.2,.75,.25,1), opacity 180ms ease" }}>
            <rect x="0" y="0" width={axis === "vertical" ? axisPosition : 100} height={axis === "horizontal" ? axisPosition : 100} fill="#a8d9ca" fillOpacity=".38" stroke="#557c70" strokeWidth=".55"/>
            <g clipPath="url(#symmetry-source-half)"><g transform={shapeGroupTransform}><path data-fold-shape="true" d={selectedShape.path} fill="#f6c85f" fillOpacity=".36" stroke="#557c70" strokeWidth=".6"/></g></g>
          </g>}
          {savedAxes.length > 0 && <g className="symmetry-saved-axes" aria-label={`${fa(savedAxes.length)} محور ثبت‌شده`} pointerEvents="none" data-saved-axis-count={savedAxes.length}>{savedAxisLines.map(([x1, y1, x2, y2], index) => <line key={`saved-axis-${index}`} x1={x1} y1={y1} x2={x2} y2={y2} stroke="#2679bd" strokeWidth=".65" strokeDasharray="1.5 1.2" opacity=".8"/> )}</g>}
          {showAxis && section !== "center" && section !== "rotational" && <g className="symmetry-board-axis" aria-hidden="true">
            <path className="symmetry-axis-hit-area" d={`M${axisLine[0]} ${axisLine[1]} L${axisLine[2]} ${axisLine[3]}`} fill="none" stroke="transparent" strokeWidth="6" pointerEvents="stroke" style={{ cursor: "move" }}/>
            <line x1={axisLine[0]} y1={axisLine[1]} x2={axisLine[2]} y2={axisLine[3]} stroke="#e04e69" strokeWidth="1.1" strokeDasharray="2 1" style={{ cursor: "move", pointerEvents: "none" }}/>
            <circle className="symmetry-axis-endpoint" data-axis-type="reflection" data-axis-direction={axis} data-axis-edge={axis === "vertical" ? "top" : axis === "horizontal" ? "left" : "start"} cx={axisLine[0]} cy={axisLine[1]} r="1.7" fill="#e04e69" stroke="#fffefa" strokeWidth=".55" pointerEvents="all" style={{ cursor: "crosshair" }}/>
            <circle className="symmetry-axis-endpoint" data-axis-type="reflection" data-axis-direction={axis} data-axis-edge={axis === "vertical" ? "bottom" : axis === "horizontal" ? "right" : "end"} cx={axisLine[2]} cy={axisLine[3]} r="1.7" fill="#e04e69" stroke="#fffefa" strokeWidth=".55" pointerEvents="all" style={{ cursor: "crosshair" }}/>
          </g>}
          {section === "center" && <g>
            <line x1="0" x2="100" y1={center.y} y2={center.y} stroke="#5574be" strokeDasharray="2 2"/>
            <line y1="0" y2="100" x1={center.x} x2={center.x} stroke="#5574be" strokeDasharray="2 2"/>
            <circle className="symmetry-axis-endpoint" data-axis-type="center" data-axis-direction="horizontal" data-axis-edge="left" cx="0" cy={center.y} r="1.1" fill="#5574be" stroke="#fffefa" strokeWidth=".4" pointerEvents="none"/>
            <circle className="symmetry-axis-endpoint" data-axis-type="center" data-axis-direction="horizontal" data-axis-edge="right" cx="100" cy={center.y} r="1.1" fill="#5574be" stroke="#fffefa" strokeWidth=".4" pointerEvents="none"/>
            <circle className="symmetry-axis-endpoint" data-axis-type="center" data-axis-direction="vertical" data-axis-edge="top" cx={center.x} cy="0" r="1.1" fill="#5574be" stroke="#fffefa" strokeWidth=".4" pointerEvents="none"/>
            <circle className="symmetry-axis-endpoint" data-axis-type="center" data-axis-direction="vertical" data-axis-edge="bottom" cx={center.x} cy="100" r="1.1" fill="#5574be" stroke="#fffefa" strokeWidth=".4" pointerEvents="none"/>
            <circle cx={center.x} cy={center.y} r="3" fill="#e04e69" stroke="#fff" strokeWidth=".7" data-center-handle="true" aria-label="کشیدن مرکز تقارن" pointerEvents="all" style={{ cursor: "move" }}/>
          </g>}
          {section === "axes" && showKnownAxes && <g className="symmetry-known-axes" aria-label={`محورهای تقارن ${selectedShape.name}`} pointerEvents="none">{knownAxes.map(([x1, y1, x2, y2], i) => <g key={`${x1}-${y1}-${x2}-${y2}-${i}`}><line x1={x1} y1={y1} x2={x2} y2={y2} stroke="#176fda" strokeWidth="1.05" strokeDasharray="2 1"/><circle cx={(x1 + x2) / 2} cy={(y1 + y2) / 2} r="1.5" fill="#176fda"/></g>)}</g>}
          {showCorrespondingPoints && (section === "center" || section === "discover" || section === "fold" || section === "axes" || section === "pattern" || section === "grid") && <g className="symmetry-corresponding-points" data-point-pair="true" data-a-x={pointAForPair.x.toFixed(3)} data-a-y={pointAForPair.y.toFixed(3)} data-aprime-x={pointAPrime.x.toFixed(3)} data-aprime-y={pointAPrime.y.toFixed(3)}>
            {section === "center" ? <><line x1={pointAForPair.x} y1={pointAForPair.y} x2={center.x} y2={center.y}/><line x1={center.x} y1={center.y} x2={pointAPrime.x} y2={pointAPrime.y}/><circle cx={center.x} cy={center.y} r="1.2" className="symmetry-point-center"/></> : <><line x1={pointAForPair.x} y1={pointAForPair.y} x2={pointAAxisFoot.x} y2={pointAAxisFoot.y}/><line x1={pointAPrime.x} y1={pointAPrime.y} x2={pointAAxisFoot.x} y2={pointAAxisFoot.y}/></>}
            <line className="symmetry-point-connector" x1={pointAForPair.x} y1={pointAForPair.y} x2={pointAPrime.x} y2={pointAPrime.y}/>
            <circle className="symmetry-point-a-handle" data-point-a-handle="true" cx={pointAForPair.x} cy={pointAForPair.y} r="2.2" role="slider" aria-label="کشیدن نقطه A" tabIndex={0}/><text x={pointAForPair.x+2.1} y={pointAForPair.y-2.2}>A</text><circle className="symmetry-point-aprime" cx={pointAPrime.x} cy={pointAPrime.y} r="1.8"/><text x={pointAPrime.x+2.1} y={pointAPrime.y-2.2}>A′</text>
          </g>}
          {livePath && <g data-drawing-live="true" fill="none" strokeLinecap="round" strokeLinejoin="round">{section === "center" ? <g transform={shapeGroupTransform}><path d={livePath} stroke={color} strokeWidth={lineWidth}/>{showMirror && <path d={livePath} stroke={color} strokeWidth={lineWidth} transform={centerTransform}/>}</g> : <><g data-symmetry-half="source" data-rotation-angle={rotation} clipPath="url(#symmetry-source-half)"><path d={livePath} stroke={color} strokeWidth={lineWidth}/></g>{showMirror && section !== "fold" && <g data-symmetry-half="mirror" data-rotation-angle={rotation} clipPath="url(#symmetry-mirror-half)"><g transform={mirroredTransform}><path d={livePath} stroke={color} strokeWidth={lineWidth}/></g></g>}</>}</g>}
        </svg>{section === "coordinates" && <SymmetryCoordinateBoard />}</div>
        <div className={`symmetry-canvas-controls${section === "coordinates" ? " is-hidden" : ""}`}>{section === "fold" && <button type="button" className="symmetry-primary" aria-pressed={folded} onClick={() => { setFolded((v) => !v); setFeedback(folded ? "کاغذ باز شد؛ با انتخاب محور افقی یا عمودی، خط تا را هم عوض کن." : `کاغذ روی محور ${axis === "vertical" ? "عمودی" : "افقی"} تا شد؛ تصویر نیمهٔ رنگی به سوی دیگر بازتاب یافت.`); }}>{folded ? "بازکردن کاغذ" : "تا زدن کاغذ"}</button>}
          {section === "axes" && <div className="symmetry-random-challenge" data-challenge-checked={challengeChecked}>
            <div className="symmetry-random-challenge__heading"><strong>چالش تصادفی</strong><span>{randomChallenge ? `سطح ${randomChallenge.difficulty} · ${randomChallenge.prompt}` : "یک شکل و محور تصادفی بگیر؛ پیش‌بینی کن، سپس بازتاب را روی بوم بیازما."}</span></div>
            <div className="symmetry-random-challenge__actions"><button type="button" onClick={startRandomChallenge}>چالش تازه</button>{randomChallenge && <><button type="button" role="radio" aria-checked={challengePrediction === true} disabled={challengeChecked} onClick={() => setChallengePrediction(true)}>بله، منطبق می‌شود</button><button type="button" role="radio" aria-checked={challengePrediction === false} disabled={challengeChecked} onClick={() => setChallengePrediction(false)}>خیر، منطبق نمی‌شود</button><button type="button" className="symmetry-check" onClick={submitRandomChallenge} disabled={challengeChecked}>اجرای آزمایش</button></>}</div>
            {randomChallenge && challengeChecked && <output className="symmetry-random-challenge__result">نتیجهٔ هندسی: {randomChallenge.answer ? "منطبق می‌شود" : "منطبق نمی‌شود"}</output>}
          </div>}
          {section === "axes" && <div className="symmetry-axis-guess"><span>حدس تعداد محورهای شکل:</span>{selectedShape.axes === "infinite" ? <button type="button" className={axisGuess === "infinite" ? "is-active" : ""} aria-label="انتخاب بی‌شمار محور" aria-pressed={axisGuess === "infinite"} onClick={() => setAxisGuess("infinite")}>بی‌شمار</button> : <><button type="button" aria-label="کاهش تعداد محور" onClick={() => setAxisGuess((v) => typeof v === "number" ? Math.max(0, v - 1) : 0)}>−</button><output>{typeof axisGuess === "number" ? fa(axisGuess) : "بی‌شمار"}</output><button type="button" aria-label="افزایش تعداد محور" onClick={() => setAxisGuess((v) => typeof v === "number" ? Math.min(12, v + 1) : 0)}>+</button></>}<button type="button" className="symmetry-check" onClick={checkAnswer}>بررسی شمارش</button></div>}
          <details className="symmetry-shape-picker" onClick={(event) => { if ((event.target as Element).closest(".symmetry-shape-library button")) event.currentTarget.open = false; }}><summary><span><Shapes size={15}/> شکل فعال: <strong>{selectedShape.name}</strong></span><b>تغییر شکل</b></summary><div className="symmetry-shape-library" role="group" aria-label="کتابخانهٔ دیداری شکل‌ها">{[...shapes.map((item, index) => ({ item, index })), { item: customPolygon, index: shapes.length }].map(({ item, index }) => { const order = rotationalOrderFor(item); return <button key={item.name} type="button" aria-label={`استفاده از شکل ${item.name}`} aria-pressed={shape === index} title={item.name} onClick={() => chooseShape(index)}><svg viewBox="0 0 100 100" aria-hidden="true"><path d={item.path} fill={shape === index ? "#f6c85f" : "#eef4f1"} stroke={shape === index ? "#765b31" : "#648077"} strokeWidth="5"/></svg><span>{item.name}</span>{section === "rotational" && <small>مرتبهٔ {order === "infinite" ? "بی‌نهایت" : fa(order)}</small>}</button>; })}</div></details>
          {shape === shapes.length && <label className="symmetry-custom-polygon">تعداد ضلع‌های چندضلعی دلخواه<input aria-label="تعداد ضلع‌های چندضلعی" type="range" min="3" max="12" step="1" value={customPolygonSides} onChange={(event) => { setCustomPolygonSides(Number(event.target.value)); setAxisGuess(0); setFeedback(""); }}/><output>{fa(customPolygonSides)} ضلع · {customPolygonSides % 2 === 0 ? "دارای مرکز تقارن" : "بدون مرکز تقارن"}</output><div className="symmetry-polygon-presets" role="group" aria-label="چندضلعی‌های منتظم آماده">{[7, 9, 10, 11, 12].map((sides) => <button key={sides} type="button" aria-pressed={customPolygonSides === sides} onClick={() => { setCustomPolygonSides(sides); setAxisGuess(0); }}>{fa(sides)} ضلعی</button>)}</div></label>}
          <label>اندازه شکل<input aria-label="اندازه شکل" type="range" min="0.1" max={shapeScaleMax} step="0.05" value={Math.min(shapeScale, shapeScaleMax)} onChange={(e) => { shapePlacementPending.current = useSeparatedCopies; setShapeScale(Number(e.target.value)); }}/></label>
          {section === "grid" && <><label>خانهٔ شبکه<input aria-label="اندازه شبکه" type="range" min="5" max="20" step="5" value={gridSize} onChange={(e) => { if (useSeparatedCopies) shapePlacementPending.current = true; setGridSize(Number(e.target.value)); }}/><span>{fa(gridSize)}×{fa(gridSize)}</span></label><label className="symmetry-snap-toggle"><input aria-label="جذب به شبکه" type="checkbox" checked={snapToGrid} disabled={!showGrid} onChange={(e) => setSnapToGrid(e.target.checked)}/>جذب رسم به تقاطع‌ها</label></>}
          {useSeparatedCopies && <label>فاصلهٔ شکل از محور<select aria-label="فاصله شکل از محور" value={reflectionGapCells} onChange={(event) => { shapePlacementPending.current = true; setReflectionGapCells(Number(event.target.value)); }}><option value="0">چسبیده به محور</option><option value="1">یک خانه</option><option value="2">دو خانه</option></select></label>}
          {section !== "center" ? <><label>جهت آینه<select aria-label="جهت محور" value={axis} disabled={halfDrawing} onChange={(e) => { const nextAxis = e.target.value as AxisDirection; setAxis(nextAxis); setFolded(false); if (isSeparateReflectionSection(section) && nextAxis !== "diagonal") { shapePlacementPending.current = true; setAxisPosition(50); } }}><option value="vertical">عمودی</option><option value="horizontal">افقی</option><option value="diagonal" disabled={section === "fold"}>مورب</option></select></label><label>جابه‌جایی محور<input aria-label="موقعیت محور" type="range" min={axisPositionRange.min} max={axisPositionRange.max} step="0.1" value={axisPosition} disabled={halfDrawing} onChange={(e) => { const nextPosition = Number(e.target.value); setAxisPosition(nextPosition); if (useSeparatedCopies) setShapeOffset(separateShapeOffset(shapeBounds, axis, nextPosition, shapeScale, rotation, reflectionGap)); setFolded(false); }}/></label>{axis === "diagonal" && <><label className="symmetry-axis-angle-control">زاویهٔ محور مورب (۰ تا ۱۷۹ درجه)<input aria-label="زاویه محور" type="number" min="0" max="179" step="1" value={Math.min(179, Math.max(0, Math.round(reflectionAngle)))} onChange={(e) => setReflectionAngle(Math.min(179, Math.max(0, Number(e.target.value) || 0)))}/><input aria-label="زاویه محور لغزنده" type="range" min="0" max="179" step="1" value={Math.min(179, Math.max(0, Math.round(reflectionAngle)))} onChange={(e) => setReflectionAngle(Number(e.target.value))}/><span>{fa(Math.min(179, Math.max(0, Math.round(reflectionAngle))))}°</span></label><div className="symmetry-axis-angle-presets" role="group" aria-label="زاویه‌های آمادهٔ محور"><button type="button" aria-pressed={Math.round(reflectionAngle) === 45} onClick={() => setReflectionAngle(45)}>۴۵°</button><button type="button" aria-pressed={Math.round(reflectionAngle) === 135} onClick={() => setReflectionAngle(135)}>۱۳۵°</button></div></>}</> : <><label>زاویهٔ دوران<input aria-label="زاویه دوران" type="range" min="0" max="180" step="15" value={rotation} onChange={(e) => setRotation(Number(e.target.value))}/><span>{fa(rotation)}°</span></label><label>مرکز افقی<input aria-label="مرکز افقی" type="range" min="30" max="70" value={center.x} onChange={(e) => setCenter((current) => ({ ...current, x: Number(e.target.value) }))}/></label><label>مرکز عمودی<input aria-label="مرکز عمودی" type="range" min="30" max="70" value={center.y} onChange={(e) => setCenter((current) => ({ ...current, y: Number(e.target.value) }))}/></label></>}
          {grade >= 3 && section !== "center" && section !== "rotation" && <label>چرخش شکل<input aria-label="چرخش شکل" type="range" min="0" max="360" step="15" value={rotation} onChange={(e) => { shapePlacementPending.current = useSeparatedCopies; setRotation(Number(e.target.value)); }}/><span>{fa(rotation)}°</span></label>}
          {section !== "center" && section !== "coordinates" && <button type="button" className="symmetry-axis-reset" onClick={resetAxis}>بازگرداندن محور به مرکز</button>}
          {section === "center" && <div className="symmetry-center-tools"><button type="button" aria-pressed={selectingCenter} onClick={() => setSelectingCenter((value) => !value)}>{selectingCenter ? "اکنون نقطهٔ مرکز را روی بوم بزن" : "انتخاب مرکز با کلیک روی بوم"}</button><button type="button" onClick={resetCenter}>بازگرداندن مرکز</button></div>}
          {(section === "center" || section === "discover" || section === "fold" || section === "axes" || section === "pattern" || section === "grid") && <label className="symmetry-points-toggle"><input aria-label="نمایش نقاط متناظر A و A′" type="checkbox" checked={showCorrespondingPoints} onChange={(event) => setShowCorrespondingPoints(event.target.checked)}/> نمایش نقاط متناظر A و A′</label>}
          {showCorrespondingPoints && (section === "center" || section === "discover" || section === "fold" || section === "axes" || section === "pattern" || section === "grid") && <div className="symmetry-point-measures" data-distance-a={Math.abs(section === "center" ? Math.hypot(pointAForPair.x-center.x, pointAForPair.y-center.y) : axisSignedDistance(pointAForPair)).toFixed(3)} data-distance-aprime={Math.abs(section === "center" ? Math.hypot(pointAPrime.x-center.x, pointAPrime.y-center.y) : axisSignedDistance(pointAPrime)).toFixed(3)}><span>{section === "center" ? "فاصله تا مرکز:" : "فاصله تا محور:"}</span><output>A: {fa(Number((section === "center" ? Math.hypot(pointAForPair.x-center.x, pointAForPair.y-center.y) : Math.abs(axisSignedDistance(pointAForPair))).toFixed(1)))} · A′: {fa(Number((section === "center" ? Math.hypot(pointAPrime.x-center.x, pointAPrime.y-center.y) : Math.abs(axisSignedDistance(pointAPrime))).toFixed(1)))}{section === "center" && " · برابر"}</output><small>نقطهٔ A را روی بوم بکش تا نقطهٔ متناظر هم‌زمان جابه‌جا شود.</small></div>}
          {section === "axes" && <button type="button" className="symmetry-reveal-axes" aria-pressed={showKnownAxes} onClick={() => setShowKnownAxes((value) => !value)}>{showKnownAxes ? "پنهان‌کردن محورهای رسم‌شده" : "رسم / نمایش همهٔ محورهای شکل"}</button>}
          {section !== "rotation" && section !== "rotational" && section !== "coordinates" && section !== "fold" && <button type="button" className="symmetry-mirror-toggle" aria-pressed={showMirror} disabled={halfDrawing} onClick={() => setShowMirror((value) => !value)}>{showMirror ? "پنهان‌کردن قرینه" : "نمایش قرینه"}</button>}
          {section !== "coordinates" && section !== "center" && <div className="symmetry-multiaxis-controls" role="group" aria-label="ثبت چند محور تقارن"><span>محورهای ثبت‌شده: <output aria-live="polite">{fa(savedAxes.length)}</output> از ۱۲</span><button type="button" onClick={saveCurrentAxis} disabled={savedAxes.length >= 12}>ثبت محور فعلی</button><button type="button" onClick={removeLastSavedAxis} disabled={!savedAxes.length}>حذف آخرین</button><button type="button" onClick={() => { setSavedAxes([]); setFeedback("همهٔ محورهای ثبت‌شده پاک شدند."); }} disabled={!savedAxes.length}>پاک‌کردن همه</button></div>}
          {section === "axes" && selectedShape.axes === "infinite" && <label>چرخش محور دایره<input aria-label="چرخش محور دایره" type="range" min="0" max="175" step="5" value={axisAngle} onChange={(event) => setAxisAngle(Number(event.target.value))}/><span>{fa(axisAngle)}°</span></label>}
          {(section === "axes" || section === "center" || section === "rotational") && <div className="symmetry-shape-facts" aria-live="polite" data-shape={selectedShape.name}><strong>{selectedShape.name}</strong><span>محورهای بازتاب: {countLabel(selectedShape.axes)}</span><span>مرکز تقارن: {selectedShape.center ? "دارد" : "ندارد"}</span>{section === "rotational" && <span>مرتبهٔ تقارن چرخشی: {currentRotationalOrder === "infinite" ? "بی‌نهایت" : fa(currentRotationalOrder)}</span>}</div>}
          {section !== "rotation" && section !== "rotational" && section !== "axes" && section !== "quiz" && section !== "games" && section !== "coordinates" && <button type="button" className="symmetry-check" onClick={checkAnswer}>بررسی پاسخ <Check size={16}/></button>}
        </div>
        {(section === "center" || section === "rotation" || section === "rotational") && <SymmetryExamplesGallery />}
        {section === "quiz" && <div className="symmetry-quiz"><div className="symmetry-quiz__top"><strong>پرسش {fa(quizIndex + 1)} از ۱۰</strong><span>امتیاز: {fa(score)}</span><button type="button" onClick={() => { setQuizIndex(Math.floor(Math.random() * 10)); setChoice(null); setChecked(false); setFeedback(""); }}>پرسش تصادفی</button></div><p>{activeQuestion.prompt}</p><div className="symmetry-choices">{activeQuestion.choices.map((text, i) => <button type="button" key={text} className={`${choice === i ? "is-selected" : ""} ${checked && i === activeQuestion.answer ? "is-correct" : ""}`} onClick={() => !checked && setChoice(i)}>{fa(i + 1)}. {text}</button>)}</div><div className="symmetry-quiz__actions"><button type="button" className="symmetry-check" onClick={checkAnswer}>بررسی پاسخ</button><button type="button" onClick={nextQuestion}>سؤال بعدی</button></div></div>}
        {feedback && <div className={`symmetry-feedback ${feedback.startsWith("آفرین") ? "is-good" : ""}`} role="status">{feedback}</div>}
        <div className="symmetry-status"><span className="symmetry-performance" data-attempts={attempts} data-correct={correctPredictions}>آزمایش‌ها: {fa(attempts)} · پیش‌بینی درست: {fa(correctPredictions)} · موفقیت: {fa(attempts ? Math.round(correctPredictions / attempts * 100) : 0)}٪</span><span>پایهٔ {fa(grade)} · {section === "center" ? "مرکز تقارن: دوران ۱۸۰ درجه" : section === "rotation" ? `دوران ${fa(rotation)}° · ${rotationDirection === "clockwise" ? "ساعت‌گرد" : "پادساعت‌گرد"}` : section === "rotational" ? `تقارن چرخشی: مرتبهٔ ${currentRotationalOrder === "infinite" ? "بی‌نهایت" : fa(currentRotationalOrder)}` : `محور ${axis === "vertical" ? "عمودی" : axis === "horizontal" ? "افقی" : `مورب ${fa(Math.round(reflectionAngle))}°`}`}{halfDrawing ? " · محور قفل است؛ نیمهٔ چپ را رسم کن" : ""}</span><span>امتیاز: {fa(score)} · رسم‌ها در همین مرورگر ذخیره می‌شوند.</span></div>
      </section>
      <aside className="symmetry-side">
        <button className="symmetry-side__title" type="button" aria-expanded={lessonOpen} onClick={() => setLessonOpen((value) => !value)}>
          <span><Shapes size={17}/> راهنمای یادگیری <small>پایهٔ {fa(grade)}</small></span>
          <b aria-hidden="true">{lessonOpen ? "−" : "+"}</b>
        </button>
        {lessonOpen && <div className="symmetry-side__tip">
          <strong>نکتهٔ آموزشی</strong>
          <p>{grade === 1 ? "دو طرف هماهنگ‌اند اگر با تا کردن، روی هم قرار بگیرند." : grade === 6 ? "تقارن چرخشی می‌تواند زاویه‌های دیگری داشته باشد؛ تقارن مرکزی دقیقاً با دوران ۱۸۰ درجه تعریف می‌شود." : "قرینه‌ها در دو سوی محور، فاصلهٔ برابر دارند و اندازهٔ شکل تغییر نمی‌کند."}</p>
        </div>}
      </aside>
    </div>
  </div>;
}
