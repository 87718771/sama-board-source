import { useRef, useState } from "react";
import { Rotate3D, ZoomIn } from "lucide-react";
import { ResetButton } from "./ToolControls";
import { getSolidPolygons, type SolidShapeId } from "./geometrySolid";
import "./geometry-nets.css";

type ShapeId = "cube" | "cuboid" | "prism" | "pyramid" | "cylinder" | "cone" | "sphere";

const shapes: Record<ShapeId, { label: string; count: string; note: string }> = {
  cube: { label: "مکعب", count: "۶ وجه تخت", note: "شش مربع هم‌اندازه؛ هر وجه یک مربع است." },
  cuboid: { label: "مکعب‌مستطیل", count: "۶ وجه تخت", note: "شش مستطیل؛ وجه‌های روبه‌رو با هم برابرند." },
  prism: { label: "منشور سه‌گوش", count: "۵ وجه تخت", note: "دو مثلث هم‌اندازه و سه مستطیل دارد." },
  pyramid: { label: "هرم مربع", count: "۵ وجه تخت", note: "یک قاعدهٔ مربع و چهار وجه مثلثی دارد." },
  cylinder: { label: "استوانه", count: "۳ سطح", note: "دو دایرهٔ تخت و یک سطح خمیده؛ گسترده‌اش یک مستطیل و دو دایره است." },
  cone: { label: "مخروط", count: "۲ سطح", note: "یک قاعدهٔ دایره‌ای و یک سطح خمیده؛ گسترده‌اش یک قطاع و یک دایره است." },
  sphere: { label: "کره", count: "۱ سطح خمیده", note: "کره گستردهٔ تختِ دقیق و بدون تغییر شکل ندارد؛ قاچ‌های نمایش‌داده‌شده فقط یک الگوی تقریبی‌اند." },
};

const shapeIds = Object.keys(shapes) as ShapeId[];

function SolidDrawing({ shape, rotationX, rotationY, onUnfold }: { shape: ShapeId; rotationX: number; rotationY: number; onUnfold: () => void }) {
  const polygons = getSolidPolygons(shape, rotationX, rotationY);
  return (
    <svg className={`geometry-nets__solid geometry-nets__solid--${shape}`} viewBox="0 0 300 220" role="img" aria-label={`نمای سه‌بعدی ${shapes[shape].label}؛ برای دیدن گسترده دوبار کلیک کنید`} onDoubleClick={onUnfold}>
      {polygons.map((polygon) => <g key={polygon.id}>
        <polygon className={`geometry-nets__face geometry-nets__face--${polygon.tone}`} points={polygon.points} />
        {polygon.number && <text className="geometry-nets__face-number" x={polygon.labelX} y={polygon.labelY}>{polygon.number}</text>}
      </g>)}
    </svg>
  );
}

