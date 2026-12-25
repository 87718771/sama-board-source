import { Move, RotateCcw, X } from "lucide-react";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { GeometryVisual } from "./GeometryVisual";
import { RulerVisual } from "./RulerVisual";
import { clampScale, normalizeRotation, pointerAngle, scaleFromDrag } from "../lib/instrumentMath";
import { scaleForPhysicalCalibration } from "../lib/rulerMath";
import { baseTenBlocksForLevel, splitBaseTenBlock } from "../lib/baseTen";
import type { ClockTime } from "../lib/clockMath";
import { FractionInstrument, type FractionModel, type FractionOrientation } from "./FractionInstrument";
import { FractionOperationsInstrument } from "./FractionOperationsInstrument";
import { BoardClock } from "./BoardClock";

export { splitBaseTenBlock } from "../lib/baseTen";

export type InstrumentKind = "ruler" | "rulerCm" | "rulerMm" | "protractor" | "triangle" | "triangle3060" | "compass" | "numberLine" | "pattern" | "shapes" | "cube" | "cuisenaire" | "placeValue" | "text" | "division" | "clock" | "fraction" | "fractionCalculator";
export type PlaceValueModel = "onesTens" | "hundreds" | "thousands" | "millions" | "billions";

export type BoardInstrumentState = {
  id: string;
  kind: InstrumentKind;
  x: number;
  y: number;
  scale: number;
  rotation: number;
  compassAngle: number;
  measurementAngle?: number;
  cubeOpen?: boolean;
  cuisenaireLevel?: 0 | 1 | 2 | 3;
  cuisenaireBlocks?: number[];
  placeValueModel?: PlaceValueModel;
  text?: string;
  fontSize?: number;
  divisionDividend?: string;
  divisionDivisor?: string;
  divisionNotes?: string;
  clockHour?: number;
  clockMinute?: number;
  clockSecond?: number;
  clockShowHands?: boolean;
  clockShowDigital?: boolean;
  clockFaceSize?: number;
  clockShowHandles?: boolean;
  clockMinuteStep?: 1 | 5;
  clockRunning?: boolean;
  clockHourColor?: string;
  clockMinuteColor?: string;
  fractionModel?: FractionModel;
  fractionNumerator?: number;
  fractionDenominator?: number;
  fractionFilled?: number[];
  fractionColor?: string;
  fractionOrientation?: FractionOrientation;
  rulerOrientation?: "horizontal" | "vertical";
  rulerLocked?: boolean;
  rulerVisible?: boolean;
  rulerCalibrationScale?: number;
  rulerCalibrationWidth?: number;
  rulerCalibrationHeight?: number;
  rulerCalibrationMeasuredMm?: number;
  rulerCalibrationOrientation?: "horizontal" | "vertical";
};

type BoardInstrumentProps = {
  instrument: BoardInstrumentState;
  selected: boolean;
  onSelect: (id: string) => void;
  onChange: (id: string, patch: Partial<BoardInstrumentState>) => void;
  onRemove: (id: string) => void;
};

const labels: Record<InstrumentKind, string> = {
  ruler: "خط‌کش",
  rulerCm: "خط‌کش سانتی‌متری",
  rulerMm: "خط‌کش میلی‌متری",
  protractor: "نقاله",
  triangle: "گونیا ۴۵–۴۵–۹۰",
  triangle3060: "گونیا ۳۰–۶۰–۹۰",
  compass: "پرگار",
  numberLine: "محور اعداد",
  pattern: "الگوی شکل‌ها",
  shapes: "مجموعه شکل‌ها",
  cube: "مکعب سه‌بعدی",
  cuisenaire: "کوییزنر ارزش مکانی",
  placeValue: "جدول ارزش مکانی",
  text: "متن",
  division: "تقسیم چکشی",
  clock: "ساعت آموزشی",
  fraction: "کسر تصویری",
  fractionCalculator: "محاسبات کسرها",
};

const fa = (value: number) => Math.round(value).toLocaleString("fa-IR", { useGrouping: false });
const BOARD_MARGIN = 18;
const MAX_VISIBLE_BASE_TEN_BLOCKS = 120;

