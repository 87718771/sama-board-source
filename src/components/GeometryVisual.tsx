import { useId } from 'react';

export type GeometryKind = 'protractor' | 'compass' | 'triangle' | 'triangle3060';

export interface GeometryVisualProps {
  kind: GeometryKind;
  compassAngle: number;
  angle: number;
}

type Point = { x: number; y: number };

const persianNumber = new Intl.NumberFormat('fa-IR', {
  useGrouping: false,
  maximumFractionDigits: 2,
});
const degrees = (value: number) => `${persianNumber.format(value)}°`;
const radians = (value: number) => (value * Math.PI) / 180;
const clamp = (value: number, min: number, max: number) =>
  Number.isFinite(value) ? Math.min(max, Math.max(min, value)) : min;
const polar = (cx: number, cy: number, radius: number, angle: number): Point => ({
  x: cx + radius * Math.cos(radians(angle)),
  y: cy - radius * Math.sin(radians(angle)),
});
const pair = ({ x, y }: Point) => `${x},${y}`;

function sectorPath(cx: number, cy: number, radius: number, angle: number) {
  if (angle <= 0) return '';
  const start = polar(cx, cy, radius, 0);
  if (angle >= 360) {
    const opposite = polar(cx, cy, radius, 180);
    return `M ${pair(start)} A ${radius},${radius} 0 1 0 ${pair(opposite)} A ${radius},${radius} 0 1 0 ${pair(start)} Z`;
  }
  const end = polar(cx, cy, radius, angle);
  return `M ${cx},${cy} L ${pair(start)} A ${radius},${radius} 0 ${angle > 180 ? 1 : 0} 0 ${pair(end)} Z`;
}

