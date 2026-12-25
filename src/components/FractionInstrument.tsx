import { useMemo, useState, type CSSProperties, type ReactNode } from "react";

export type FractionModel = "circle" | "rectangle";
export type FractionOrientation = "horizontal" | "vertical";

type Props = {
  model: FractionModel;
  numerator: number;
  denominator: number;
  filled: number[];
  color: string;
  orientation: FractionOrientation;
  moveHandle?: ReactNode;
  rotateHandle?: ReactNode;
  removeHandle?: ReactNode;
  resizeHandle?: ReactNode;
  onChange: (patch: { model?: FractionModel; numerator?: number; denominator?: number; filled?: number[]; color?: string; orientation?: FractionOrientation }) => void;
};

const fa = (value: number) => value.toLocaleString("fa-IR", { useGrouping: false });
const MIN_GRAPHIC_SIZE = 100;
const GRAPHIC_SIZE_STEP = 40;
const maxGraphicSize = () => typeof window === "undefined" ? 560 : window.innerWidth < 560 ? Math.max(MIN_GRAPHIC_SIZE, Math.min(560, window.innerWidth - 60)) : 560;

export function FractionInstrument({ model, numerator, denominator, filled, color, orientation, moveHandle, rotateHandle, removeHandle, resizeHandle, onChange }: Props) {
  const [graphicSize, setGraphicSize] = useState(() => {
    const initial = typeof window === "undefined" ? 460 : window.innerWidth < 560 ? 260 : window.innerWidth < 1180 ? 400 : 460;
    return Math.min(initial, maxGraphicSize());
  });
  const [settingsOpen, setSettingsOpen] = useState(false);
  const filledSet = useMemo(() => new Set(filled), [filled]);
  const updateDenominator = (next: number) => {
    const safe = Math.max(1, Math.min(12, next));
    const nextFilled = filled.filter((index) => index < safe);
    onChange({ denominator: safe, filled: nextFilled, numerator: nextFilled.length });
  };
  const fillTo = (next: number) => {
    const safe = Math.max(0, Math.min(denominator, next));
    onChange({ numerator: safe, filled: Array.from({ length: safe }, (_, index) => index) });
  };
  const toggle = (index: number) => {
    const next = new Set(filledSet);
    if (next.has(index)) next.delete(index); else next.add(index);
    const indexes = [...next].sort((a, b) => a - b);
    onChange({ filled: indexes, numerator: indexes.length });
  };
  const wedges = Array.from({ length: denominator }, (_, index) => {
    if (denominator === 1) return <circle key={index} cx="100" cy="100" r="90" fill={filledSet.has(index) ? color : "#ffffff"} stroke="#334155" strokeWidth="2" role="button" tabIndex={0} aria-label={`قسمت ${fa(index + 1)}`} onClick={() => toggle(index)} onKeyDown={(event) => { if (event.key === "Enter" || event.key === " ") { event.preventDefault(); toggle(index); } }} />;
    const start = -90 + index * 360 / denominator;
    const end = -90 + (index + 1) * 360 / denominator;
    const rad = Math.PI / 180;
    const x1 = 100 + 90 * Math.cos(start * rad), y1 = 100 + 90 * Math.sin(start * rad);
    const x2 = 100 + 90 * Math.cos(end * rad), y2 = 100 + 90 * Math.sin(end * rad);
    return <path key={index} d={`M 100 100 L ${x1} ${y1} A 90 90 0 0 1 ${x2} ${y2} Z`} fill={filledSet.has(index) ? color : "#ffffff"} stroke="#334155" strokeWidth="2" role="button" tabIndex={0} aria-label={`قسمت ${fa(index + 1)}`} aria-pressed={filledSet.has(index)} onClick={() => toggle(index)} onKeyDown={(event) => { if (event.key === "Enter" || event.key === " ") { event.preventDefault(); toggle(index); } }} />;
  });

  return <div className={`fraction-instrument ${settingsOpen ? "is-settings-open" : ""}`} dir="rtl">
    <div className="fraction-instrument__heading"><strong>کسر تصویری</strong><output aria-live="polite">{fa(filledSet.size)} / {fa(denominator)}</output><button className="fraction-instrument__settings-toggle" type="button" aria-expanded={settingsOpen} onClick={() => setSettingsOpen((open) => !open)}>{settingsOpen ? "بستن تنظیمات" : "تنظیمات کسر"}</button></div>
    <div className="fraction-instrument__model-switch" role="group" aria-label="مدل نمایش کسر" data-export-ignore>
      <button type="button" className={model === "circle" ? "is-active" : ""} aria-pressed={model === "circle"} onClick={() => onChange({ model: "circle" })}>دایره‌ای</button>
      <button type="button" className={model === "rectangle" ? "is-active" : ""} aria-pressed={model === "rectangle"} onClick={() => onChange({ model: "rectangle" })}>مستطیلی</button>
    </div>
    <div className="fraction-instrument__size-control" role="group" aria-label="اندازهٔ شکل کسر" data-export-ignore dir="ltr">
      <span dir="rtl">اندازهٔ شکل</span>
      <button type="button" aria-label="کوچک‌کردن شکل کسر" title="کوچک‌تر" disabled={graphicSize <= MIN_GRAPHIC_SIZE} onClick={() => setGraphicSize((size) => Math.max(MIN_GRAPHIC_SIZE, size - GRAPHIC_SIZE_STEP))}>− <span>کوچک‌تر</span></button>
      <output aria-live="polite" aria-label="اندازه به پیکسل">{fa(graphicSize)} پیکسل</output>
      <button type="button" aria-label="بزرگ‌کردن شکل کسر" title="بزرگ‌تر" disabled={graphicSize >= maxGraphicSize()} onClick={() => setGraphicSize((size) => Math.min(maxGraphicSize(), size + GRAPHIC_SIZE_STEP))}><span>بزرگ‌تر</span> +</button>
    </div>
    <div className="fraction-instrument__diagram">
      <div className={`fraction-instrument__graphic fraction-instrument__graphic--${model}`}>
        {model === "circle" ? <svg className="fraction-instrument__circle" style={{ width: `${graphicSize}px` }} data-instrument-no-drag viewBox="0 0 200 200" role="group" aria-label={`نمایش ${fa(filledSet.size)} از ${fa(denominator)} قسمت رنگ‌شده`}>
          <circle cx="100" cy="100" r="96" fill="#fff" stroke="#334155" strokeWidth="2" />{wedges}
        </svg> : <div className={`fraction-instrument__rectangle fraction-instrument__rectangle--${orientation}`} style={{ "--fraction-parts": denominator, width: `${graphicSize}px`, height: `${Math.round(graphicSize * 0.45)}px` } as CSSProperties} role="group" aria-label={`نمایش ${fa(filledSet.size)} از ${fa(denominator)} قسمت رنگ‌شده`}>
          {Array.from({ length: denominator }, (_, index) => <button type="button" key={index} aria-label={`قسمت ${fa(index + 1)}`} aria-pressed={filledSet.has(index)} onClick={() => toggle(index)} style={{ backgroundColor: filledSet.has(index) ? color : "#fff" }} />)}
        </div>}
        {moveHandle}{rotateHandle}{removeHandle}{resizeHandle}
      </div>
      <div className="fraction-instrument__value" aria-live="polite"><span>{fa(filledSet.size)}</span><i /><span>{fa(denominator)}</span></div>
    </div>
    <div className="fraction-instrument__settings" data-export-ignore>
      <label className="fraction-instrument__setting"><span>مخرج</span><output>{fa(denominator)}</output><input aria-label="مخرج کسر" type="range" min="1" max="12" step="1" value={denominator} onChange={(event) => updateDenominator(Number(event.target.value))} /></label>
      <label className="fraction-instrument__setting"><span>صورت</span><output>{fa(filledSet.size)}</output><input aria-label="صورت کسر" type="range" min="0" max={denominator} step="1" value={Math.min(filledSet.size, denominator)} onChange={(event) => fillTo(Number(event.target.value))} /></label>
      {model === "rectangle" && <div className="fraction-instrument__orientation"><span>جهت تقسیم‌بندی</span><button type="button" aria-pressed={orientation === "horizontal"} onClick={() => onChange({ orientation: "horizontal" })}>افقی</button><button type="button" aria-pressed={orientation === "vertical"} onClick={() => onChange({ orientation: "vertical" })}>عمودی</button></div>}
      <label className="fraction-instrument__color"><span>رنگ قسمت‌ها</span><input aria-label="رنگ قسمت‌های رنگ‌شده" type="color" value={color} onChange={(event) => onChange({ color: event.target.value })} /></label>
      <button className="fraction-instrument__clear" type="button" onClick={() => onChange({ filled: [], numerator: 0 })}>پاک کردن رنگ‌ها</button>
    </div>
  </div>;
}
