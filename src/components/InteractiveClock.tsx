import { useRef } from "react";
import { normalizeTime, timeToLabel, timeToReading, matchesClockAnswer, type ClockTime } from "../lib/clockMath";
export type { ClockTime } from "../lib/clockMath";
export { matchesClockAnswer };

type InteractiveClockProps = {
  time: ClockTime;
  onChange: (time: ClockTime) => void;
  showHands?: boolean;
  showDigital?: boolean;
  minuteStep?: 1 | 5;
  hourColor?: string;
  minuteColor?: string;
  size?: "board" | "large";
  faceSize?: number;
  label?: string;
  interactive?: boolean;
};

const fa = (value: number) => value.toLocaleString("fa-IR", { useGrouping: false });

function pointForAngle(angle: number, radius: number) {
  const radians = (angle * Math.PI) / 180;
  return { x: 150 + radius * Math.sin(radians), y: 150 - radius * Math.cos(radians) };
}

export function InteractiveClock({ time, onChange, showHands = true, showDigital = true, minuteStep = 1, hourColor = "#d66375", minuteColor = "#3d76bd", size = "large", faceSize = 228, label, interactive = true }: InteractiveClockProps) {
  const svgRef = useRef<SVGSVGElement>(null);
  const hourAngle = (time.hour % 12) * 30 + time.minute * 0.5;
  const minuteAngle = time.minute * 6;
  const hourEnd = pointForAngle(hourAngle, 62);
  const minuteEnd = pointForAngle(minuteAngle, 91);
  const secondEnd = pointForAngle((time.second ?? 0) * 6, 108);
  const showSecondHand = time.second !== undefined;
  const updateFromPointer = (event: React.PointerEvent<SVGElement>, hand: "hour" | "minute" | "second") => {
    if (!interactive) return;
    const svg = svgRef.current;
    if (!svg) return;
    const box = svg.getBoundingClientRect();
    const x = event.clientX - (box.left + box.width / 2);
    const y = event.clientY - (box.top + box.height / 2);
    let angle = (Math.atan2(x, -y) * 180) / Math.PI;
    if (angle < 0) angle += 360;
    if (hand === "minute") {
      const minute = (Math.round(angle / (6 * minuteStep)) * minuteStep) % 60;
      onChange({ hour: time.hour, minute, ...(time.second !== undefined ? { second: time.second } : {}) });
    } else if (hand === "second") {
      const second = Math.round(angle / 6) % 60;
      onChange({ hour: time.hour, minute: time.minute, second });
    } else {
      const total = Math.round(angle / 0.5) * 0.5;
      const candidate = normalizeTime((Math.floor(total / 30) % 12) * 60 + time.minute);
      onChange({ hour: candidate.hour, minute: time.minute, ...(time.second !== undefined ? { second: time.second } : {}) });
    }
  };
  const startHandDrag = (hand: "hour" | "minute" | "second", event: React.PointerEvent<SVGLineElement>) => {
    if (!interactive) return;
    event.preventDefault();
    event.stopPropagation();
    event.currentTarget.setPointerCapture(event.pointerId);
    updateFromPointer(event, hand);
  };
  const moveHand = (hand: "hour" | "minute" | "second", event: React.PointerEvent<SVGLineElement>) => {
    if (!interactive || event.buttons === 0) return;
    event.preventDefault();
    updateFromPointer(event, hand);
  };
  const numbers = Array.from({ length: 12 }, (_, index) => {
    const number = index + 1;
    const point = pointForAngle(number * 30, 116);
    return <text key={number} className="interactive-clock__number" x={point.x} y={point.y} textAnchor="middle" dominantBaseline="central">{fa(number)}</text>;
  });
  const ticks = Array.from({ length: 60 }, (_, index) => {
    const outer = pointForAngle(index * 6, 139);
    const inner = pointForAngle(index * 6, index % 5 === 0 ? 127 : 133);
    return <line key={index} className={`interactive-clock__tick ${index % 5 === 0 ? "is-major" : ""}`} x1={inner.x} y1={inner.y} x2={outer.x} y2={outer.y} />;
  });
  return <div className={`interactive-clock interactive-clock--${size}${interactive ? "" : " interactive-clock--read-only"}`} dir="ltr" data-instrument-no-drag={size === "board" ? true : undefined} style={size === "board" ? { width: `${faceSize}px`, maxWidth: "100%" } : undefined}>
    <svg ref={svgRef} className="interactive-clock__face" viewBox="0 0 300 300" role="img" aria-label={label ?? `ساعت ${timeToLabel(time)}`}>
      <circle className="interactive-clock__rim" cx="150" cy="150" r="146" />
      <circle className="interactive-clock__inner" cx="150" cy="150" r="137" />
      {ticks}{numbers}
      {showHands && <>
        <line className="interactive-clock__hand-hit" x1="150" y1="150" x2={hourEnd.x} y2={hourEnd.y} onPointerDown={interactive ? (event) => startHandDrag("hour", event) : undefined} onPointerMove={interactive ? (event) => moveHand("hour", event) : undefined} />
        <line className="interactive-clock__hand-hit" x1="150" y1="150" x2={minuteEnd.x} y2={minuteEnd.y} onPointerDown={interactive ? (event) => startHandDrag("minute", event) : undefined} onPointerMove={interactive ? (event) => moveHand("minute", event) : undefined} />
        <line className="interactive-clock__hand interactive-clock__hand--hour" x1="150" y1="150" x2={hourEnd.x} y2={hourEnd.y} stroke={hourColor} onPointerDown={interactive ? (event) => startHandDrag("hour", event) : undefined} onPointerMove={interactive ? (event) => moveHand("hour", event) : undefined} />
        <line className="interactive-clock__hand interactive-clock__hand--minute" x1="150" y1="150" x2={minuteEnd.x} y2={minuteEnd.y} stroke={minuteColor} onPointerDown={interactive ? (event) => startHandDrag("minute", event) : undefined} onPointerMove={interactive ? (event) => moveHand("minute", event) : undefined} />
        {showSecondHand && <><line className="interactive-clock__hand-hit" x1="150" y1="150" x2={secondEnd.x} y2={secondEnd.y} onPointerDown={interactive ? (event) => startHandDrag("second", event) : undefined} onPointerMove={interactive ? (event) => moveHand("second", event) : undefined} /><line className="interactive-clock__hand interactive-clock__hand--second" x1="150" y1="150" x2={secondEnd.x} y2={secondEnd.y} stroke="#e89b3c" onPointerDown={interactive ? (event) => startHandDrag("second", event) : undefined} onPointerMove={interactive ? (event) => moveHand("second", event) : undefined} /></>}
        <circle className="interactive-clock__center" cx="150" cy="150" r="9" />
      </>}
    </svg>
    {showDigital && <output className="interactive-clock__digital" aria-label="زمان دیجیتال">{timeToLabel(time)}</output>}
  </div>;
}

export { normalizeTime, timeToLabel, timeToReading };
