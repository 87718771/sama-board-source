import { useEffect, useId, useMemo, useRef, useState } from 'react';
import { coordinateToMillimeters, rulerTickMarks, type RulerScaleKind } from '../lib/rulerMath';

type RulerVisualProps = {
  kind: RulerScaleKind;
  orientation: 'horizontal' | 'vertical';
};

const fa = (value: number) => Math.round(value).toLocaleString('fa-IR', { useGrouping: false });
const AXIS_START = 48;
const AXIS_END = 848;
const VIEW_LENGTH = 900;
const VIEW_THICKNESS = 140;

/** A proportional SVG ruler. All displayed marks map to the same 0–200 mm logical axis. */
export function RulerVisual({ kind, orientation }: RulerVisualProps) {
  const svgRef = useRef<SVGSVGElement>(null);
  const instanceId = useId().replace(/[^a-zA-Z0-9_-]/g, '');
  const [hoverMm, setHoverMm] = useState<number | null>(null);
  const [viewportWidth, setViewportWidth] = useState(() => typeof window === 'undefined' ? 760 : window.innerWidth);
  const vertical = orientation === 'vertical';
  const ticks = useMemo(() => rulerTickMarks(kind), [kind]);
  const lengthPx = Math.max(260, Math.min(1100, viewportWidth - 44));
  const thicknessPx = lengthPx * (VIEW_THICKNESS + 10) / VIEW_LENGTH;
  const width = vertical ? thicknessPx : lengthPx;
  const height = vertical ? lengthPx : thicknessPx;
  const axisPosition = (millimeters: number) => AXIS_START + (AXIS_END - AXIS_START) * millimeters / 200;

  useEffect(() => {
    const updateViewport = () => setViewportWidth(window.innerWidth);
    window.addEventListener('resize', updateViewport);
    return () => window.removeEventListener('resize', updateViewport);
  }, []);

  const onPointerMove = (event: React.PointerEvent<SVGSVGElement>) => {
    const svg = svgRef.current;
    const matrix = svg?.getScreenCTM();
    if (!svg || !matrix) return;
    const point = svg.createSVGPoint();
    point.x = event.clientX;
    point.y = event.clientY;
    const local = point.matrixTransform(matrix.inverse());
    setHoverMm(coordinateToMillimeters(vertical ? local.y : local.x, AXIS_START, AXIS_END));
  };

  const label = hoverMm === null ? '' : `${fa(hoverMm)} میلی‌متر`;

  return (
    <div className={`ruler-visual-shell ruler-visual-shell--${kind} ${vertical ? 'is-vertical' : 'is-horizontal'}`} data-ruler-visual={kind}>
      <svg
        ref={svgRef}
        className="ruler-visual"
        xmlns="http://www.w3.org/2000/svg"
        width={width}
        height={height}
        viewBox={vertical ? `0 0 ${VIEW_THICKNESS} ${VIEW_LENGTH}` : `0 0 ${VIEW_LENGTH} ${VIEW_THICKNESS}`}
        preserveAspectRatio="none"
        role="img"
        aria-label={`${kind === 'cm' ? 'خط‌کش سانتی‌متری' : 'خط‌کش میلی‌متری'}، صفر تا ۲۰ سانتی‌متر؛ درجه‌بندی منطقی ۲۰۰ میلی‌متر${label ? `؛ نشانگر ${label}` : ''}`}
        data-hover-mm={hoverMm ?? ''}
        onPointerMove={onPointerMove}
        onPointerLeave={() => setHoverMm(null)}
        style={{ display: 'block', fontFamily: 'Vazirmatn, Tahoma, sans-serif', touchAction: 'none' }}
      >
        <title>{kind === 'cm' ? 'خط‌کش سانتی‌متری از صفر تا ۲۰ سانتی‌متر' : 'خط‌کش میلی‌متری از صفر تا ۲۰۰ میلی‌متر'}</title>
        <defs>
          <linearGradient id={`ruler-body-${instanceId}`} x1="0" y1="0" x2={vertical ? '1' : '0'} y2={vertical ? '0' : '1'}>
            <stop offset="0" stopColor="#fff8df" />
            <stop offset=".55" stopColor="#ffedbb" />
            <stop offset="1" stopColor="#f7d98e" />
          </linearGradient>
          <linearGradient id={`ruler-edge-${instanceId}`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#f4bb54" />
            <stop offset="1" stopColor="#c98231" />
          </linearGradient>
        </defs>
        {vertical ? (
          <>
            <rect x="11" y="24" width="118" height="842" rx="12" fill={`url(#ruler-body-${instanceId})`} stroke={`url(#ruler-edge-${instanceId})`} strokeWidth="3" />
            <line x1="20" y1="31" x2="120" y2="31" stroke="#ffffff" strokeWidth="3" opacity=".8" />
            <g>
              {ticks.map(({ millimeters, major, medium }) => {
                const y = axisPosition(millimeters);
                const x2 = 111 - (major ? 68 : medium ? 43 : 25);
                return <line key={millimeters} data-tick-mm={millimeters} data-tick-major={major} data-tick-medium={medium} x1="111" y1={y} x2={x2} y2={y} stroke={major ? '#714721' : '#85613b'} strokeWidth={major ? 3.4 : medium ? 2.25 : 1.1} strokeLinecap="round" opacity={major ? 1 : medium ? .88 : .7} />;
              })}
            </g>
            <g fill="#4c4235" fontSize="25" fontWeight="900" textAnchor="middle" dominantBaseline="central">
              {Array.from({ length: 20 }, (_, index) => {
                const centimeter = index + 1;
                return <text key={centimeter} data-cm-label={centimeter} x="27" y={axisPosition(centimeter * 10)}>{fa(centimeter)}</text>;
              })}
            </g>
            <text x="70" y="886" fill="#8b5a24" fontSize="14" fontWeight="800" textAnchor="middle">سانتی‌متر</text>
            {hoverMm !== null && <g pointerEvents="none"><line x1="17" y1={axisPosition(hoverMm)} x2="122" y2={axisPosition(hoverMm)} stroke="#d84c47" strokeWidth="2" strokeDasharray="4 3" /><circle cx="111" cy={axisPosition(hoverMm)} r="4" fill="#d84c47" /></g>}
          </>
        ) : (
          <>
            <rect x="25" y="12" width="846" height="116" rx="12" fill={`url(#ruler-body-${instanceId})`} stroke={`url(#ruler-edge-${instanceId})`} strokeWidth="3" />
            <line x1="33" y1="21" x2="862" y2="21" stroke="#ffffff" strokeWidth="3" opacity=".8" />
            <g>
              {ticks.map(({ millimeters, major, medium }) => {
                const x = axisPosition(millimeters);
                const y2 = 32 + (major ? 49 : medium ? 31 : 18);
                return <line key={millimeters} data-tick-mm={millimeters} data-tick-major={major} data-tick-medium={medium} x1={x} y1="32" x2={x} y2={y2} stroke={major ? '#714721' : '#85613b'} strokeWidth={major ? 3.4 : medium ? 2.25 : 1.1} strokeLinecap="round" opacity={major ? 1 : medium ? .88 : .7} />;
              })}
            </g>
            <g fill="#4c4235" fontSize="25" fontWeight="900" textAnchor="middle" dominantBaseline="central">
              {Array.from({ length: 20 }, (_, index) => {
                const centimeter = index + 1;
                return <text key={centimeter} data-cm-label={centimeter} x={axisPosition(centimeter * 10)} y="108">{fa(centimeter)}</text>;
              })}
            </g>
            <text x="450" y="126" fill="#8b5a24" fontSize="13" fontWeight="800" textAnchor="middle">سانتی‌متر</text>
            {hoverMm !== null && <g pointerEvents="none"><line x1={axisPosition(hoverMm)} y1="26" x2={axisPosition(hoverMm)} y2="121" stroke="#d84c47" strokeWidth="2" strokeDasharray="4 3" /><circle cx={axisPosition(hoverMm)} cy="32" r="4" fill="#d84c47" /></g>}
          </>
        )}
      </svg>
      {label && <output className="ruler-visual__readout" aria-live="polite">{label}</output>}
      <span className="ruler-visual__sr" aria-live="polite">{label}</span>
    </div>
  );
}
