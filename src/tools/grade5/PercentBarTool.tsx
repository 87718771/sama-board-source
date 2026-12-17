import { useState } from "react";
import { toPersianNumber } from "../../data/grades";
import { percentToFraction } from "../shared/math";
import { RangeField, ResetButton, ToolEquation } from "../shared/ToolControls";

const cells = Array.from({ length: 100 }, (_, index) => index);
const presets = [10, 25, 50, 75, 100];

export function PercentBarTool() {
  const [percent, setPercent] = useState(35);
  const [numerator, denominator] = percentToFraction(percent);
  const decimal = toPersianNumber((percent / 100).toFixed(2)).replace(".", "٫");

  return (
    <div className="tool-workbench percent-tool">
      <div className="tool-toolbar">
        <div>
          <span className="tool-caption">درصد</span>
          <strong className="tool-big-value">
            {toPersianNumber(percent)} <small>٪</small>
          </strong>
        </div>
        <ResetButton onClick={() => setPercent(50)} label="شروع دوباره" />
      </div>

      <div className="percent-layout">
        <div className="percent-chart-card">
          <div className="percent-chart-card__head">
            <span>نوار ۱۰۰ خانه‌ای</span>
            <strong>{toPersianNumber(percent)} خانه رنگی</strong>
          </div>
          <div
            className="percent-grid"
            role="img"
            aria-label={`${toPersianNumber(percent)} درصد از ۱۰۰ خانه رنگی است`}
          >
            {cells.map((cell) => (
              <span key={cell} className={cell < percent ? "is-filled" : ""} aria-hidden="true" />
            ))}
          </div>
          <div className="percent-progress">
            <span style={{ width: `${percent}%` }} />
          </div>
        </div>

        <div className="mini-stat-grid mini-stat-grid--three">
          <div className="mini-stat mini-stat--highlight">
            <small>درصد</small>
            <strong>{toPersianNumber(percent)}٪</strong>
            <span>از کل</span>
          </div>
          <div className="mini-stat">
            <small>کسر</small>
            <strong dir="ltr">
              {toPersianNumber(numerator)}/{toPersianNumber(denominator)}
            </strong>
            <span>ساده‌شده</span>
          </div>
          <div className="mini-stat">
            <small>اعشار</small>
            <strong>{decimal}</strong>
            <span>مقدار معادل</span>
          </div>
        </div>
      </div>

      <RangeField
        label="درصد را تغییر بده"
        value={percent}
        min={0}
        max={100}
        onChange={setPercent}
        displayValue={`${toPersianNumber(percent)}٪`}
      />
      <div className="preset-row" role="group" aria-label="درصدهای آماده">
        {presets.map((preset) => (
          <button
            key={preset}
            type="button"
            className={`tool-pill-button ${percent === preset ? "is-active" : ""}`}
            onClick={() => setPercent(preset)}
            aria-pressed={percent === preset}
          >
            {toPersianNumber(preset)}٪
          </button>
        ))}
      </div>

      <div className="tool-equation-card">
        <span>سه نمایش یک مقدار</span>
        <ToolEquation small>
          {toPersianNumber(percent)}٪ = {toPersianNumber(numerator)}/{toPersianNumber(denominator)} = {decimal}
        </ToolEquation>
      </div>
    </div>
  );
}
