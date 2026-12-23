import { useState } from "react";
import { Rotate3D, ZoomIn } from "lucide-react";
import { ResetButton } from "./ToolControls";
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

function SolidDrawing({ shape, rotation }: { shape: ShapeId; rotation: number }) {
  return (
    <svg className={`geometry-nets__solid geometry-nets__solid--${shape}`} viewBox="0 0 300 220" style={{ transform: `rotateY(${rotation}deg) rotateX(${rotation / 2}deg)` }} aria-hidden="true">
      {shape === "cube" && <>
        <polygon className="geometry-nets__face geometry-nets__face--top" points="75,78 145,44 220,78 145,112" />
        <polygon className="geometry-nets__face geometry-nets__face--side" points="145,112 220,78 220,151 145,185" />
        <polygon className="geometry-nets__face geometry-nets__face--front" points="75,78 145,112 145,185 75,151" />
        <path className="geometry-nets__edge" d="M75 78v73l70 34 75-34V78l-75-34z M145 112v73 M75 78l70-34 75 34 M145 112l75-34" />
      </>}
      {shape === "cuboid" && <>
        <polygon className="geometry-nets__face geometry-nets__face--top" points="58,82 145,49 238,82 150,115" />
        <polygon className="geometry-nets__face geometry-nets__face--side" points="150,115 238,82 238,150 150,184" />
        <polygon className="geometry-nets__face geometry-nets__face--front" points="58,82 150,115 150,184 58,151" />
        <path className="geometry-nets__edge" d="M58 82v69l92 33 88-34V82l-93-33z M150 115v69 M58 82l87-33 93 33 M150 115l88-33" />
      </>}
      {shape === "prism" && <>
        <polygon className="geometry-nets__face geometry-nets__face--front" points="61,84 61,160 112,188" />
        <polygon className="geometry-nets__face geometry-nets__face--side" points="61,84 112,188 207,150 156,46" />
        <polygon className="geometry-nets__face geometry-nets__face--top" points="61,84 61,160 156,122 156,46" />
        <polygon className="geometry-nets__face geometry-nets__face--front" points="61,160 112,188 207,150 156,122" />
        <polygon className="geometry-nets__face geometry-nets__face--front" points="156,46 156,122 207,150" />
        <path className="geometry-nets__edge" d="M61 84v76l51 28 95-38V74L156 46z M61 84l95-38v76l51 28 M61 160l95-38 M112 188l95-38" />
      </>}
      {shape === "pyramid" && <>
        <polygon className="geometry-nets__face geometry-nets__face--top" points="145,84 225,118 145,152 66,118" />
        <polygon className="geometry-nets__face geometry-nets__face--side" points="145,34 225,118 145,152" />
        <polygon className="geometry-nets__face geometry-nets__face--front" points="145,34 145,152 66,118" />
        <path className="geometry-nets__edge" d="M145 84 225 118 145 152 66 118z M145 34l80 84 M145 34v118 M145 34l-79 84" />
        <path className="geometry-nets__hidden-edge" d="M145 34v50" />
      </>}
      {shape === "cylinder" && <>
        <path className="geometry-nets__face geometry-nets__face--front" d="M75 67v86c0 20 34 36 75 36s75-16 75-36V67" />
        <ellipse className="geometry-nets__face geometry-nets__face--top" cx="150" cy="67" rx="75" ry="30" />
        <path className="geometry-nets__edge" d="M75 67v86 M225 67v86 M75 153c0 20 34 36 75 36s75-16 75-36" />
        <path className="geometry-nets__hidden-edge" d="M75 153c0-20 34-36 75-36s75 16 75 36" />
      </>}
      {shape === "cone" && <>
        <path className="geometry-nets__face geometry-nets__face--side" d="M150 39 72 157c0 22 35 40 78 40s78-18 78-40z" />
        <path className="geometry-nets__edge" d="M150 39 72 157 M150 39l78 118 M72 157c0 22 35 40 78 40s78-18 78-40" />
        <path className="geometry-nets__hidden-edge" d="M72 157c0-22 35-40 78-40s78 18 78 40" />
      </>}
      {shape === "sphere" && <>
        <circle className="geometry-nets__face geometry-nets__face--top" cx="150" cy="111" r="76" />
        <ellipse className="geometry-nets__sphere-line" cx="150" cy="111" rx="34" ry="76" />
        <ellipse className="geometry-nets__sphere-line" cx="150" cy="111" rx="76" ry="27" />
        <path className="geometry-nets__highlight" d="M108 67c12-15 28-23 45-25" />
      </>}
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
        <text x="159" y="47">بالا</text><text x="63" y="95">چپ</text><text x="111" y="95">جلو</text>
        <text x="159" y="95">راست</text><text x="207" y="95">پشت</text><text x="159" y="143">پایین</text>
      </g>}
      {shape === "cuboid" && <g className="geometry-nets__net-faces">
        <rect x="66" y="14" width="78" height="40" /><rect x="27" y="54" width="39" height="72" />
        <rect x="66" y="54" width="78" height="72" /><rect x="144" y="54" width="39" height="72" />
        <rect x="183" y="54" width="78" height="72" /><rect x="66" y="126" width="78" height="40" />
        <text x="144" y="39">بالا</text><text x="46" y="93">کنار</text><text x="105" y="93">جلو</text>
        <text x="163" y="93">کنار</text><text x="222" y="93">پشت</text><text x="105" y="152">پایین</text>
      </g>}
      {shape === "prism" && <g className="geometry-nets__net-faces">
        <path d="M126 68 154 20 182 68z" /><rect x="70" y="68" width="56" height="62" />
        <rect x="126" y="68" width="56" height="62" /><rect x="182" y="68" width="56" height="62" />
        <path d="M126 130 182 130 154 178z" />
        <text x="154" y="57">مثلث</text><text x="98" y="103">مستطیل</text><text x="154" y="103">مستطیل</text>
        <text x="210" y="103">مستطیل</text><text x="154" y="157">مثلث</text>
      </g>}
      {shape === "pyramid" && <g className="geometry-nets__net-faces">
        <path d="M134 66 180 20 226 66z" /><path d="M134 66 88 112 134 158z" />
        <path d="M226 66 272 112 226 158z" /><path d="M134 158 180 204 226 158z" />
        <rect x="134" y="66" width="92" height="92" />
        <text x="180" y="53">مثلث</text><text x="180" y="112">قاعدهٔ مربع</text>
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
  const [rotation, setRotation] = useState(0);
  const selected = shapes[shape];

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
        <ResetButton onClick={() => { setRotation(0); setShowNet(false); }} />
      </div>

      <section className="geometry-nets__lesson" aria-live="polite" aria-atomic="true">
        <div className="geometry-nets__heading">
          <h3>{selected.label}</h3>
          <span className="geometry-nets__count">{selected.count}</span>
        </div>
        <p>{selected.note}</p>
      </section>

      <div className="geometry-nets__stage">
        <div className="geometry-nets__solid-wrap" role="img" aria-label={`نمای سه‌بعدی ${selected.label}`}>
          <SolidDrawing shape={shape} rotation={rotation} />
        </div>
        <div className="geometry-nets__stage-caption">نمای سه‌بعدی — با لغزنده بچرخان</div>
      </div>

      <label className="range-field geometry-nets__rotation">
        <span className="range-field__top"><span><Rotate3D size={16} aria-hidden="true" /> چرخش شکل</span><output>{rotation}°</output></span>
        <input type="range" min="-35" max="35" value={rotation} aria-label={`چرخاندن ${selected.label}`} onChange={(event) => setRotation(Number(event.target.value))} />
      </label>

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
