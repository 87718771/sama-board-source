import { useEffect, useRef, useState } from "react";
import { Check, Eraser, Expand, Grid2X2, HelpCircle, Minus, Pencil, RotateCcw, Shapes, Undo2, Redo2, ZoomIn, ZoomOut } from "lucide-react";
import { toPersianNumber } from "../../data/grades";
import { rotationTransform, reflectionTransform, distanceToPolyline } from "../../lib/symmetryMath";
import { symmetryQuestionBanks } from "./symmetryQuestions";
import "./symmetry-tool.css";

type Section = "discover" | "fold" | "axes" | "pattern" | "grid" | "center" | "rotation" | "games" | "quiz";
type DrawMode = "select" | "free" | "line" | "erase";
type Stroke = { d: string; color: string; width: number; mode: "free" | "line" };
const grades = ["کشف شباهت و هماهنگی", "تجربهٔ عملی تقارن", "محور تقارن", "تقارن در الگوها", "قرینه‌سازی روی شبکه", "تقارن محوری و مرکزی"];
const sections: { id: Section; title: string; icon: string }[] = [
  { id: "discover", title: "کشف تقارن", icon: "۱" }, { id: "fold", title: "تا زدن کاغذ", icon: "۲" },
  { id: "axes", title: "محورهای شکل", icon: "۳" }, { id: "pattern", title: "الگوی متقارن", icon: "۴" },
  { id: "grid", title: "شبکهٔ قرینه", icon: "۵" }, { id: "center", title: "مرکز و دوران", icon: "۶" },
  { id: "rotation", title: "چرخش و قرینه", icon: "↻" },
  { id: "games", title: "بازی‌ها", icon: "★" }, { id: "quiz", title: "آزمون", icon: "؟" },
];
const games = ["شکارچی محور تقارن", "نیمهٔ گمشده", "آینهٔ جادویی", "معمار تقارن", "نقطه‌یاب", "چالش مرکز تقارن"];
const rotationAngles = [90, 180, 270, 360];
type AxisCount = number | "infinite";
type LabShape = { name: string; path: string; axes: AxisCount; center: boolean };
const shapes: LabShape[] = [
  { name: "پروانه", path: "M50 19 C43 5 27 10 32 27 C10 16 12 42 38 47 C15 60 23 81 42 68 C42 87 49 92 50 92 C51 92 58 87 58 68 C77 81 85 60 62 47 C88 42 90 16 68 27 C73 10 57 5 50 19Z", axes: 1, center: false },
  { name: "گل", path: "M50 18 C42 28 28 28 32 45 C20 48 23 68 40 67 C40 83 60 83 60 67 C77 68 80 48 68 45 C72 28 58 28 50 18Z", axes: 1, center: false },
  { name: "قلب", path: "M50 84 C8 58 16 18 50 38 C84 18 92 58 50 84Z", axes: 1, center: false },
  { name: "برگ", path: "M50 12 C38 34 30 45 36 62 C41 76 58 78 66 64 C74 48 60 29 50 12Z M50 20V78", axes: 0, center: false },
  { name: "بادبادک", path: "M50 13 L82 40 L50 85 L18 40 Z", axes: 1, center: false },
  { name: "مربع", path: "M25 25H75V75H25Z", axes: 4, center: true },
  { name: "مستطیل", path: "M18 32H82V68H18Z", axes: 2, center: true },
  { name: "مثلث متساوی‌الساقین", path: "M50 16 L82 78 H18Z", axes: 1, center: false },
  { name: "شش‌ضلعی", path: "M50 15 L80 32 L80 68 L50 85 L20 68 L20 32Z", axes: 2, center: true },
  { name: "نامتقارن", path: "M20 20 L75 24 L63 48 L82 74 L28 80 L38 55Z", axes: 0, center: false },
  { name: "دایره", path: "M50 12 A38 38 0 1 1 49.99 12 Z", axes: "infinite", center: true },
  { name: "مثلث متساوی‌الاضلاع", path: "M50 14 L86 78 H14 Z", axes: 3, center: false },
  { name: "متوازی‌الأضلاع", path: "M31 22 H77 L69 78 H23 Z", axes: 0, center: true },
];
const banks = symmetryQuestionBanks;
const gridPath = (count: number) => Array.from({ length: count - 1 }, (_, i) => { const n = ((i + 1) * 100 / count).toFixed(2); return `M0 ${n}H100 M${n} 0V100`; }).join(" ");
const fa = (n: number) => toPersianNumber(n);
const countLabel = (count: AxisCount) => count === "infinite" ? "بی‌شمار" : fa(count);
const shapeAxisLines = (name: string, angle: number): [number, number, number, number][] => {
  if (name === "مربع") return [[50, 25, 50, 75], [25, 50, 75, 50], [25, 25, 75, 75], [75, 25, 25, 75]];
  if (name === "دایره") { const a = angle * Math.PI / 180, dx = Math.cos(a) * 38, dy = Math.sin(a) * 38; return [[50 - dx, 50 - dy, 50 + dx, 50 + dy]]; }
  if (name === "مثلث متساوی‌الاضلاع") return [[50, 14, 50, 78], [86, 78, 32, 46], [14, 78, 68, 46]];
  if (name === "مستطیل") return [[50, 32, 50, 68], [18, 50, 82, 50]];
  if (name === "متوازی‌الأضلاع") return [];
  const count = shapes.find((item) => item.name === name)?.axes;
  if (typeof count !== "number" || count === 0) return [];
  return Array.from({ length: count }, (_, i) => { const a = Math.PI * i / count, dx = Math.cos(a) * 45, dy = Math.sin(a) * 45; return [50 - dx, 50 - dy, 50 + dx, 50 + dy] as [number, number, number, number]; });
};

