import { useEffect, useMemo, useState } from "react";
import { toPersianNumber } from "../../data/grades";

type CoordinatePoint = { x: number; y: number };
type QuadrantMode = "first" | "four";
type MirrorAxis = "x" | "y";
const fa = (value: number) => toPersianNumber(value);
const labels = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
const clamp = (value: number, min: number, max: number) => Math.max(min, Math.min(max, value));

/** Grade-six coordinate activity. Integer points are stored in mathematical coordinates; SVG only maps them to the view box. */
export function SymmetryCoordinateBoard() {
  const [mode, setMode] = useState<QuadrantMode>("first");
  const [mirrorAxis, setMirrorAxis] = useState<MirrorAxis>("x");
  const [points, setPoints] = useState<CoordinatePoint[]>([]);
  const [xInput, setXInput] = useState("2");
  const [yInput, setYInput] = useState("3");
  const [showMirror, setShowMirror] = useState(true);
  const [modeMessage, setModeMessage] = useState("");
  const extent = mode === "first" ? 10 : points.reduce((current, point) => Math.max(current, Math.min(10, Math.abs(point.x)) + 1, Math.min(10, Math.abs(point.y)) + 1), 5);
  const min = mode === "first" ? 0 : -extent;
  const max = mode === "first" ? 10 : extent;
  const inputMin = mode === "first" ? 0 : -10;
  const inputMax = 10;
  const ticks = useMemo(() => Array.from({ length: max - min + 1 }, (_, i) => min + i), [min, max]);
  const axisValue = mode === "first" ? 5 : 0;
  const toSvgX = (x: number) => ((x - min) / (max - min)) * 100;
  const toSvgY = (y: number) => 100 - ((y - min) / (max - min)) * 100;
  const fromSvg = (x: number, y: number) => ({
    x: clamp(Math.round(min + (x / 100) * (max - min)), mode === "first" ? 0 : -10, 10),
    y: clamp(Math.round(min + ((100 - y) / 100) * (max - min)), mode === "first" ? 0 : -10, 10),
  });
  const reflected = (point: CoordinatePoint): CoordinatePoint => mirrorAxis === "x"
    ? { x: point.x, y: 2 * axisValue - point.y }
    : { x: 2 * axisValue - point.x, y: point.y };
  const mirrorPoints = useMemo(() => points.map(reflected), [points, mirrorAxis, axisValue]);
  const pointString = (items: CoordinatePoint[]) => items.map((p) => `${toSvgX(p.x)},${toSvgY(p.y)}`).join(" ");

  useEffect(() => {
    try {
      const raw = localStorage.getItem("sama-symmetry-coordinates-v1");
      if (!raw) return;
      const stored = JSON.parse(raw) as { mode?: QuadrantMode; mirrorAxis?: MirrorAxis; points?: CoordinatePoint[]; showMirror?: boolean };
      if (stored.mode === "first" || stored.mode === "four") setMode(stored.mode);
      if (stored.mirrorAxis === "x" || stored.mirrorAxis === "y") setMirrorAxis(stored.mirrorAxis);
      if (Array.isArray(stored.points) && stored.points.length <= 26 && stored.points.every((p) => Number.isInteger(p.x) && Number.isInteger(p.y) && p.x >= -10 && p.x <= 10 && p.y >= -10 && p.y <= 10)) setPoints(stored.points);
      if (typeof stored.showMirror === "boolean") setShowMirror(stored.showMirror);
    } catch { /* This activity still works if local storage is unavailable. */ }
  }, []);
  useEffect(() => {
    try { localStorage.setItem("sama-symmetry-coordinates-v1", JSON.stringify({ mode, mirrorAxis, points, showMirror })); }
    catch { /* Private browsing may disable storage. */ }
  }, [mode, mirrorAxis, points, showMirror]);

  const addPoint = (point: CoordinatePoint) => {
    if (points.length >= 26) return;
    setPoints((current) => [...current, point]);
  };
  const addFromInputs = () => {
    const x = Number(xInput), y = Number(yInput);
    if (!Number.isInteger(x) || !Number.isInteger(y) || x < (mode === "first" ? 0 : -10) || x > 10 || y < (mode === "first" ? 0 : -10) || y > 10) return;
    addPoint({ x, y });
  };
  const onBoardClick = (event: React.MouseEvent<SVGSVGElement>) => {
    const box = event.currentTarget.getBoundingClientRect();
    if (!box.width || !box.height) return;
    addPoint(fromSvg((event.clientX - box.left) / box.width * 100, (event.clientY - box.top) / box.height * 100));
  };
  const resetForMode = (next: QuadrantMode) => {
    if (next === "first" && points.some((point) => point.x < 0 || point.y < 0)) {
      setModeMessage("برای حفظ همهٔ رأس‌ها، ابتدا رأس‌های دارای مختصات منفی را حذف کنید؛ حالت چهارربع حفظ شد.");
      return;
    }
    setMode(next);
    setModeMessage("");
  };
  const originalAxis = mirrorAxis === "x" ? { x1: 0, y1: toSvgY(axisValue), x2: 100, y2: toSvgY(axisValue) } : { x1: toSvgX(axisValue), y1: 0, x2: toSvgX(axisValue), y2: 100 };
  const reflectedAxisLabel = mode === "first" ? (mirrorAxis === "x" ? "y = ۵" : "x = ۵") : (mirrorAxis === "x" ? "محور x (y = ۰)" : "محور y (x = ۰)");
  const coordsLabel = (p: CoordinatePoint) => `(${fa(p.x)}، ${fa(p.y)})`;

  return <section className="symmetry-coordinate-lab" aria-label="آزمایشگاه تقارن در صفحه مختصات" dir="rtl">
    <div className="symmetry-coordinate-heading"><div><strong>تقارن روی صفحهٔ مختصات</strong><span>نقطه‌ها را با کلیک روی شبکه یا واردکردن مختصات رسم کن؛ بازتاب هر رأس دقیقاً محاسبه می‌شود.</span></div><div className="symmetry-coordinate-modes" role="group" aria-label="نوع صفحهٔ مختصات">
      <button type="button" className={mode === "first" ? "is-active" : ""} aria-pressed={mode === "first"} onClick={() => resetForMode("first")}>ربع اول</button>
      <button type="button" className={mode === "four" ? "is-active" : ""} aria-pressed={mode === "four"} onClick={() => resetForMode("four")}>چهار ربع</button>
    </div></div>
    {modeMessage && <p className="symmetry-coordinate-tip" role="status">{modeMessage}</p>}
    <div className="symmetry-coordinate-layout">
      <div className="symmetry-coordinate-board-wrap">
        <svg className="symmetry-coordinate-board" viewBox="0 0 100 100" role="application" aria-label="شبکهٔ مختصات؛ برای افزودن رأس کلیک کن" onClick={onBoardClick}>
          <rect width="100" height="100" fill="#fffefa"/>
          {ticks.map((tick) => <g key={`grid-${tick}`} aria-hidden="true"><line x1={toSvgX(tick)} y1="0" x2={toSvgX(tick)} y2="100" stroke={tick === axisValue && mirrorAxis === "y" ? "#8191c8" : "#dce8e5"} strokeWidth=".28"/><line x1="0" y1={toSvgY(tick)} x2="100" y2={toSvgY(tick)} stroke={tick === axisValue && mirrorAxis === "x" ? "#8191c8" : "#dce8e5"} strokeWidth=".28"/></g>)}
          <line {...originalAxis} stroke="#365c66" strokeWidth=".9"/>
          {mode === "first" && <><line x1="0" y1="100" x2="100" y2="100" stroke="#1c6372" strokeWidth="1.05"/><line x1="0" y1="0" x2="0" y2="100" stroke="#1c6372" strokeWidth="1.05"/><text x="97" y="96" className="symmetry-coordinate-axis-label">x</text><text x="4" y="5" className="symmetry-coordinate-axis-label">y</text><circle cx="0" cy="100" r="1.45" fill="#e04e69"/><text x="3" y="96" className="symmetry-coordinate-origin-label">مبدأ (۰،۰)</text></>}
          {mode === "four" && <><line x1="0" y1="50" x2="100" y2="50" stroke="#1c6372" strokeWidth="1.05"/><line x1="50" y1="0" x2="50" y2="100" stroke="#1c6372" strokeWidth="1.05"/><text x="96" y="47" className="symmetry-coordinate-axis-label">x</text><text x="53" y="5" className="symmetry-coordinate-axis-label">y</text><circle cx="50" cy="50" r="1.45" fill="#e04e69"/><text x="53" y="47" className="symmetry-coordinate-origin-label">مبدأ</text></>}
          {showMirror && mirrorPoints.length >= 2 && <polyline points={pointString(mirrorPoints)} fill={mirrorPoints.length >= 3 ? "#f29caa22" : "none"} stroke="#c94c69" strokeWidth=".95" strokeDasharray="2 1"/>}
          {points.length >= 2 && <polyline points={pointString(points)} fill={points.length >= 3 ? "#f6c85f2b" : "none"} stroke="#8a6420" strokeWidth="1.05"/>}
          {points.map((p, i) => <g key={`point-${i}`} aria-label={`نقطه ${labels[i]} ${coordsLabel(p)}`}><circle cx={toSvgX(p.x)} cy={toSvgY(p.y)} r="1.7" fill="#356fbe" stroke="white" strokeWidth=".55"/><text x={toSvgX(p.x) + 2} y={toSvgY(p.y) - 2} className="symmetry-coordinate-point-label">{labels[i]}</text></g>)}
          {showMirror && mirrorPoints.map((p, i) => <g key={`mirror-${i}`} aria-label={`قرینه ${labels[i]}′ ${coordsLabel(p)}`}><circle cx={toSvgX(p.x)} cy={toSvgY(p.y)} r="1.55" fill="#d85d78" fillOpacity=".78" stroke="white" strokeWidth=".5"/><text x={toSvgX(p.x) + 2} y={toSvgY(p.y) + 4} className="symmetry-coordinate-mirror-label">{labels[i]}′</text></g>)}
          <text x={Math.max(2, Math.min(80, originalAxis.x1 + 2))} y={Math.max(5, Math.min(96, originalAxis.y1 - 2))} className="symmetry-coordinate-reflection-label">بازتاب نسبت به {reflectedAxisLabel}</text>
        </svg>
      </div>
      <div className="symmetry-coordinate-controls">
        <div className="symmetry-coordinate-axis-choice"><strong>محور بازتاب</strong><div role="group" aria-label="انتخاب محور مختصات"><button type="button" className={mirrorAxis === "x" ? "is-active" : ""} aria-pressed={mirrorAxis === "x"} onClick={() => setMirrorAxis("x")}>{mode === "first" ? "افقی · y=۵" : "محور x"}</button><button type="button" className={mirrorAxis === "y" ? "is-active" : ""} aria-pressed={mirrorAxis === "y"} onClick={() => setMirrorAxis("y")}>{mode === "first" ? "عمودی · x=۵" : "محور y"}</button></div></div>
        <div className="symmetry-coordinate-inputs"><label>x<input aria-label="مختصات x" type="number" min={inputMin} max={inputMax} step="1" value={xInput} onChange={(e) => setXInput(e.target.value)}/></label><label>y<input aria-label="مختصات y" type="number" min={inputMin} max={inputMax} step="1" value={yInput} onChange={(e) => setYInput(e.target.value)}/></label><button type="button" onClick={addFromInputs} disabled={points.length >= 26}>افزودن رأس</button></div>
        <div className="symmetry-coordinate-actions"><button type="button" aria-pressed={showMirror} onClick={() => setShowMirror((v) => !v)}>{showMirror ? "پنهان‌کردن قرینه" : "نمایش قرینه"}</button><button type="button" onClick={() => setPoints((current) => current.slice(0, -1))} disabled={!points.length}>حذف رأس آخر</button><button type="button" onClick={() => setPoints([])} disabled={!points.length}>پاک‌کردن شکل</button></div>
        <div className="symmetry-coordinate-readout" aria-live="polite"><strong>مختصات رأس‌ها</strong>{points.length ? points.map((p, i) => <div key={`readout-${i}`}><span>{labels[i]} = {coordsLabel(p)}</span>{showMirror && <span className="is-mirror">{labels[i]}′ = {coordsLabel(reflected(p))}</span>}</div>) : <p>هنوز رأسی ثبت نشده؛ روی شبکه کلیک کن یا مختصات را وارد کن.</p>}</div>
        <p className="symmetry-coordinate-tip">هر قرینه با حفظ فاصله از محور ساخته می‌شود. در حالت ربع اول، محور تمرین از وسط شبکه می‌گذرد؛ در حالت چهارربع، محورهای مختصات از مبدأ عبور می‌کنند.</p>
      </div>
    </div>
  </section>;
}