function NetDrawing({ shape }: { shape: ShapeId }) {
  return (
    <svg className={`geometry-nets__net-svg geometry-nets__net-svg--${shape}`} viewBox="0 0 360 240" role="img" aria-label={`گستردهٔ ${shapes[shape].label}`}>
      {shape === "cube" && <g className="geometry-nets__net-faces">
        <rect x="135" y="18" width="48" height="48" /><rect x="39" y="66" width="48" height="48" />
        <rect x="87" y="66" width="48" height="48" /><rect x="135" y="66" width="48" height="48" />
        <rect x="183" y="66" width="48" height="48" /><rect x="135" y="114" width="48" height="48" />
        <text x="159" y="47">۱ بالا</text><text x="63" y="95">۲ چپ</text><text x="111" y="95">۳ جلو</text>
        <text x="159" y="95">۴ راست</text><text x="207" y="95">۵ پشت</text><text x="159" y="143">۶ پایین</text>
      </g>}
      {shape === "cuboid" && <g className="geometry-nets__net-faces">
        <rect x="66" y="14" width="78" height="40" /><rect x="27" y="54" width="39" height="72" />
        <rect x="66" y="54" width="78" height="72" /><rect x="144" y="54" width="39" height="72" />
        <rect x="183" y="54" width="78" height="72" /><rect x="66" y="126" width="78" height="40" />
        <text x="144" y="39">۱ بالا</text><text x="46" y="93">۲ کنار</text><text x="105" y="93">۳ جلو</text>
        <text x="163" y="93">۴ کنار</text><text x="222" y="93">۵ پشت</text><text x="105" y="152">۶ پایین</text>
      </g>}
      {shape === "prism" && <g className="geometry-nets__net-faces">
        <path d="M126 68 154 20 182 68z" /><rect x="70" y="68" width="56" height="62" />
        <rect x="126" y="68" width="56" height="62" /><rect x="182" y="68" width="56" height="62" />
        <path d="M126 130 182 130 154 178z" />
        <text x="154" y="57">۱ مثلث</text><text x="98" y="103">۳ مستطیل</text><text x="154" y="103">۴ مستطیل</text>
        <text x="210" y="103">۵ مستطیل</text><text x="154" y="157">۲ مثلث</text>
      </g>}
      {shape === "pyramid" && <g className="geometry-nets__net-faces">
        <path d="M134 66 180 20 226 66z" /><path d="M134 66 88 112 134 158z" />
        <path d="M226 66 272 112 226 158z" /><path d="M134 158 180 204 226 158z" />
        <rect x="134" y="66" width="92" height="92" />
        <text x="180" y="53">۲ مثلث</text><text x="180" y="112">۱ قاعدهٔ مربع</text>
      </g>}
      {shape === "cylinder" && <g className="geometry-nets__net-faces">
        <circle cx="180" cy="39" r="23" /><rect x="108" y="62" width="144" height="74" />
        <circle cx="180" cy="159" r="23" />
        <text x="180" y="43">قاعده</text><text x="180" y="102">سطح خمیده</text><text x="180" y="163">قاعده</text>
      </g>}
      {shape === "cone" && <g className="geometry-nets__net-faces">
        <path d="M180 108 96 56 A100 100 0 0 1 264 56 Z" />
        <circle cx="180" cy="181" r="32" />
        <text x="180" y="78">سطح خمیده (قطاع)</text><text x="180" y="185">قاعده</text>
      </g>}
      {shape === "sphere" && <g className="geometry-nets__sphere-gores">
        <path d="M58 42 C37 71 39 139 58 173 C76 139 77 72 58 42Z" />
        <path d="M102 42 C81 71 83 139 102 173 C120 139 121 72 102 42Z" />
        <path d="M146 42 C125 71 127 139 146 173 C164 139 165 72 146 42Z" />
        <path d="M190 42 C169 71 171 139 190 173 C208 139 209 72 190 42Z" />
        <path d="M234 42 C213 71 215 139 234 173 C252 139 253 72 234 42Z" />
        <path d="M278 42 C257 71 259 139 278 173 C296 139 297 72 278 42Z" />
        <text x="168" y="208">قاچ‌های تقریبی — نه گستردهٔ دقیق</text>
      </g>}
    </svg>
  );
}