export function SymmetryTool() {
  const [grade, setGrade] = useState(1);
  const [storageReady, setStorageReady] = useState(false);
  const [section, setSection] = useState<Section>("discover");
  const [drawMode, setDrawMode] = useState<DrawMode>("free");
  const [color, setColor] = useState("#e05b72");
  const [lineWidth, setLineWidth] = useState(1.3);
  const [axis, setAxis] = useState<"vertical" | "horizontal">("vertical");
  const [axisPosition, setAxisPosition] = useState(50);
  const [center, setCenter] = useState({ x: 50, y: 50 });
  const [showGrid, setShowGrid] = useState(true);
  const [showAxis, setShowAxis] = useState(true);
  const [showKnownAxes, setShowKnownAxes] = useState(false);
  const [axisAngle, setAxisAngle] = useState(0);
  const [showMirror, setShowMirror] = useState(true);
  const [halfDrawing, setHalfDrawing] = useState(false);
  const [shape, setShape] = useState(0);
  const [shapeOffset, setShapeOffset] = useState({ x: 0, y: 0 });
  const [shapeScale, setShapeScale] = useState(1);
  const shapeDrag = useRef<{ x: number; y: number } | null>(null);
  const [rotation, setRotation] = useState(0);
  const [axisGuess, setAxisGuess] = useState<AxisCount>(0);
  const [zoom, setZoom] = useState(1);
  const [strokes, setStrokes] = useState<Stroke[]>([]);
  const [undoStack, setUndoStack] = useState<Stroke[][]>([]);
  const [redoStack, setRedoStack] = useState<Stroke[][]>([]);
  const [quizIndex, setQuizIndex] = useState(0);
  const [choice, setChoice] = useState<number | null>(null);
  const [score, setScore] = useState(0);
  const [checked, setChecked] = useState(false);
  const [help, setHelp] = useState(false);
  const [feedback, setFeedback] = useState("");
  const [folded, setFolded] = useState(false);
  const [gridSize, setGridSize] = useState(10);
  const svgRef = useRef<SVGSVGElement>(null);
  const drawingRef = useRef(false);
  const [livePath, setLivePath] = useState("");
  const pointerKind = useRef<"free" | "line">("free");
  const strokeStart = useRef<{ x: number; y: number } | null>(null);
  const activeQuestion = banks[grade - 1][quizIndex % 10];
  useEffect(() => {
    try {
      const stored = localStorage.getItem("sama-symmetry-lab-v1");
      if (stored) { const data = JSON.parse(stored); if (Array.isArray(data.strokes)) setStrokes(data.strokes.slice(-200)); if (Number.isInteger(data.grade) && data.grade >= 1 && data.grade <= 6) setGrade(data.grade); }
    } catch { /* Storage is optional; the lab still works without it. */ } finally { setStorageReady(true); }
  }, []);
  useEffect(() => { if (!storageReady) return; try { localStorage.setItem("sama-symmetry-lab-v1", JSON.stringify({ grade, strokes: strokes.slice(-200) })); } catch { /* Private browsing may disable storage. */ } }, [grade, strokes, storageReady]);
  useEffect(() => { if (section !== "discover" && halfDrawing) setHalfDrawing(false); }, [section, halfDrawing]);

  const toggleHalfDrawing = () => {
    if (halfDrawing) { setHalfDrawing(false); setFeedback("حالت رسم نیمه پایان یافت؛ محور دوباره قابل تنظیم است."); return; }
    setAxis("vertical"); setAxisPosition(50); setShowAxis(true); setShowMirror(true); setDrawMode("free"); setHalfDrawing(true);
    setFeedback("محور قرمز قفل شد. نیمهٔ چپ را بکش؛ نیمهٔ راست هم‌زمان قرینه می‌شود.");
  };
  const openSection = (next: Section) => {
    setSection(next); setFeedback("");
    if (next === "rotation") { setAxis("vertical"); setAxisPosition(50); setShowAxis(true); setShowMirror(true); setRotation(90); }
  };
  const commit = (next: Stroke[]) => { setUndoStack((items) => [...items.slice(-29), strokes]); setRedoStack([]); setStrokes(next); };
  const point = (event: React.PointerEvent<SVGSVGElement>) => {
    const box = svgRef.current?.getBoundingClientRect(); if (!box) return { x: 0, y: 0 };
    return { x: Math.max(0, Math.min(100, (event.clientX - box.left) / box.width * 100)), y: Math.max(0, Math.min(100, (event.clientY - box.top) / box.height * 100)) };
  };
  const startDrawing = (event: React.PointerEvent<SVGSVGElement>) => {
    if (drawMode === "select") { if ((event.target as Element).closest(".symmetry-shape")) { event.preventDefault(); event.currentTarget.setPointerCapture(event.pointerId); const p = point(event); shapeDrag.current = { x: p.x - shapeOffset.x, y: p.y - shapeOffset.y }; } return; }
    if (section === "quiz" || section === "games") return;
    event.preventDefault(); event.currentTarget.setPointerCapture(event.pointerId);
    if (drawMode === "erase") { const p = point(event); let nearest = -1, distance = Number.POSITIVE_INFINITY; strokes.forEach((stroke, index) => { const d = distanceToPolyline(p, stroke.d); if (d < distance) { distance = d; nearest = index; } }); if (nearest >= 0 && distance < 5) commit(strokes.filter((_, index) => index !== nearest)); return; }
    const p = point(event); setLivePath(`M${p.x.toFixed(2)} ${p.y.toFixed(2)}`); strokeStart.current = p; pointerKind.current = drawMode; drawingRef.current = true;
  };
  const moveDrawing = (event: React.PointerEvent<SVGSVGElement>) => {
    if (shapeDrag.current) { const p = point(event); setShapeOffset({ x: p.x - shapeDrag.current.x, y: p.y - shapeDrag.current.y }); return; }
    if (!drawingRef.current) return;
    const p = point(event);
    const nextPath = pointerKind.current === "line" && strokeStart.current
      ? `M${strokeStart.current.x.toFixed(2)} ${strokeStart.current.y.toFixed(2)} L${p.x.toFixed(2)} ${p.y.toFixed(2)}`
      : `${livePath} L${p.x.toFixed(2)} ${p.y.toFixed(2)}`;
    setLivePath(nextPath);
  };
  const finishDrawing = () => { if (shapeDrag.current) { shapeDrag.current = null; return; } if (!drawingRef.current) return; drawingRef.current = false; const d = livePath; setLivePath(""); if (d) commit([...strokes, { d, color, width: lineWidth, mode: pointerKind.current }]); };
  const clear = () => { if (!strokes.length) return; commit([]); setFeedback("صفحه پاک شد؛ می‌توانی با برگشت آن را برگردانی."); };
  const undo = () => { if (!undoStack.length) return; setRedoStack((items) => [...items, strokes]); setStrokes(undoStack.at(-1)!); setUndoStack((items) => items.slice(0, -1)); };
  const redo = () => { if (!redoStack.length) return; setUndoStack((items) => [...items, strokes]); setStrokes(redoStack.at(-1)!); setRedoStack((items) => items.slice(0, -1)); };
  const checkAnswer = () => {
    if (section === "axes") {
      const expected = shapes[shape].axes;
      const correct = axisGuess === expected;
      setFeedback(correct ? `آفرین! ${shapes[shape].name} ${countLabel(expected)} محور تقارن دارد.` : `دوباره بررسی کن؛ ${shapes[shape].name} ${countLabel(expected)} محور تقارن دارد.`);
      if (correct) setScore((s) => s + 1);
      return;
    }
    if (section === "center") {
      const selectedShape = shapes[shape];
      const centerMatches = Math.abs(center.x - (50 + shapeOffset.x)) < .6 && Math.abs(center.y - (50 + shapeOffset.y)) < .6;
      const correct = selectedShape.center && centerMatches && rotation === 180;
      if (correct) setScore((s) => s + 1);
      setFeedback(correct ? "درست است؛ دوران ۱۸۰ درجه حول مرکز شکل، دو تصویر را دقیقاً منطبق می‌کند." : !selectedShape.center ? `${selectedShape.name} مرکز تقارن ندارد؛ بازتاب محوری با دوران نیم‌دور فرق می‌کند.` : !centerMatches ? "این نقطه مرکز شکل نیست؛ مرکز را به نقطهٔ میانی شکل منتقل کن." : "شکل مرکز تقارن دارد؛ تصویر را دقیقاً ۱۸۰ درجه بچرخان.");
      return;
    }
    if (choice === null) { setFeedback("اول یک پاسخ را انتخاب کن."); return; }
    setChecked(true);
    const ok = choice === activeQuestion.answer;
    if (ok) setScore((s) => s + 1);
    setFeedback(ok ? `آفرین! ${activeQuestion.explain}` : `این بار نه؛ ${activeQuestion.explain}`);
  };
  const nextQuestion = () => { setQuizIndex((i) => (i + 1) % 10); setChoice(null); setChecked(false); setFeedback(""); };
  const restart = () => { setQuizIndex(0); setChoice(null); setChecked(false); setScore(0); setFeedback(""); setStrokes([]); setUndoStack([]); setRedoStack([]); setAxisPosition(50); setCenter({ x: 50, y: 50 }); setAxisGuess(0); setShape(0); setShapeOffset({ x: 0, y: 0 }); setShapeScale(1); setRotation(section === "rotation" ? 90 : 0); setFolded(false); setHalfDrawing(false); };
  const toggleFullscreen = () => { const el = svgRef.current?.closest(".symmetry-workbench"); if (!document.fullscreenElement) void el?.requestFullscreen?.(); else void document.exitFullscreen?.(); };
  const mirroredTransform = reflectionTransform(axis, axisPosition);
  const selectedShape = shapes[shape];
  const shapeGroupTransform = `translate(${shapeOffset.x} ${shapeOffset.y}) translate(50 50) ${section === "center" ? "" : `rotate(${rotation}) `}scale(${shapeScale}) translate(-50 -50)`;
  const localCenter = { x: 50 + (center.x - 50 - shapeOffset.x) / shapeScale, y: 50 + (center.y - 50 - shapeOffset.y) / shapeScale };
  const centerTransform = rotationTransform(localCenter, rotation);
  const knownAxes = shapeAxisLines(selectedShape.name, axisAngle);
  const activeSections = sections.filter((item) => grade === 6 || item.id !== "center");

  return <div className="tool-workbench symmetry-workbench" dir="rtl">
    <div className="symmetry-hero"><div><span className="symmetry-eyebrow">تختهٔ هوشمند ریاضی · سما سروستان</span><h2>آزمایشگاه تعاملی تقارن</h2><p>ببین، رسم کن، تا بزن و قرینه‌ها را کشف کن.</p></div><button className="symmetry-icon-btn" type="button" aria-label="نمایش تمام‌صفحه" title="تمام‌صفحه" onClick={toggleFullscreen}><Expand size={19}/></button></div>
    <div className="symmetry-gradebar" aria-label="انتخاب پایه">{grades.map((label, i) => <button type="button" key={label} className={grade === i + 1 ? "is-active" : ""} onClick={() => { setGrade(i + 1); setSection(i === 4 ? "grid" : i === 5 ? "center" : "discover"); setQuizIndex(0); setChoice(null); setChecked(false); setFeedback(""); }}><small>پایه {fa(i + 1)}</small><span>{label}</span></button>)}</div>
    <div className="symmetry-tabs" role="tablist" aria-label="فعالیت‌های آزمایشگاه">{activeSections.map((item) => <button type="button" role="tab" aria-selected={section === item.id} key={item.id} className={section === item.id ? "is-active" : ""} onClick={() => openSection(item.id)}>{item.icon} <span>{item.title}</span></button>)}</div>
    <div className="symmetry-toolbar" aria-label="ابزارهای رسم">
      {[{ id: "select" as const, title: "انتخاب", icon: <Shapes size={17}/> }, { id: "free" as const, title: "رسم آزاد", icon: <Pencil size={17}/> }, { id: "line" as const, title: "خط مستقیم", icon: <Minus size={17}/> }, { id: "erase" as const, title: "پاک‌کن", icon: <Eraser size={17}/> }].map((item) => <button type="button" key={item.id} className={drawMode === item.id ? "is-active" : ""} aria-label={item.title} onClick={() => setDrawMode(item.id)}>{item.icon}<span>{item.title}</span></button>)}
      <label className="symmetry-color" title="رنگ قلم"><input aria-label="رنگ قلم" type="color" value={color} onChange={(e) => setColor(e.target.value)}/><span>رنگ</span></label>
      <label className="symmetry-width">ضخامت<input aria-label="ضخامت خط" type="range" min="0.5" max="4" step="0.5" value={lineWidth} onChange={(e) => setLineWidth(Number(e.target.value))}/></label>
      <button type="button" aria-label="برگشت" disabled={!undoStack.length} onClick={undo}><Undo2 size={17}/></button><button type="button" aria-label="تکرار" disabled={!redoStack.length} onClick={redo}><Redo2 size={17}/></button>
      <button type="button" aria-label="کوچک‌نمایی" onClick={() => setZoom((z) => Math.max(.7, z - .1))}><ZoomOut size={17}/></button><span className="symmetry-zoom">{fa(Math.round(zoom * 100))}٪</span><button type="button" aria-label="بزرگ‌نمایی" onClick={() => setZoom((z) => Math.min(1.4, z + .1))}><ZoomIn size={17}/></button>
      <button type="button" onClick={() => setShowGrid((v) => !v)} aria-pressed={showGrid}><Grid2X2 size={17}/> شبکه</button><button type="button" onClick={() => setShowAxis((v) => !v)} aria-pressed={showAxis} disabled={halfDrawing}>محور</button><button type="button" className="symmetry-clear" onClick={clear}>پاک‌کردن</button>
    </div>
    <div className="symmetry-content">
      <section className="symmetry-stage-card">
        <div className="symmetry-stage-heading">
          <div><strong>{section === "quiz" ? "آزمون تقارن" : section === "games" ? "بازی‌های تقارن" : section === "rotation" ? "چرخش دقیق و بازتاب" : `پایهٔ ${fa(grade)} · ${grades[grade - 1]}`}</strong><small>{section === "center" ? "دوران نیم‌دور با تقارن مرکزی یکی نیست با هر نوع تقارن چرخشی." : section === "rotation" ? "زاویه را انتخاب کن؛ سپس تصویرِ شکلِ چرخیده را نسبت به محور قرمز ببین." : halfDrawing ? "محور قرمز ثابت است؛ نیمهٔ چپ را بکش تا نیمهٔ راست آینه‌ای ساخته شود." : "روی بوم رسم کن؛ تصویر قرینه هم‌زمان نمایش داده می‌شود."}</small></div>
          <div className="symmetry-stage-actions"><button type="button" onClick={() => setShowMirror((v) => !v)} aria-pressed={showMirror} disabled={halfDrawing}>{showMirror ? "پنهان‌کردن قرینه" : "نمایش قرینه"}</button><button type="button" onClick={() => setHelp((v) => !v)} aria-label="راهنمای آموزشی"><HelpCircle size={18}/></button><button type="button" onClick={restart} aria-label="شروع فعالیت جدید"><RotateCcw size={17}/></button></div>
        </div>
        {section === "discover" && <div className="symmetry-practice-actions" role="group" aria-label="انتخاب روش تمرین"><div><strong>محور قرمز و شکل آماده‌اند.</strong><span>روش تمرین را انتخاب کن:</span></div><button type="button" className={`symmetry-half-draw ${halfDrawing ? "is-active" : ""}`} onClick={toggleHalfDrawing} aria-pressed={halfDrawing}>{halfDrawing ? "پایان رسم نیمه" : "قفل محور و رسم نیمه"}</button><button type="button" className="symmetry-fold-start" onClick={() => { setSection("fold"); setFolded(true); setFeedback("کاغذ روی محور قرمز تا شد؛ با «بازکردن کاغذ» می‌توانی دوباره آن را باز کنی."); }}>تا زدن کاغذ</button></div>}
        {help && <div className="symmetry-help"><strong>راهنمای فعالیت</strong><span>{halfDrawing ? "محور قرمز عمودی و وسط بوم قفل است. در نیمهٔ چپ رسم کن؛ هر نقطه در سوی راست با فاصلهٔ برابر بازتاب می‌شود. با «پایان رسم نیمه» تنظیم معمول محور دوباره فعال می‌شود." : "ابزار رسم را انتخاب کن و در یک سوی خط قرمز بکش. هر نقطه در سوی دیگر با فاصلهٔ برابر بازتاب می‌شود. خط محور را می‌توانی با لغزنده جابه‌جا کنی. در حالت تقارن مرکزی، هر نقطه را ۱۸۰ درجه حول مرکز می‌چرخانیم."}</span></div>}
        {section === "rotation" && <div className="symmetry-rotation-panel" aria-label="انتخاب زاویهٔ چرخش شکل">
          <div className="symmetry-rotation-panel__intro"><strong>چرخش شکل و تصویر آینه‌ای</strong><span>چرخش را انتخاب کن؛ قرینه نسبت به محور {axis === "vertical" ? "عمودی" : "افقی"} محاسبه می‌شود.</span></div>
          <div className="symmetry-rotation-panel__choices" role="group" aria-label="زاویه‌های دقیق دوران">{rotationAngles.map((degrees) => <button type="button" key={degrees} aria-label={`چرخش ${fa(degrees)} درجه`} aria-pressed={rotation === degrees} onClick={() => setRotation(degrees)}>{fa(degrees)}°</button>)}</div>
          <div className="symmetry-rotation-panel__readout"><span>زاویهٔ فعال</span><output aria-live="polite">{fa(rotation)}°</output><div className="symmetry-rotation-legend" aria-label="راهنمای رنگ شکل و قرینه"><span><i/>شکل</span><span><i className="is-mirror"/>قرینه</span></div></div>
        </div>}
        {section === "games" && <div className="symmetry-gamebar">{games.map((g, i) => <button key={g} type="button" className={quizIndex === i ? "is-active" : ""} onClick={() => { setQuizIndex(i); setChoice(null); setChecked(false); setFeedback(""); }}><b>{fa(i + 1)}</b>{g}</button>)}</div>}
        <div className="symmetry-board-wrap"><svg ref={svgRef} className="symmetry-board" viewBox="0 0 100 100" role="img" aria-label="بوم تعاملی تقارن" data-folded={section === "fold" ? folded : undefined} style={{ transform: `scale(${zoom})`, touchAction: "none", cursor: drawMode === "free" || drawMode === "line" ? "crosshair" : drawMode === "erase" ? "cell" : "default" }} onPointerDown={startDrawing} onPointerMove={moveDrawing} onPointerUp={finishDrawing} onPointerCancel={finishDrawing}>
          <rect width="100" height="100" fill="#fffefa"/><defs><clipPath id="symmetry-source-half"><rect x="0" y="0" width={axis === "vertical" ? axisPosition : 100} height={axis === "horizontal" ? axisPosition : 100}/></clipPath><clipPath id="symmetry-mirror-half"><rect x={axis === "vertical" ? axisPosition : 0} y={axis === "horizontal" ? axisPosition : 0} width={axis === "vertical" ? 100 - axisPosition : 100} height={axis === "horizontal" ? 100 - axisPosition : 100}/></clipPath></defs>{showGrid && <path d={gridPath(gridSize)} stroke="#d7e9e3" strokeWidth=".28"/>}
          {section === "center" ? <g className="symmetry-shape" transform={shapeGroupTransform}><path d={selectedShape.path} fill="#f6c85f" stroke="#624a22" strokeWidth=".7"/>{showMirror && <path d={selectedShape.path} fill="#f29caa" opacity=".75" stroke="#9c4353" strokeWidth=".6" transform={centerTransform}/>}</g> : <>
            <g data-symmetry-half="source" data-rotation-angle={rotation} clipPath="url(#symmetry-source-half)"><g className="symmetry-shape" transform={shapeGroupTransform}><path d={selectedShape.path} fill="#f6c85f" stroke="#624a22" strokeWidth=".7"/></g></g>
            {showMirror && <g data-symmetry-half="mirror" data-rotation-angle={rotation} clipPath="url(#symmetry-mirror-half)"><g transform={mirroredTransform}><g transform={shapeGroupTransform}><path d={selectedShape.path} fill="#f29caa" opacity=".75" stroke="#9c4353" strokeWidth=".6"/></g></g></g>}
          </>}
          {strokes.map((stroke, i) => <g key={`stroke-${i}`} data-drawing-stroke="true" fill="none" strokeLinecap="round" strokeLinejoin="round">{section === "center" ? <g transform={shapeGroupTransform}><path d={stroke.d} stroke={stroke.color} strokeWidth={stroke.width}/>{showMirror && <path d={stroke.d} stroke={stroke.color} strokeWidth={stroke.width} opacity=".68" transform={centerTransform}/>}</g> : <><g data-symmetry-half="source" data-rotation-angle={rotation} clipPath="url(#symmetry-source-half)"><g transform={shapeGroupTransform}><path d={stroke.d} stroke={stroke.color} strokeWidth={stroke.width}/></g></g>{showMirror && <g data-symmetry-half="mirror" data-rotation-angle={rotation} clipPath="url(#symmetry-mirror-half)"><g transform={mirroredTransform}><g transform={shapeGroupTransform}><path d={stroke.d} stroke={stroke.color} strokeWidth={stroke.width} opacity=".68"/></g></g></g>}</>}</g>)}
          {section === "fold" && <g className={`symmetry-fold-overlay ${folded ? "is-folded" : ""}`} data-fold-state={folded ? "folded" : "open"} style={{ transform: folded ? axis === "vertical" ? "scaleX(-1)" : "scaleY(-1)" : "none", transformOrigin: axis === "vertical" ? `${axisPosition}% 50%` : `50% ${axisPosition}%`, transformBox: "view-box" }}>
            <rect x="0" y="0" width={axis === "vertical" ? axisPosition : 100} height={axis === "horizontal" ? axisPosition : 100} fill="#a8d9ca" fillOpacity=".38" stroke="#557c70" strokeWidth=".55"/>
            <path d={selectedShape.path} fill="#f6c85f" fillOpacity=".36" stroke="#557c70" strokeWidth=".6" clipPath="url(#symmetry-source-half)"/>
          </g>}
          {showAxis && section !== "center" && <g className="symmetry-board-axis" aria-hidden="true">
            <line x1={axis === "vertical" ? axisPosition : 0} x2={axis === "vertical" ? axisPosition : 100} y1={axis === "vertical" ? 0 : axisPosition} y2={axis === "vertical" ? 100 : axisPosition} stroke="#e04e69" strokeWidth="1.1" strokeDasharray="2 1"/>
            <circle className="symmetry-axis-endpoint" data-axis-type="reflection" data-axis-direction={axis} data-axis-edge={axis === "vertical" ? "top" : "left"} cx={axis === "vertical" ? axisPosition : 0} cy={axis === "vertical" ? 0 : axisPosition} r="1.1" fill="#e04e69" stroke="#fffefa" strokeWidth=".4" pointerEvents="none"/>
            <circle className="symmetry-axis-endpoint" data-axis-type="reflection" data-axis-direction={axis} data-axis-edge={axis === "vertical" ? "bottom" : "right"} cx={axis === "vertical" ? axisPosition : 100} cy={axis === "vertical" ? 100 : axisPosition} r="1.1" fill="#e04e69" stroke="#fffefa" strokeWidth=".4" pointerEvents="none"/>
          </g>}
          {section === "center" && <g>
            <line x1="0" x2="100" y1={center.y} y2={center.y} stroke="#5574be" strokeDasharray="2 2"/>
            <line y1="0" y2="100" x1={center.x} x2={center.x} stroke="#5574be" strokeDasharray="2 2"/>
            <circle className="symmetry-axis-endpoint" data-axis-type="center" data-axis-direction="horizontal" data-axis-edge="left" cx="0" cy={center.y} r="1.1" fill="#5574be" stroke="#fffefa" strokeWidth=".4" pointerEvents="none"/>
            <circle className="symmetry-axis-endpoint" data-axis-type="center" data-axis-direction="horizontal" data-axis-edge="right" cx="100" cy={center.y} r="1.1" fill="#5574be" stroke="#fffefa" strokeWidth=".4" pointerEvents="none"/>
            <circle className="symmetry-axis-endpoint" data-axis-type="center" data-axis-direction="vertical" data-axis-edge="top" cx={center.x} cy="0" r="1.1" fill="#5574be" stroke="#fffefa" strokeWidth=".4" pointerEvents="none"/>
            <circle className="symmetry-axis-endpoint" data-axis-type="center" data-axis-direction="vertical" data-axis-edge="bottom" cx={center.x} cy="100" r="1.1" fill="#5574be" stroke="#fffefa" strokeWidth=".4" pointerEvents="none"/>
            <circle cx={center.x} cy={center.y} r="2" fill="#e04e69"/>
          </g>}
          {section === "axes" && showKnownAxes && <g className="symmetry-known-axes" aria-label={`محورهای تقارن ${selectedShape.name}`} pointerEvents="none">{knownAxes.map(([x1, y1, x2, y2], i) => <g key={`${x1}-${y1}-${x2}-${y2}-${i}`}><line x1={x1} y1={y1} x2={x2} y2={y2} stroke="#176fda" strokeWidth="1.05" strokeDasharray="2 1"/><circle cx={(x1 + x2) / 2} cy={(y1 + y2) / 2} r="1.5" fill="#176fda"/></g>)}</g>}
          {livePath && <g data-drawing-live="true" fill="none" strokeLinecap="round" strokeLinejoin="round">{section === "center" ? <g transform={shapeGroupTransform}><path d={livePath} stroke={color} strokeWidth={lineWidth}/>{showMirror && <path d={livePath} stroke={color} strokeWidth={lineWidth} opacity=".68" transform={centerTransform}/>}</g> : <><g data-symmetry-half="source" data-rotation-angle={rotation} clipPath="url(#symmetry-source-half)"><g transform={shapeGroupTransform}><path d={livePath} stroke={color} strokeWidth={lineWidth}/></g></g>{showMirror && <g data-symmetry-half="mirror" data-rotation-angle={rotation} clipPath="url(#symmetry-mirror-half)"><g transform={mirroredTransform}><g transform={shapeGroupTransform}><path d={livePath} stroke={color} strokeWidth={lineWidth} opacity=".68"/></g></g></g>}</>}</g>}
        </svg></div>
        <div className="symmetry-canvas-controls">{section === "fold" && <button type="button" className="symmetry-primary" aria-pressed={folded} onClick={() => { setFolded((v) => !v); setFeedback(folded ? "کاغذ باز شد؛ با انتخاب محور افقی یا عمودی، خط تا را هم عوض کن." : `کاغذ روی محور ${axis === "vertical" ? "عمودی" : "افقی"} تا شد؛ تصویر نیمهٔ رنگی به سوی دیگر بازتاب یافت.`); }}>{folded ? "بازکردن کاغذ" : "تا زدن کاغذ"}</button>}
          {section === "axes" && <div className="symmetry-axis-guess"><span>حدس تعداد محورهای شکل:</span>{selectedShape.axes === "infinite" ? <button type="button" className={axisGuess === "infinite" ? "is-active" : ""} aria-label="انتخاب بی‌شمار محور" aria-pressed={axisGuess === "infinite"} onClick={() => setAxisGuess("infinite")}>بی‌شمار</button> : <><button type="button" aria-label="کاهش تعداد محور" onClick={() => setAxisGuess((v) => typeof v === "number" ? Math.max(0, v - 1) : 0)}>−</button><output>{typeof axisGuess === "number" ? fa(axisGuess) : "بی‌شمار"}</output><button type="button" aria-label="افزایش تعداد محور" onClick={() => setAxisGuess((v) => typeof v === "number" ? Math.min(12, v + 1) : 0)}>+</button></>}<button type="button" className="symmetry-check" onClick={checkAnswer}>بررسی شمارش</button></div>}
          <label>شکل<select aria-label="انتخاب شکل" value={shape} onChange={(e) => { setShape(Number(e.target.value)); setShapeOffset({ x: 0, y: 0 }); setAxisGuess(0); setRotation(section === "rotation" ? 90 : 0); setFeedback(""); }}>{shapes.map((item, i) => <option key={item.name} value={i}>{item.name}</option>)}</select></label>
          <label>اندازه شکل<input aria-label="اندازه شکل" type="range" min="0.65" max="1.5" step="0.05" value={shapeScale} onChange={(e) => setShapeScale(Number(e.target.value))}/></label>
          {section === "grid" && <label>خانهٔ شبکه<input aria-label="اندازه شبکه" type="range" min="5" max="20" step="5" value={gridSize} onChange={(e) => setGridSize(Number(e.target.value))}/><span>{fa(gridSize)}×{fa(gridSize)}</span></label>}
          {section !== "center" ? <><label>جهت آینه<select aria-label="جهت محور" value={axis} disabled={halfDrawing} onChange={(e) => { setAxis(e.target.value as typeof axis); setFolded(false); }}><option value="vertical">عمودی</option><option value="horizontal">افقی</option></select></label><label>جابه‌جایی محور<input aria-label="موقعیت محور" type="range" min="20" max="80" value={axisPosition} disabled={halfDrawing} onChange={(e) => { setAxisPosition(Number(e.target.value)); setFolded(false); }}/></label></> : <><label>زاویهٔ دوران<input aria-label="زاویه دوران" type="range" min="0" max="180" step="15" value={rotation} onChange={(e) => setRotation(Number(e.target.value))}/><span>{fa(rotation)}°</span></label><label>مرکز افقی<input aria-label="مرکز افقی" type="range" min="30" max="70" value={center.x} onChange={(e) => setCenter((current) => ({ ...current, x: Number(e.target.value) }))}/></label><label>مرکز عمودی<input aria-label="مرکز عمودی" type="range" min="30" max="70" value={center.y} onChange={(e) => setCenter((current) => ({ ...current, y: Number(e.target.value) }))}/></label></>}
          {grade >= 3 && section !== "center" && section !== "rotation" && <label>چرخش شکل<input aria-label="چرخش شکل" type="range" min="0" max="360" step="15" value={rotation} onChange={(e) => setRotation(Number(e.target.value))}/><span>{fa(rotation)}°</span></label>}
          {section === "axes" && <button type="button" className="symmetry-reveal-axes" aria-pressed={showKnownAxes} onClick={() => setShowKnownAxes((value) => !value)}>{showKnownAxes ? "پنهان‌کردن محورهای رسم‌شده" : "رسم / نمایش همهٔ محورهای شکل"}</button>}
          {section === "axes" && selectedShape.axes === "infinite" && <label>چرخش محور دایره<input aria-label="چرخش محور دایره" type="range" min="0" max="175" step="5" value={axisAngle} onChange={(event) => setAxisAngle(Number(event.target.value))}/><span>{fa(axisAngle)}°</span></label>}
          {(section === "axes" || section === "center") && <div className="symmetry-shape-facts" aria-live="polite" data-shape={selectedShape.name}><strong>{selectedShape.name}</strong><span>محورهای بازتاب: {countLabel(selectedShape.axes)}</span><span>مرکز تقارن: {selectedShape.center ? "دارد" : "ندارد"}</span></div>}
          {section !== "rotation" && <button type="button" className="symmetry-check" onClick={checkAnswer}>بررسی پاسخ <Check size={16}/></button>}
        </div>
        {(section === "quiz" || section === "games") && <div className="symmetry-quiz"><div className="symmetry-quiz__top"><strong>پرسش {fa(quizIndex + 1)} از ۱۰</strong><span>امتیاز: {fa(score)}</span><button type="button" onClick={() => { setQuizIndex(Math.floor(Math.random() * 10)); setChoice(null); setChecked(false); setFeedback(""); }}>پرسش تصادفی</button></div><p>{activeQuestion.prompt}</p><div className="symmetry-choices">{activeQuestion.choices.map((text, i) => <button type="button" key={text} className={`${choice === i ? "is-selected" : ""} ${checked && i === activeQuestion.answer ? "is-correct" : ""}`} onClick={() => !checked && setChoice(i)}>{fa(i + 1)}. {text}</button>)}</div><div className="symmetry-quiz__actions"><button type="button" className="symmetry-check" onClick={checkAnswer}>بررسی پاسخ</button><button type="button" onClick={nextQuestion}>سؤال بعدی</button><button type="button" onClick={restart}>شروع دوباره</button></div></div>}
        {feedback && <div className={`symmetry-feedback ${feedback.startsWith("آفرین") ? "is-good" : ""}`} role="status">{feedback}</div>}
        <div className="symmetry-status"><span>پایهٔ {fa(grade)} · {section === "center" ? "مرکز تقارن: دوران ۱۸۰ درجه" : `محور ${axis === "vertical" ? "عمودی" : "افقی"}`}{halfDrawing ? " · محور قفل است؛ نیمهٔ چپ را رسم کن" : ""}</span><span>رسم‌ها در همین مرورگر ذخیره می‌شوند.</span></div>
      </section>
      <aside className="symmetry-side"><div className="symmetry-side__title"><span><Shapes size={17}/> درس این پایه</span><small>مرحله را انتخاب کن</small></div>{activeSections.slice(0, 7).map((item) => <button type="button" key={item.id} className={section === item.id ? "is-active" : ""} onClick={() => openSection(item.id)}><b>{item.icon}</b><span>{item.title}<small>{item.id === "rotation" ? "زاویه‌های دقیق و قرینهٔ چرخیده" : item.id === "center" ? "نیم‌دور و مرکز چرخش" : item.id === "grid" ? "نقطه و تصویر قرینه" : item.id === "axes" ? "شمارش خط‌های تقارن" : "فعالیت دیداری و عملی"}</small></span></button>)}<div className="symmetry-side__tip"><strong>نکتهٔ آموزشی</strong><p>{grade === 1 ? "دو طرف هماهنگ‌اند اگر با تا کردن، روی هم قرار بگیرند." : grade === 6 ? "تقارن چرخشی می‌تواند زاویه‌های دیگری داشته باشد؛ تقارن مرکزی دقیقاً با دوران ۱۸۰ درجه تعریف می‌شود." : "قرینه‌ها در دو سوی محور، فاصلهٔ برابر دارند و اندازهٔ شکل تغییر نمی‌کند."}</p></div></aside>
    </div>
  </div>;
}