/** Display-only classroom instruments; the parent owns all interactive controls. */
export function GeometryVisual({ kind, compassAngle, angle }: GeometryVisualProps) {
  const instanceId = useId().replace(/[^a-zA-Z0-9_-]/g, '');
  const id = (name: string) => `geometry-${instanceId}-${name}`;
  const paint = (name: string) => `url(#${id(name)})`;
  const measuredAngle = clamp(angle, 0, kind === 'protractor' ? 180 : 360);
  const opening = clamp(compassAngle, 20, 160);
  const palette = {
    protractor: { dark: '#1556a8', bright: '#5ab7ff', light: '#e6f5ff' },
    compass: { dark: '#6651a2', bright: '#ae91ed', light: '#f0eaff' },
    triangle: { dark: '#98600d', bright: '#efb83f', light: '#fff3ce' },
    triangle3060: { dark: '#0d776f', bright: '#3bc4b6', light: '#ddfff8' },
  }[kind];
  const descriptions = {
    protractor: `نقالهٔ نیم‌دایره‌ای ${persianNumber.format(180)} درجه با تقسیمات یک‌درجه‌ای؛ زاویهٔ نمایش‌داده‌شده ${degrees(measuredAngle)}`,
    compass: `پرگار فلزی؛ زاویهٔ بین دو پایه ${degrees(opening)}؛ نمایش ابزار بدون رسم دایره`,
    triangle: `گونیا با زاویه‌های ${degrees(45)}، ${degrees(45)} و ${degrees(90)}؛ دو ضلع قائم برابر`,
    triangle3060: `گونیا با زاویه‌های ${degrees(30)}، ${degrees(60)} و ${degrees(90)}؛ نسبت ضلع‌های قائم برابر ریشهٔ سه`,
  };

  function renderProtractor() {
    const cx = 160;
    const cy = 180;
    const radius = 120;
    const end = polar(cx, cy, 94, measuredAngle);
    const sector = sectorPath(cx, cy, 54, measuredAngle);

    return (
      <g>
        <path d={`M ${cx - radius},${cy} A ${radius},${radius} 0 0 1 ${cx + radius},${cy} L ${cx - radius},${cy} Z`} fill={paint('body')} stroke={palette.dark} strokeWidth="1.6" filter={paint('shadow')} />
        <path d={`M ${cx - 117},${cy} A 117,117 0 0 1 ${cx + 117},${cy}`} fill="none" stroke="#ffffff" strokeWidth="1.2" opacity="0.8" />
        <path d={`M ${cx - 58},${cy} A 58,58 0 0 1 ${cx + 58},${cy}`} fill="none" stroke={palette.dark} strokeWidth="0.7" opacity="0.2" strokeDasharray="2 4" />
        {sector && <path d={sector} fill={paint('sector')} stroke={palette.bright} strokeWidth="0.75" />}
        <g stroke={palette.dark}>
          {Array.from({ length: 181 }, (_, degree) => {
            const major = degree % 10 === 0;
            const medium = degree % 5 === 0;
            const outer = polar(cx, cy, radius - 1, degree);
            const inner = polar(cx, cy, radius - (major ? 11 : medium ? 7 : 4), degree);
            return (
              <line
                key={degree}
                x1={inner.x}
                y1={inner.y}
                x2={outer.x}
                y2={outer.y}
                strokeWidth={major ? 1.25 : medium ? 0.9 : 0.55}
                opacity={major ? 0.95 : medium ? 0.7 : 0.45}
              />
            );
          })}
        </g>
        <g fill={palette.dark} fontSize="9.5" fontWeight="700" textAnchor="middle" dominantBaseline="central">
          {Array.from({ length: 7 }, (_, index) => {
            const degree = index * 30;
            const label = polar(cx, cy, 69, degree);
            return <text key={degree} x={label.x} y={label.y}>{persianNumber.format(degree)}</text>;
          })}
        </g>
        <line x1={cx - radius} y1={cy} x2={cx + radius} y2={cy} stroke={palette.dark} strokeWidth="1.8" opacity="0.65" />
        <line x1={cx} y1={cy} x2={end.x} y2={end.y} stroke="#1768dd" strokeWidth="2.6" strokeLinecap="round" />
        <circle cx={cx + radius} cy={cy} r="2.4" fill={palette.dark} />
        <circle cx={end.x} cy={end.y} r="3.4" fill="#ffffff" stroke="#1768dd" strokeWidth="1.8" />
        <circle cx={cx} cy={cy} r="5.3" fill="#ffffff" stroke={palette.dark} strokeWidth="1.6" />
        <circle cx={cx} cy={cy} r="1.6" fill={palette.dark} />
        <rect x="128" y="125" width="64" height="26" rx="13" fill="#ffffff" fillOpacity="0.9" stroke="#a8d3fb" strokeWidth="0.8" />
        <text x="160" y="142.5" fill="#1556a8" fontSize="15" fontWeight="800" textAnchor="middle">{degrees(measuredAngle)}</text>
        <text x="160" y="216" fill={palette.dark} fontSize="12" fontWeight="600" textAnchor="middle" direction="rtl">نقالهٔ {persianNumber.format(180)} درجه</text>
      </g>
    );
  }

  function renderCompass() {
    const pivotX = 160;
    const pivotY = 43;
    const half = opening / 2;
    const screwRadius = 77;
    const screwLeft = pivotX - screwRadius * Math.sin(radians(half));
    const screwRight = pivotX + screwRadius * Math.sin(radians(half));
    const screwY = pivotY + screwRadius * Math.cos(radians(half));
    const arcRadius = 29;
    const arcLeft = {
      x: pivotX - arcRadius * Math.sin(radians(half)),
      y: pivotY + arcRadius * Math.cos(radians(half)),
    };
    const arcRight = {
      x: pivotX + arcRadius * Math.sin(radians(half)),
      y: pivotY + arcRadius * Math.cos(radians(half)),
    };

    return (
      <g>
        <g filter={paint('shadow')}>
          {/* Both legs start at the very same hinge, and open by ± half-angle. */}
          <g transform={`translate(${pivotX} ${pivotY}) rotate(${half})`}>
            <path d="M -7,0 Q -10,10 -8,25 L -6,107 L -4,124 L 4,124 L 6,107 L 8,25 Q 10,10 7,0 Z" fill={paint('metal')} stroke="#6c7293" strokeWidth="1" />
            <path d="M -4,24 L -3,107" fill="none" stroke="#ffffff" strokeWidth="2" opacity="0.8" />
            <path d="M 4,27 L 3,109" fill="none" stroke="#75648f" strokeWidth="1.2" opacity="0.7" />
            <rect x="-5.5" y="104" width="11" height="22" rx="3" fill={paint('violet')} stroke="#6651a2" strokeWidth="0.8" />
            <path d="M -2.6,125 L 0,144 L 2.6,125 Z" fill="#47516a" stroke="#42495e" strokeWidth="0.6" />
            <path d="M 0,126 L 0,140" stroke="#eef1ff" strokeWidth="0.7" />
          </g>
          <g transform={`translate(${pivotX} ${pivotY}) rotate(${-half})`}>
            <path d="M -7,0 Q -10,10 -8,25 L -6,107 L -4,124 L 4,124 L 6,107 L 8,25 Q 10,10 7,0 Z" fill={paint('metal')} stroke="#6c7293" strokeWidth="1" />
            <path d="M -4,24 L -3,107" fill="none" stroke="#ffffff" strokeWidth="2" opacity="0.8" />
            <path d="M 4,27 L 3,109" fill="none" stroke="#75648f" strokeWidth="1.2" opacity="0.7" />
            <rect x="-6" y="100" width="12" height="25" rx="3" fill={paint('violet')} stroke="#6651a2" strokeWidth="0.8" />
            <path d="M -3.8,124 L -1.2,139 L 1.2,139 L 3.8,124 Z" fill="#eac69d" stroke="#a28466" strokeWidth="0.7" />
            <path d="M -1.2,139 L 0,144 L 1.2,139 Z" fill="#303548" />
            <circle cx="0" cy="112" r="3.2" fill={paint('metal')} stroke="#615677" strokeWidth="0.7" />
            <path d="M -1.8,112 L 1.8,112" stroke="#615677" strokeWidth="0.8" />
          </g>
          {/* An actual transverse screw joins points equally far from the pivot. */}
          <line x1={screwLeft} y1={screwY} x2={screwRight} y2={screwY} stroke="#6b6681" strokeWidth="5.5" strokeLinecap="round" />
          <line x1={screwLeft} y1={screwY - 1.1} x2={screwRight} y2={screwY - 1.1} stroke="#e7e6f2" strokeWidth="1.7" strokeLinecap="round" />
          {Array.from({ length: Math.max(1, Math.floor((screwRight - screwLeft - 10) / 5)) }, (_, index) => {
            const x = screwLeft + 5 + index * 5;
            return <line key={index} x1={x} y1={screwY - 2.1} x2={x + 1.4} y2={screwY + 2.1} stroke="#756e89" strokeWidth="0.75" />;
          })}
          {[screwLeft, screwRight].map((x, index) => (
            <circle key={index} cx={x} cy={screwY} r="4.2" fill={paint('metal')} stroke="#766a91" strokeWidth="0.8" />
          ))}
          <rect x={pivotX - 10} y={screwY - 6.5} width="20" height="13" rx="3" fill={paint('violet')} stroke="#6651a2" strokeWidth="0.8" />
          {[-6, -3, 0, 3, 6].map((offset) => <line key={offset} x1={pivotX + offset} y1={screwY - 4.3} x2={pivotX + offset} y2={screwY + 4.3} stroke="#e7dcff" strokeWidth="0.7" opacity="0.8" />)}
          <rect x="155" y="17" width="10" height="21" rx="3" fill={paint('metal')} stroke="#77718b" strokeWidth="0.8" />
          <rect x="152" y="10" width="16" height="15" rx="5" fill={paint('violet')} stroke="#6651a2" strokeWidth="0.8" />
          {[156, 160, 164].map((x) => <line key={x} x1={x} y1="13" x2={x} y2="21" stroke="#eee6ff" strokeWidth="0.7" opacity="0.7" />)}
          <circle cx={pivotX} cy={pivotY} r="12" fill={paint('violet')} stroke="#6651a2" strokeWidth="1.2" />
          <circle cx={pivotX} cy={pivotY} r="6.8" fill={paint('metal')} stroke="#6c6482" strokeWidth="0.8" />
          <line x1="156.5" y1="43" x2="163.5" y2="43" stroke="#5c526e" strokeWidth="1.3" strokeLinecap="round" />
          <circle cx="157" cy="39.5" r="1.1" fill="#ffffff" opacity="0.8" />
        </g>
        <path d={`M ${pair(arcLeft)} A ${arcRadius},${arcRadius} 0 0 0 ${pair(arcRight)}`} fill="none" stroke={palette.dark} strokeWidth="1" strokeDasharray="2.5 3" opacity="0.55" />
        <rect x="96" y="199" width="128" height="23" rx="11.5" fill={palette.light} fillOpacity="0.8" stroke={palette.bright} strokeOpacity="0.4" strokeWidth="0.8" />
        <text x="160" y="215" fill={palette.dark} fontSize="12" fontWeight="700" textAnchor="middle" direction="rtl">دهانهٔ پرگار: {degrees(opening)}</text>
      </g>
    );
  }

  function renderTriangle(is3060: boolean) {
    const left = is3060 ? 36 : 64;
    const bottom = 192;
    const base = is3060 ? 248 : 180;
    // atan(height / base) is exactly 30° or 45°, respectively.
    const height = is3060 ? base / Math.sqrt(3) : base;
    const inset = is3060 ? 25 : 28;
    const a: Point = { x: left, y: bottom };
    const b: Point = { x: left + base, y: bottom };
    const c: Point = { x: left, y: bottom - height };
    // Offset all three edge lines by the same perpendicular distance.
    const innerHypotenuse = 1 - inset * Math.hypot(1 / base, 1 / height);
    const innerA: Point = { x: left + inset, y: bottom - inset };
    const innerB: Point = {
      x: left + base * (innerHypotenuse - inset / height),
      y: bottom - inset,
    };
    const innerC: Point = {
      x: left + inset,
      y: bottom - height * (innerHypotenuse - inset / base),
    };
    const outline = `M ${pair(a)} L ${pair(b)} L ${pair(c)} Z M ${pair(innerA)} L ${pair(innerB)} L ${pair(innerC)} Z`;
    const hypotenuse = Math.hypot(base, height);
    const ticks: { start: Point; end: Point; major: boolean; key: string }[] = [];

    for (let step = 1; step * 8 < base - 16; step += 1) {
      const distance = step * 8;
      if (distance < 16) continue;
      const length = step % 5 === 0 ? 9 : step % 2 === 0 ? 6 : 4;
      ticks.push({ start: { x: left + distance, y: bottom }, end: { x: left + distance, y: bottom - length }, major: step % 5 === 0, key: `base-${step}` });
    }
    for (let step = 1; step * 8 < height - 20; step += 1) {
      const distance = step * 8;
      if (distance < 16) continue;
      const length = step % 5 === 0 ? 9 : step % 2 === 0 ? 6 : 4;
      ticks.push({ start: { x: left, y: bottom - distance }, end: { x: left + length, y: bottom - distance }, major: step % 5 === 0, key: `height-${step}` });
    }
    for (let step = 1; step * 10 < hypotenuse - 28; step += 1) {
      const distance = step * 10;
      if (distance < 28) continue;
      const length = step % 5 === 0 ? 7 : 3.5;
      const start = { x: c.x + (base * distance) / hypotenuse, y: c.y + (height * distance) / hypotenuse };
      ticks.push({ start, end: { x: start.x - (height * length) / hypotenuse, y: start.y + (base * length) / hypotenuse }, major: step % 5 === 0, key: `slope-${step}` });
    }

    return (
      <g>
        <path d={outline} fill={paint('body')} fillRule="evenodd" stroke={palette.dark} strokeWidth="1.5" strokeLinejoin="round" filter={paint('shadow')} />
        <path d={`M ${pair(innerA)} L ${pair(innerB)} L ${pair(innerC)} Z`} fill="none" stroke="#ffffff" strokeOpacity="0.9" strokeWidth="1.3" strokeLinejoin="round" />
        <path d={`M ${left + 2},${bottom - 2} L ${left + 2},${c.y + 7}`} fill="none" stroke="#ffffff" strokeWidth="1" opacity="0.8" />
        <g stroke={palette.dark} strokeLinecap="round">
          {ticks.map(({ start, end, major, key }) => <line key={key} x1={start.x} y1={start.y} x2={end.x} y2={end.y} strokeWidth={major ? 1 : 0.7} opacity={major ? 0.7 : 0.45} />)}
        </g>
        <path d={`M ${left},${bottom - 11} L ${left + 11},${bottom - 11} L ${left + 11},${bottom}`} fill="none" stroke={palette.dark} strokeWidth="1.2" opacity="0.85" />
        <g fill={palette.dark} fontSize="12" fontWeight="800" textAnchor="middle" dominantBaseline="central" stroke={palette.light} strokeWidth="2.5" paintOrder="stroke fill" strokeLinejoin="round">
          <text x={left + 25} y={bottom - 20}>{degrees(90)}</text>
          <text x={b.x - (is3060 ? 39 : 33)} y={bottom - 14}>{degrees(is3060 ? 30 : 45)}</text>
          <text x={left + 14} y={c.y + (is3060 ? 30 : 36)}>{degrees(is3060 ? 60 : 45)}</text>
        </g>
        <text x="160" y="216" fill={palette.dark} fontSize="12" fontWeight="600" textAnchor="middle" direction="rtl">{is3060 ? 'گونیای ۳۰–۶۰–۹۰' : 'گونیای ۴۵–۴۵–۹۰'}</text>
      </g>
    );
  }

  return (
    <div className={`geometry-visual geometry-visual--${kind}`} style={{ display: 'grid', placeItems: 'center', width: '100%' }}>
      <svg
        xmlns="http://www.w3.org/2000/svg"
        viewBox="0 0 320 228"
        width="100%"
        preserveAspectRatio="xMidYMid meet"
        role="img"
        aria-label={descriptions[kind]}
        focusable="false"
        style={{ display: 'block', fontFamily: 'Vazirmatn, Tahoma, Arial, sans-serif' }}
      >
        <title>{descriptions[kind]}</title>
        <defs>
          <linearGradient id={id('body')} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor={palette.light} stopOpacity="0.82" />
            <stop offset="0.48" stopColor={palette.bright} stopOpacity="0.25" />
            <stop offset="1" stopColor={palette.bright} stopOpacity="0.52" />
          </linearGradient>
          <radialGradient id={id('sector')} cx="50%" cy="50%" r="60%">
            <stop offset="0" stopColor="#58a9ff" stopOpacity="0.16" />
            <stop offset="1" stopColor="#3287ed" stopOpacity="0.43" />
          </radialGradient>
          <linearGradient id={id('metal')} x1="0" y1="0" x2="1" y2="0">
            <stop offset="0" stopColor="#8991ae" />
            <stop offset="0.2" stopColor="#e0e5f1" />
            <stop offset="0.43" stopColor="#ffffff" />
            <stop offset="0.65" stopColor="#c6ccde" />
            <stop offset="1" stopColor="#7e85a5" />
          </linearGradient>
          <linearGradient id={id('violet')} x1="0" y1="0" x2="1" y2="0.5">
            <stop offset="0" stopColor="#7560b0" />
            <stop offset="0.35" stopColor="#ccb7fa" />
            <stop offset="0.65" stopColor="#a38bd8" />
            <stop offset="1" stopColor="#6c569e" />
          </linearGradient>
          <filter id={id('shadow')} x="-30%" y="-30%" width="160%" height="180%" colorInterpolationFilters="sRGB">
            <feDropShadow dx="0" dy="3" stdDeviation="2.5" floodColor={palette.dark} floodOpacity="0.15" />
          </filter>
        </defs>
        {kind === 'protractor' ? renderProtractor() : kind === 'compass' ? renderCompass() : renderTriangle(kind === 'triangle3060')}
      </svg>
    </div>
  );
}

export default GeometryVisual;