export function GeometryNetsTool() {
  const [shape, setShape] = useState<ShapeId>("cube");
  const [showNet, setShowNet] = useState(false);
  const [rotation, setRotation] = useState({ x: 24, y: 32 });
  const [scale, setScale] = useState(1);
  const dragStart = useRef<{ pointerId: number; x: number; y: number } | null>(null);
  const selected = shapes[shape];

  const beginRotation = (event: React.PointerEvent<HTMLButtonElement>) => {
    event.preventDefault();
    event.currentTarget.setPointerCapture(event.pointerId);
    dragStart.current = { pointerId: event.pointerId, x: event.clientX, y: event.clientY };
  };
  const moveRotation = (event: React.PointerEvent<HTMLButtonElement>) => {
    const start = dragStart.current;
    if (!start || start.pointerId !== event.pointerId) return;
    const dx = event.clientX - start.x;
    const dy = event.clientY - start.y;
    setRotation((current) => ({ x: (current.x + dy + 360) % 360, y: (current.y + dx + 360) % 360 }));
    dragStart.current = { ...start, x: event.clientX, y: event.clientY };
  };
  const stopRotation = (event: React.PointerEvent<HTMLButtonElement>) => {
    if (event.currentTarget.hasPointerCapture(event.pointerId)) event.currentTarget.releasePointerCapture(event.pointerId);
    dragStart.current = null;
  };

  return (
    <div className="tool-workbench geometry-nets" dir="rtl">
      <div className="tool-toolbar geometry-nets__toolbar">
        <div className="tool-toolbar__group geometry-nets__choices" role="group" aria-label="انتخاب شکل هندسی">
          {shapeIds.map((item) => (
            <button key={item} type="button" className={`tool-choice ${shape === item ? "is-active" : ""}`} onClick={() => { setShape(item); setShowNet(false); }} aria-pressed={shape === item}>
              {shapes[item].label}
            </button>
          ))}
        </div>
        <ResetButton onClick={() => { setRotation({ x: 24, y: 32 }); setScale(1); setShowNet(false); }} />
      </div>

      <section className="geometry-nets__lesson" aria-live="polite" aria-atomic="true">
        <div className="geometry-nets__heading">
          <h3>{selected.label}</h3>
          <span className="geometry-nets__count">{selected.count}</span>
        </div>
        <p>{selected.note}</p>
      </section>

      <div className="geometry-nets__stage">
        <div className="geometry-nets__solid-wrap" style={{ transform: `scale(${scale})` }}>
          <SolidDrawing shape={shape} rotationX={rotation.x} rotationY={rotation.y} onUnfold={() => setShowNet(true)} />
          <button type="button" className="geometry-nets__rotate-handle" aria-label={`دستگیرهٔ چرخش ${selected.label}؛ برای نمایش همهٔ وجه‌ها بکشید`} title="برای دیدن وجه‌های دیگر بکشید"
            onPointerDown={beginRotation} onPointerMove={moveRotation} onPointerUp={stopRotation} onPointerCancel={stopRotation}>
            <Rotate3D size={17} aria-hidden="true" />
          </button>
        </div>
        <div className="geometry-nets__stage-caption">دستگیره را بکشید؛ برای بازشدن گسترده دوبار روی شکل بزنید</div>
      </div>

      <div className="geometry-nets__rotation-controls" aria-label="تنظیم دقیق چرخش">
        <label className="range-field geometry-nets__rotation"><span className="range-field__top">چرخش افقی <output>{Math.round(rotation.y)}°</output></span>
          <input type="range" min="0" max="359" value={Math.round(rotation.y)} aria-label={`چرخش افقی ${selected.label}`} onChange={(event) => setRotation((current) => ({ ...current, y: Number(event.target.value) }))} />
        </label>
        <label className="range-field geometry-nets__rotation"><span className="range-field__top">چرخش عمودی <output>{Math.round(rotation.x)}°</output></span>
          <input type="range" min="0" max="359" value={Math.round(rotation.x)} aria-label={`چرخش عمودی ${selected.label}`} onChange={(event) => setRotation((current) => ({ ...current, x: Number(event.target.value) }))} />
        </label>
        <label className="range-field geometry-nets__rotation"><span className="range-field__top">بزرگ‌نمایی شکل <output>{Math.round(scale * 100)}٪</output></span>
          <input type="range" min="75" max="160" step="5" value={Math.round(scale * 100)} aria-label={`بزرگ‌نمایی ${selected.label}`} onChange={(event) => setScale(Number(event.target.value) / 100)} />
        </label>
      </div>

      <button type="button" className="tool-choice geometry-nets__net-toggle" onClick={() => setShowNet((value) => !value)} aria-expanded={showNet} aria-controls="geometry-net-view">
        <ZoomIn size={17} aria-hidden="true" /> {showNet ? "پنهان‌کردن گسترده" : `دیدن گستردهٔ ${selected.label}`}
      </button>

      {showNet && <section className="geometry-nets__net-panel" id="geometry-net-view" aria-label={`گستردهٔ ${selected.label}`}>
        <div className="geometry-nets__net-title"><h4>گستردهٔ {selected.label}</h4><span>{selected.count}</span></div>
        <div className="geometry-nets__net-canvas"><NetDrawing shape={shape} /></div>
        <p>{shape === "sphere" ? "برای ساخت ماکت کره، این قاچ‌های خمیده را می‌توان کنار هم چسباند؛ روی ورق صاف باید کمی کشیده یا فشرده شوند، پس این یک تقریب آموزشی است." : "هر بخش رنگی یک وجه یا سطح است. لبه‌های هم‌اندازه به هم می‌رسند تا شکل بسته شود."}</p>
      </section>}
    </div>
  );
}
