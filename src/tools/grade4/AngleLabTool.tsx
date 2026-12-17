import { useState } from "react";
import { toPersianNumber } from "../../data/grades";
import { RangeField, ResetButton } from "../shared/ToolControls";

const presets = [30, 45, 60, 90, 120, 150, 180];

const classifyAngle = (angle: number) => {
  if (angle < 90) return { label: "زاویه تند", hint: "از یک قائمه کوچک‌تر است." };
  if (angle === 90) return { label: "زاویه قائمه", hint: "دقیقاً مثل گوشه یک کتاب." };
  if (angle < 180) return { label: "زاویه باز", hint: "از قائمه بزرگ‌تر و از نیم‌صفحه کوچک‌تر است." };
  return { label: "زاویه نیم‌صفحه", hint: "دو پرتو روی یک خط راست قرار می‌گیرند." };
};

export function AngleLabTool() {
  const [angle, setAngle] = useState(65);
  const classification = classifyAngle(angle);
  const centerX = 120;
  const centerY = 158;
  const radius = 100;
  const radians = (angle * Math.PI) / 180;
  const endX = centerX + radius * Math.cos(radians);
  const endY = centerY - radius * Math.sin(radians);
  const baseX = centerX + radius;
  const arcPath = `M ${baseX} ${centerY} A ${radius} ${radius} 0 0 0 ${endX} ${endY}`;
  const wedgePath = `M ${centerX} ${centerY} L ${baseX} ${centerY} A ${radius} ${radius} 0 0 0 ${endX} ${endY} Z`;

  return (
    <div className="tool-workbench angle-tool">
      <div className="tool-toolbar">
        <div>
          <span className="tool-caption">اندازه زاویه</span>
          <strong className="tool-big-value">
            {toPersianNumber(angle)} <small>درجه</small>
          </strong>
        </div>
        <ResetButton onClick={() => setAngle(65)} label="شروع دوباره" />
      </div>

      <div className="angle-layout">
        <div className="angle-figure">
          <svg viewBox="0 0 260 190" role="img" aria-label={`زاویه ${toPersianNumber(angle)} درجه`}>
            <path className="angle-wedge" d={wedgePath} />
            <line className="angle-ray" x1={centerX} y1={centerY} x2={baseX} y2={centerY} />
            <line className="angle-ray" x1={centerX} y1={centerY} x2={endX} y2={endY} />
            <path className="angle-arc" d={arcPath} fill="none" />
            <circle className="angle-vertex" cx={centerX} cy={centerY} r="5" />
            <text className="angle-label" x={centerX + 20} y={centerY - 18}>
              {toPersianNumber(angle)}°
            </text>
            {angle === 90 ? (
              <path
                className="angle-right-mark"
                d={`M ${centerX + 22} ${centerY} L ${centerX + 22} ${centerY - 22} L ${centerX} ${centerY - 22}`}
                fill="none"
              />
            ) : null}
          </svg>
        </div>

        <div className="angle-controls">
          <RangeField
            label="زاویه"
            value={angle}
            min={0}
            max={180}
            step={5}
            onChange={setAngle}
            displayValue={`${toPersianNumber(angle)}°`}
          />
          <div className="preset-row" role="group" aria-label="زاویه‌های آماده">
            {presets.map((preset) => (
              <button
                key={preset}
                type="button"
                className={`tool-pill-button ${angle === preset ? "is-active" : ""}`}
                onClick={() => setAngle(preset)}
                aria-pressed={angle === preset}
              >
                {toPersianNumber(preset)}°
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="angle-classification" aria-live="polite">
        <span className="angle-classification__badge">{classification.label}</span>
        <p>{classification.hint}</p>
      </div>
    </div>
  );
}