export function BoardInstrument({ instrument, selected, onSelect, onChange, onRemove }: BoardInstrumentProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  const visualRef = useRef<HTMLDivElement>(null);
  const drag = useRef<{ pointerId: number; x: number; y: number; startX: number; startY: number } | null>(null);
  const resizeDrag = useRef<{ pointerId: number; scale: number; cx: number; cy: number; radius: number } | null>(null);
  const rotateDrag = useRef<{ pointerId: number; rotation: number; cx: number; cy: number; angle: number } | null>(null);
  const animationTimer = useRef<number | null>(null);
  const handleTimer = useRef<number | null>(null);
  const ensureFitsRef = useRef<() => void>(() => {});
  const [focused, setFocused] = useState(false);
  const [animating, setAnimating] = useState(false);
  const [handlesVisible, setHandlesVisible] = useState(false);
  const [selectedBlock, setSelectedBlock] = useState<number | null>(null);
  const [viewport, setViewport] = useState(() => ({ width: typeof window === "undefined" ? 0 : window.innerWidth, height: typeof window === "undefined" ? 0 : window.innerHeight }));
  const [calibrationMessage, setCalibrationMessage] = useState("");
  const { id, kind, x, y, scale, rotation, compassAngle, measurementAngle = 60, cubeOpen = false, cuisenaireLevel = 0 } = instrument;
  const displayScale = clampScale(scale);
  const clockHandlesEnabled = kind !== "clock" || instrument.clockShowHandles === true;
  const isPrecisionRuler = kind === "rulerCm" || kind === "rulerMm";
  const rulerOrientation = instrument.rulerOrientation ?? "horizontal";
  const rulerLocked = isPrecisionRuler && (instrument.rulerLocked ?? false);
  const calibrationValid = isPrecisionRuler && Number.isFinite(instrument.rulerCalibrationScale)
    && Math.abs(Number(instrument.rulerCalibrationScale) - displayScale) < .002
    && instrument.rulerCalibrationWidth === viewport.width && instrument.rulerCalibrationHeight === viewport.height
    && instrument.rulerCalibrationOrientation === rulerOrientation;
  const blocks = instrument.cuisenaireBlocks ?? (cuisenaireLevel === 0 ? [1000, 100, 10, 1] : baseTenBlocksForLevel(cuisenaireLevel));

  useEffect(() => {
    const updateViewport = () => setViewport({ width: window.innerWidth, height: window.innerHeight });
    window.addEventListener("resize", updateViewport);
    return () => window.removeEventListener("resize", updateViewport);
  }, []);

  // Measure the actual scaled card, rotated visual and all attached handles rather
  // than assuming a fixed percentage inset. A tiny board keeps the usable .55 minimum.
  const placement = (nextX: number, nextY: number, requestedScale = displayScale) => {
    const root = rootRef.current;
    const host = root?.parentElement?.getBoundingClientRect();
    const box = root?.getBoundingClientRect();
    const safeX = Number.isFinite(nextX) ? nextX : 50;
    const safeY = Number.isFinite(nextY) ? nextY : 50;
    if (!root || !host || !box || !host.width || !host.height || !box.width || !box.height) {
      return { x: safeX, y: safeY, scale: clampScale(requestedScale) };
    }
    const boardMargin = kind === "fraction" || kind === "fractionCalculator" ? 0 : BOARD_MARGIN;
    const cx = box.left + box.width / 2, cy = box.top + box.height / 2;
    const boxes = [box, ...Array.from(root.querySelectorAll<HTMLElement>(".board-instrument__rotating-visual, .board-instrument__move-handle, .board-instrument__resize, .board-instrument__rotate-handle, .board-instrument__remove-handle"), (element) => element.getBoundingClientRect())];
    const left = (cx - Math.min(...boxes.map((rect) => rect.left))) / displayScale;
    const right = (Math.max(...boxes.map((rect) => rect.right)) - cx) / displayScale;
    const top = (cy - Math.min(...boxes.map((rect) => rect.top))) / displayScale;
    const bottom = (Math.max(...boxes.map((rect) => rect.bottom)) - cy) / displayScale;
    const fitScale = Math.min((host.width - boardMargin * 2) / (left + right), (host.height - boardMargin * 2) / (top + bottom));
    const nextScale = clampScale(Math.min(clampScale(requestedScale), fitScale));
    const minX = (left * nextScale + boardMargin) / host.width * 100;
    const maxX = 100 - (right * nextScale + boardMargin) / host.width * 100;
    const minY = (top * nextScale + boardMargin) / host.height * 100;
    const maxY = 100 - (bottom * nextScale + boardMargin) / host.height * 100;
    return {
      x: minX <= maxX ? Math.max(minX, Math.min(maxX, safeX)) : 50,
      y: minY <= maxY ? Math.max(minY, Math.min(maxY, safeY)) : 50,
      scale: nextScale,
    };
  };

  ensureFitsRef.current = () => {
    const next = placement(x, y, scale);
    if (!Number.isFinite(x) || !Number.isFinite(y) || !Number.isFinite(scale) ||
        Math.abs(next.x - x) > .01 || Math.abs(next.y - y) > .01 || Math.abs(next.scale - scale) > .001) {
      onChange(id, next);
    }
  };
  useLayoutEffect(() => { ensureFitsRef.current(); });
  useEffect(() => {
    const root = rootRef.current;
    if (!root || typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(() => ensureFitsRef.current());
    observer.observe(root);
    if (root.parentElement) observer.observe(root.parentElement);
    return () => observer.disconnect();
  }, [id]);
  useEffect(() => () => {
    if (animationTimer.current !== null) window.clearTimeout(animationTimer.current);
    if (handleTimer.current !== null) window.clearTimeout(handleTimer.current);
  }, []);

  const showHandles = () => {
    setHandlesVisible(true);
    if (handleTimer.current !== null) window.clearTimeout(handleTimer.current);
  };

  const hideHandlesSoon = () => {
    if (handleTimer.current !== null) window.clearTimeout(handleTimer.current);
    handleTimer.current = window.setTimeout(() => {
      setHandlesVisible(false);
      handleTimer.current = null;
    }, 1100);
  };

  useEffect(() => {
    if (kind !== "clock" || !instrument.clockRunning) return;
    const timer = window.setInterval(() => {
      const total = (((instrument.clockHour ?? 3) % 12) * 3600 + (instrument.clockMinute ?? 0) * 60 + (instrument.clockSecond ?? 0) + 1) % 43200;
      onChange(id, { clockHour: Math.floor(total / 3600) || 12, clockMinute: Math.floor(total % 3600 / 60), clockSecond: total % 60 });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [id, kind, instrument.clockRunning, instrument.clockHour, instrument.clockMinute, instrument.clockSecond, onChange]);

  const splitBlock = (index: number) => {
    if (index < 0 || (blocks[index] !== 1000 && blocks[index] !== 100 && blocks[index] !== 10)) return;
    onChange(id, { cuisenaireBlocks: splitBaseTenBlock(blocks, index) });
    setSelectedBlock(null);
  };

  const onKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    if ((event.target as HTMLElement).closest("button, input")) return;
    if (event.key === "Delete" || event.key === "Backspace") { event.preventDefault(); onRemove(id); }
  };

  const onDoubleClick = (event: React.MouseEvent<HTMLDivElement>) => {
    if ((event.target as HTMLElement).closest("button, input")) return;
    if (kind === "cube") {
      if (animationTimer.current !== null) window.clearTimeout(animationTimer.current);
      setAnimating(true);
      onChange(id, { cubeOpen: !cubeOpen });
      animationTimer.current = window.setTimeout(() => { setAnimating(false); animationTimer.current = null; }, 1500);
    }
    // Cuisenaire splitting belongs to an individual block, never the group root.
  };

  const onPointerDown = (event: React.PointerEvent<HTMLDivElement>) => {
    const target = event.target as HTMLElement;
    onSelect(id);
    showHandles();
    if (rulerLocked) return;
    const control = target.closest("button, input, label, [data-instrument-no-drag]");
    if (!event.isPrimary || (event.pointerType === "mouse" && event.button !== 0) || (control && !target.closest("[data-instrument-drag]"))) return;
    event.preventDefault();
    event.currentTarget.setPointerCapture(event.pointerId);
    drag.current = { pointerId: event.pointerId, x, y, startX: event.clientX, startY: event.clientY };
  };

  const onPointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
    if (rulerLocked || !drag.current || event.pointerId !== drag.current.pointerId) return;
    const host = event.currentTarget.parentElement?.getBoundingClientRect();
    if (!host || !host.width || !host.height) return;
    onChange(id, placement(
      drag.current.x + ((event.clientX - drag.current.startX) / host.width) * 100,
      drag.current.y + ((event.clientY - drag.current.startY) / host.height) * 100,
    ));
  };

  const stopDrag = () => {
    drag.current = null;
    hideHandlesSoon();
  };

  const startResize = (event: React.PointerEvent<HTMLButtonElement>) => {
    showHandles();
    event.preventDefault();
    event.stopPropagation();
    if (rulerLocked) return;
    if (!event.isPrimary || (event.pointerType === "mouse" && event.button !== 0)) return;
    const resizeTarget = kind === "fraction" ? rootRef.current?.querySelector<HTMLElement>(".fraction-instrument__graphic") : visualRef.current;
    const box = resizeTarget?.getBoundingClientRect();
    if (!box) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    const cx = box.left + box.width / 2, cy = box.top + box.height / 2;
    resizeDrag.current = { pointerId: event.pointerId, scale: displayScale, cx, cy, radius: Math.hypot(event.clientX - cx, event.clientY - cy) };
  };

  const resizeByPointer = (event: React.PointerEvent<HTMLButtonElement>) => {
    event.stopPropagation();
    const active = resizeDrag.current;
    if (!active || event.pointerId !== active.pointerId) return;
    onChange(id, placement(x, y, scaleFromDrag(active.scale, active.radius, Math.hypot(event.clientX - active.cx, event.clientY - active.cy))));
  };

  const startRotate = (event: React.PointerEvent<HTMLButtonElement>) => {
    showHandles();
    event.preventDefault();
    event.stopPropagation();
    if (rulerLocked) return;
    if (!event.isPrimary || (event.pointerType === "mouse" && event.button !== 0)) return;
    const box = visualRef.current?.getBoundingClientRect();
    if (!box) return;
    const cx = box.left + box.width / 2, cy = box.top + box.height / 2;
    event.currentTarget.setPointerCapture(event.pointerId);
    rotateDrag.current = { pointerId: event.pointerId, rotation, cx, cy, angle: pointerAngle(event.clientX, event.clientY, cx, cy) };
  };

  const rotateByPointer = (event: React.PointerEvent<HTMLButtonElement>) => {
    event.stopPropagation();
    const active = rotateDrag.current;
    if (!active || event.pointerId !== active.pointerId) return;
    onChange(id, { rotation: Math.round(normalizeRotation(active.rotation + pointerAngle(event.clientX, event.clientY, active.cx, active.cy) - active.angle)) });
  };

  const stopControl = (event: React.PointerEvent<HTMLButtonElement>) => {
    event.stopPropagation();
    hideHandlesSoon();
    resizeDrag.current = null;
    rotateDrag.current = null;
    if (event.currentTarget.hasPointerCapture(event.pointerId)) event.currentTarget.releasePointerCapture(event.pointerId);
  };

  const calibrateRuler = () => {
    const raw = window.prompt("طول فیزیکیِ دیده‌شدهٔ کل خط‌کش (از صفر تا ۲۰ سانتی‌متر) را با خط‌کش واقعی، بر حسب میلی‌متر وارد کنید. نمونه: ۱۶۰", "200");
    if (raw === null) return;
    const measuredMm = Number(raw.replace(/[۰-۹]/g, (digit) => String("۰۱۲۳۴۵۶۷۸۹".indexOf(digit))).replace(/[٠-٩]/g, (digit) => String("٠١٢٣٤٥٦٧٨٩".indexOf(digit))).trim());
    const targetScale = scaleForPhysicalCalibration(displayScale, measuredMm);
    if (!targetScale || measuredMm < 10 || measuredMm > 1000 || targetScale < .55 || targetScale > 3.25) {
      setCalibrationMessage("مقدار باید ۱۰ تا ۱۰۰۰ میلی‌متر باشد و اندازهٔ هدف در محدودهٔ بوم جا شود.");
      return;
    }
    onChange(id, {
      scale: targetScale,
      rulerCalibrationScale: targetScale,
      rulerCalibrationWidth: viewport.width,
      rulerCalibrationHeight: viewport.height,
      rulerCalibrationMeasuredMm: measuredMm,
      rulerCalibrationOrientation: rulerOrientation,
    });
    setCalibrationMessage("اندازه با مقدار اندازه‌گیری‌شده تنظیم شد.");
  };

  return (
    <div
      ref={rootRef}
      data-instrument-kind={kind}
      className={`board-instrument board-instrument--${kind} ${focused ? "is-focused" : ""} ${selected ? "is-selected" : ""} ${animating ? "is-animating" : ""} ${handlesVisible ? "is-handles-visible" : ""} ${kind === "clock" && clockHandlesEnabled ? "clock-handles-enabled" : ""} ${rulerLocked ? "is-locked" : ""}`}
      style={{ left: `${x}%`, top: `${y}%`, transform: `translate(-50%, -50%) scale(${displayScale})`, "--instrument-control-counter-rotation": `${-rotation}deg` } as import("react").CSSProperties}
      tabIndex={0}
      role="group"
      aria-label={labels[kind]}
      onFocus={() => { setFocused(true); onSelect(id); }}
      onBlur={(event) => { if (!event.currentTarget.contains(event.relatedTarget)) setFocused(false); }}
      onKeyDown={onKeyDown}
      onDoubleClick={onDoubleClick}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={stopDrag}
      onPointerCancel={stopDrag}
      onLostPointerCapture={stopDrag}
    >
      {kind !== "cuisenaire" && kind !== "text" && <div className="board-instrument__head"><strong>{labels[kind]}</strong>{kind === "clock" ? <button type="button" data-export-ignore aria-label="حذف ساعت آموزشی" title="حذف ساعت آموزشی" onClick={() => onRemove(id)}><X size={12} /></button> : <span className="board-instrument__hint">{kind === "cube" ? "دوبارکلیک" : ""}</span>}</div>}
      <div className="board-instrument__visual-stage">
        <div ref={visualRef} className="board-instrument__rotating-visual" style={{ transform: `rotate(${rotation}deg)` }}>
          <InstrumentVisual
            kind={kind} rulerOrientation={rulerOrientation} compassAngle={compassAngle} measurementAngle={measurementAngle}
            cubeOpen={cubeOpen} blocks={blocks} selectedBlock={selectedBlock} onSelectBlock={setSelectedBlock} onSplitBlock={splitBlock}
            placeValueModel={instrument.placeValueModel} text={instrument.text} fontSize={instrument.fontSize}
            onTextChange={(text) => onChange(id, { text })} divisionDividend={instrument.divisionDividend} divisionDivisor={instrument.divisionDivisor}
            divisionNotes={instrument.divisionNotes} onDivisionChange={(patch) => onChange(id, patch)}
            clockTime={{ hour: instrument.clockHour ?? 3, minute: instrument.clockMinute ?? 0, second: instrument.clockSecond ?? 0 }}
            onClockChange={(clockTime) => onChange(id, { clockHour: clockTime.hour, clockMinute: clockTime.minute, clockSecond: clockTime.second ?? 0 })}
            clockShowHands={instrument.clockShowHands ?? true} clockShowDigital={instrument.clockShowDigital ?? true}
            clockShowHandles={instrument.clockShowHandles ?? false} clockFaceSize={instrument.clockFaceSize ?? 228}
            onClockToggle={(patch) => onChange(id, patch)} clockMinuteStep={instrument.clockMinuteStep ?? 5}
            clockRunning={instrument.clockRunning ?? false} clockHourColor={instrument.clockHourColor} clockMinuteColor={instrument.clockMinuteColor}
            fractionModel={instrument.fractionModel ?? "circle"} fractionNumerator={instrument.fractionNumerator ?? 1}
            fractionDenominator={instrument.fractionDenominator ?? 4} fractionFilled={instrument.fractionFilled ?? [0]}
            fractionColor={instrument.fractionColor ?? "#6b58c9"} fractionOrientation={instrument.fractionOrientation ?? "horizontal"}
            onFractionChange={(patch) => onChange(id, {
              ...(patch.model !== undefined ? { fractionModel: patch.model } : {}),
              ...(patch.numerator !== undefined ? { fractionNumerator: patch.numerator } : {}),
              ...(patch.denominator !== undefined ? { fractionDenominator: patch.denominator } : {}),
              ...(patch.filled !== undefined ? { fractionFilled: patch.filled } : {}),
              ...(patch.color !== undefined ? { fractionColor: patch.color } : {}),
              ...(patch.orientation !== undefined ? { fractionOrientation: patch.orientation } : {}),
            })}
            moveHandle={kind === "fraction" ? <button type="button" className="board-instrument__move-handle" data-instrument-drag data-export-ignore title={`جابه‌جایی ${labels[kind]}`} aria-label={`جابه‌جایی ${labels[kind]}`}><Move size={13} /></button> : undefined}
            rotateHandle={kind === "fraction" ? <button type="button" className="board-instrument__rotate-handle" title="برای چرخش بکشید" aria-label={`چرخش ${labels[kind]}`} onPointerDown={startRotate} onPointerMove={rotateByPointer} onPointerUp={stopControl} onPointerCancel={stopControl} onLostPointerCapture={stopControl}><RotateCcw size={13} /></button> : undefined}
            removeHandle={kind === "fraction" ? <button type="button" className="board-instrument__remove-handle" data-export-ignore title={`حذف ${labels[kind]}`} aria-label={`حذف ${labels[kind]}`} onClick={() => onRemove(id)}><X size={12} /></button> : undefined}
            resizeHandle={kind === "fraction" ? <button type="button" className="board-instrument__resize" title="برای تغییر اندازه بکشید" onPointerDown={startResize} onPointerMove={resizeByPointer} onPointerUp={stopControl} onPointerCancel={stopControl} onLostPointerCapture={stopControl} aria-label={`تغییر اندازه ${labels[kind]}`} /> : undefined}
          />
          {kind !== "fraction" && <>
            {!rulerLocked && clockHandlesEnabled && <button type="button" className="board-instrument__move-handle" data-instrument-drag data-export-ignore title={`جابه‌جایی ${labels[kind]}`} aria-label={`جابه‌جایی ${labels[kind]}`}><Move size={13} /></button>}
            {!rulerLocked && clockHandlesEnabled && <button type="button" className="board-instrument__resize" title="برای تغییر اندازه بکشید" onPointerDown={startResize} onPointerMove={resizeByPointer} onPointerUp={stopControl} onPointerCancel={stopControl} onLostPointerCapture={stopControl} aria-label={`تغییر اندازه ${labels[kind]}`} />}
            {clockHandlesEnabled && <button type="button" className="board-instrument__remove-handle" data-export-ignore title={`حذف ${labels[kind]}`} aria-label={`حذف ${labels[kind]}`} onClick={() => onRemove(id)}><X size={12} /></button>}
            {!rulerLocked && clockHandlesEnabled && <button type="button" className="board-instrument__rotate-handle" title="برای چرخش بکشید" aria-label={`چرخش ${labels[kind]}`} onPointerDown={startRotate} onPointerMove={rotateByPointer} onPointerUp={stopControl} onPointerCancel={stopControl} onLostPointerCapture={stopControl}><RotateCcw size={13} /></button>}
          </>}
        </div>
      </div>
      {isPrecisionRuler && <div className="ruler-controls" data-instrument-no-drag aria-label={`کنترل‌های ${labels[kind]}`}>
        <button type="button" aria-pressed={rulerOrientation === "horizontal"} onClick={() => onChange(id, { rulerOrientation: "horizontal", rulerCalibrationScale: undefined, rulerCalibrationWidth: undefined, rulerCalibrationHeight: undefined, rulerCalibrationMeasuredMm: undefined, rulerCalibrationOrientation: undefined })}>افقی</button>
        <button type="button" aria-pressed={rulerOrientation === "vertical"} onClick={() => onChange(id, { rulerOrientation: "vertical", rulerCalibrationScale: undefined, rulerCalibrationWidth: undefined, rulerCalibrationHeight: undefined, rulerCalibrationMeasuredMm: undefined, rulerCalibrationOrientation: undefined })}>عمودی</button>
        <button type="button" aria-pressed={rulerLocked} onClick={() => onChange(id, { rulerLocked: !rulerLocked })}>{rulerLocked ? "آزادکردن" : "قفل"}</button>
        <button type="button" onClick={calibrateRuler}>کالیبراسیون فیزیکی</button>
        <button type="button" onClick={() => onChange(id, { rulerVisible: false })}>پنهان‌کردن</button>
        <span className="ruler-controls__status">{calibrationValid ? `کالیبره؛ مرجع ${fa(instrument.rulerCalibrationMeasuredMm ?? 200)} میلی‌متر` : instrument.rulerCalibrationScale === undefined ? calibrationMessage || "مقیاس منطقی؛ اندازهٔ فیزیکی کالیبره نشده" : "مقیاس منطقی؛ کالیبراسیون فیزیکی نیاز به تکرار دارد"}</span>
      </div>}
      {kind === "protractor" && <label className="board-instrument__angle-control"><span>زاویه <output>{fa(measurementAngle)}°</output></span><input aria-label="زاویه نقاله" type="range" dir="ltr" min="0" max="180" step="1" value={Math.min(180, measurementAngle)} onChange={(event) => onChange(id, { measurementAngle: Number(event.target.value) })} /></label>}
      {kind === "compass" && <label className="board-instrument__angle-control"><span>بازشدگی <output>{fa(compassAngle)}°</output></span><input aria-label="بازشدگی پرگار" type="range" dir="ltr" min="20" max="160" value={compassAngle} onChange={(event) => onChange(id, { compassAngle: Number(event.target.value) })} /></label>}
    </div>
  );
}

type InstrumentVisualProps = {
  kind: InstrumentKind;
  rulerOrientation?: "horizontal" | "vertical";
  compassAngle: number;
  measurementAngle: number;
  cubeOpen: boolean;
  blocks: number[];
  selectedBlock: number | null;
  onSelectBlock: (index: number) => void;
  onSplitBlock: (index: number) => void;
  placeValueModel?: PlaceValueModel;
  text?: string;
  fontSize?: number;
  onTextChange?: (text: string) => void;
  divisionDividend?: string;
  divisionDivisor?: string;
  divisionNotes?: string;
  onDivisionChange?: (patch: Partial<BoardInstrumentState>) => void;
  clockTime?: ClockTime;
  onClockChange?: (time: ClockTime) => void;
  clockShowHands?: boolean;
  clockShowDigital?: boolean;
  clockShowHandles?: boolean;
  clockFaceSize?: number;
  onClockToggle?: (patch: Partial<BoardInstrumentState>) => void;
  clockMinuteStep?: 1 | 5;
  clockRunning?: boolean;
  clockHourColor?: string;
  clockMinuteColor?: string;
  fractionModel: FractionModel;
  fractionNumerator: number;
  fractionDenominator: number;
  fractionFilled: number[];
  fractionColor: string;
  fractionOrientation: FractionOrientation;
  onFractionChange?: (patch: { model?: FractionModel; numerator?: number; denominator?: number; filled?: number[]; color?: string; orientation?: FractionOrientation }) => void;
  resizeHandle?: import("react").ReactNode;
  moveHandle?: import("react").ReactNode;
  rotateHandle?: import("react").ReactNode;
  removeHandle?: import("react").ReactNode;
}

function InstrumentVisual({
  kind, rulerOrientation = "horizontal", compassAngle, measurementAngle, cubeOpen, blocks, selectedBlock, onSelectBlock, onSplitBlock,
  placeValueModel = "hundreds", text = "", fontSize = 30, onTextChange,
  divisionDividend = "", divisionDivisor = "", divisionNotes = "", onDivisionChange,
  clockTime = { hour: 3, minute: 0 }, onClockChange, clockShowHands = true, clockShowDigital = true,
  clockShowHandles = false, clockFaceSize = 228, onClockToggle, clockMinuteStep = 5, clockRunning = false,
  clockHourColor, clockMinuteColor, fractionModel, fractionNumerator, fractionDenominator, fractionFilled, fractionColor,
  fractionOrientation, onFractionChange, resizeHandle, moveHandle, rotateHandle, removeHandle,
}: InstrumentVisualProps) {
  if (kind === "text") return <div className="instrument-text" data-instrument-no-drag><textarea value={text} onChange={(event) => onTextChange?.(event.target.value)} onInput={(event) => { event.currentTarget.style.height = "auto"; event.currentTarget.style.height = `${event.currentTarget.scrollHeight}px`; }} placeholder="اینجا تایپ کنید…" aria-label="متن روی تخته" style={{ fontSize }} /></div>;
  if (kind === "division") return <DivisionTool dividend={divisionDividend} divisor={divisionDivisor} notes={divisionNotes} onChange={onDivisionChange} />;
  if (kind === "clock") return <BoardClock time={clockTime} onChange={onClockChange ?? (() => {})} showHands={clockShowHands} showDigital={clockShowDigital} showHandles={clockShowHandles} faceSize={clockFaceSize} onToggle={(patch) => onClockToggle?.(patch)} minuteStep={clockMinuteStep} running={clockRunning} hourColor={clockHourColor} minuteColor={clockMinuteColor} />;
  if (kind === "fraction") return <FractionInstrument model={fractionModel} numerator={fractionNumerator} denominator={fractionDenominator} filled={fractionFilled} color={fractionColor} orientation={fractionOrientation} moveHandle={moveHandle} rotateHandle={rotateHandle} removeHandle={removeHandle} resizeHandle={resizeHandle} onChange={(patch) => onFractionChange?.(patch)} />;
  if (kind === "fractionCalculator") return <FractionOperationsInstrument />;
  if (kind === "protractor" || kind === "compass" || kind === "triangle" || kind === "triangle3060") return <GeometryVisual kind={kind} compassAngle={compassAngle} angle={measurementAngle} />;
  if (kind === "rulerCm") return <RulerVisual kind="cm" orientation={rulerOrientation} />;
  if (kind === "rulerMm") return <RulerVisual kind="mm" orientation={rulerOrientation} />;
  if (kind === "ruler") return <div className="instrument-visual instrument-ruler" dir="ltr">{Array.from({ length: 13 }, (_, index) => <i key={index}>{fa(index)}</i>)}</div>;
  if (kind === "numberLine") return <div className="instrument-visual instrument-numberline" dir="ltr" role="img" aria-label="محور اعداد مثبت از صفر تا ده">{Array.from({ length: 11 }, (_, index) => <i key={index}>{fa(index)}</i>)}</div>;
  if (kind === "pattern") return <div className="instrument-visual instrument-pattern"><i /><b /><i /><b /><i /><b /></div>;
  if (kind === "shapes") return <div className="instrument-visual instrument-shapes"><i className="shape-square" /><i className="shape-circle" /><i className="shape-triangle" /><i className="shape-rectangle" /><i className="shape-diamond" /></div>;
  if (kind === "cube") return <div className={`instrument-visual instrument-cube ${cubeOpen ? "is-open" : ""}`}><div className="cube-scene"><div className="cube-3d"><i className="cube-face cube-face--front">۱</i><i className="cube-face cube-face--back" /><i className="cube-face cube-face--right">۲</i><i className="cube-face cube-face--left">۳</i><i className="cube-face cube-face--top">۴</i><i className="cube-face cube-face--bottom">۵</i></div></div><span className="cube-caption">{cubeOpen ? "گستردهٔ مکعب" : "مکعب سه‌بعدی"}</span></div>;
  if (kind === "cuisenaire") return <div className="instrument-base-ten">
    <div className="base-ten-stage" data-instrument-no-drag>
      {blocks.slice(0, MAX_VISIBLE_BASE_TEN_BLOCKS).map((value, index) => <button
        type="button"
        key={index}
        className={`base-ten-block base-ten-block--${value}`}
        data-base-ten-value={value}
        data-base-ten-index={index}
        aria-label={`بستهٔ ${fa(value)}، شمارهٔ ${fa(index + 1)}${value > 1 ? "؛ برای بازکردن دوبارکلیک کنید یا کلید ورود را بزنید" : "؛ یکان باز نمی‌شود"}`}
        aria-pressed={selectedBlock === index}
        onClick={(event) => { event.stopPropagation(); if (value === 10) onSplitBlock(index); else onSelectBlock(index); }}
        onDoubleClick={(event) => { event.stopPropagation(); if (value === 1000 || value === 100) onSplitBlock(index); }}
        onKeyDown={(event) => { if (event.key === "Enter") { event.preventDefault(); event.stopPropagation(); onSplitBlock(index); } }}
      >
        <span className={`base-ten-solid base-ten-solid--${value}`} aria-hidden="true">{value === 1000 && <><span className="base-ten-cube-face base-ten-cube-face--top" /><span className="base-ten-cube-face base-ten-cube-face--right" /><span className="base-ten-cube-face base-ten-cube-face--front" /></>}</span>
      </button>)}
    </div>
  </div>;
  if (kind === "placeValue") return <PlaceValueTable model={placeValueModel} />;
  return <div className="instrument-visual instrument-compass"><div className="compass-leg compass-leg--left" style={{ transform: `rotate(${-compassAngle / 2}deg)` }} /><div className="compass-leg compass-leg--right" style={{ transform: `rotate(${compassAngle / 2}deg)` }} /><span className="compass-joint" /><b>{fa(compassAngle)}°</b></div>;
}

const toEnglishDigits = (value: string) => value.replace(/[۰-۹]/g, (digit) => String("۰۱۲۳۴۵۶۷۸۹".indexOf(digit))).replace(/[^0-9]/g, "");

function DivisionTool({ dividend, divisor, notes, onChange }: { dividend: string; divisor: string; notes: string; onChange?: (patch: Partial<BoardInstrumentState>) => void }) {
  const dividendNumber = Number(toEnglishDigits(dividend));
  const divisorNumber = Number(toEnglishDigits(divisor));
  const valid = dividend !== "" && divisor !== "" && Number.isSafeInteger(dividendNumber) && Number.isSafeInteger(divisorNumber) && divisorNumber > 0;
  const quotient = valid ? Math.floor(dividendNumber / divisorNumber) : "—";
  const remainder = valid ? dividendNumber % divisorNumber : "—";
  return <div className="division-tool" data-instrument-no-drag dir="rtl">
    <div className="division-tool__title">تقسیم چکشی</div>
    <div className="division-tool__inputs">
      <label>مقسوم<input inputMode="numeric" value={dividend} onChange={(event) => onChange?.({ divisionDividend: event.target.value })} placeholder="مثلاً ۳۶" aria-label="مقسوم" /></label>
      <span className="division-tool__sign">÷</span>
      <label>مقسوم‌علیه<input inputMode="numeric" value={divisor} onChange={(event) => onChange?.({ divisionDivisor: event.target.value })} placeholder="مثلاً ۳" aria-label="مقسوم‌علیه" /></label>
    </div>
    <div className="division-tool__answer"><span>خارج‌قسمت: <b>{quotient}</b></span><span>باقی‌مانده: <b>{remainder}</b></span></div>
    <div className="division-tool__long"><span>{dividend || "مقسوم"}</span><i>÷</i><span>{divisor || "مقسوم‌علیه"}</span><strong>{valid ? quotient : "خارج‌قسمت"}</strong></div>
    <label className="division-tool__notes">مراحل و توضیحات<textarea value={notes} onChange={(event) => onChange?.({ divisionNotes: event.target.value })} placeholder="مراحل تقسیم را اینجا بنویسید…" aria-label="مراحل تقسیم و توضیحات" /></label>
  </div>;
}

const placeValueModels: Record<PlaceValueModel, { title: string; groups: string[] }> = {
  onesTens: { title: "یکان و دهگان", groups: [""] },
  hundreds: { title: "تا صدگان", groups: [""] },
  thousands: { title: "تا هزارگان", groups: ["هزار", ""] },
  millions: { title: "تا میلیون", groups: ["میلیون", "هزار", ""] },
  billions: { title: "تا میلیارد", groups: ["میلیارد", "میلیون", "هزار", ""] },
};

function PlaceValueTable({ model }: { model: PlaceValueModel }) {
  const config = placeValueModels[model];
  const columns = model === "onesTens" ? ["دهگان", "یکان"] : config.groups.flatMap(() => ["صدگان", "دهگان", "یکان"]);
  return <div className={`instrument-placevalue instrument-placevalue--${model}`} aria-label={`جدول ارزش مکانی ${config.title}`} dir="rtl">
    <div className="placevalue-title">جدول ارزش مکانی {config.title}</div>
    <div className="placevalue-groups">{model === "onesTens" ? <span /> : config.groups.map((group, index) => <b key={`${group}-${index}`}>{group}</b>)}</div>
    <div className="placevalue-cells">{columns.map((column, index) => <div className="placevalue-cell" key={`${column}-${index}`}><strong>{column}</strong><span>۰</span></div>)}</div>
  </div>;
}
