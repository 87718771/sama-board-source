import { useState } from "react";
import { toPersianNumber } from "../../data/grades";
import { ResetButton, Stepper, ToolEquation } from "../shared/ToolControls";

export function PerimeterAreaTool() {
  const [width, setWidth] = useState(5);
  const [height, setHeight] = useState(3);
  const area = width * height;
  const perimeter = 2 * (width + height);

  return (
    <div className="tool-workbench perimeter-tool">
      <div className="tool-toolbar">
        <div>
          <span className="tool-caption">مساحت</span>
          <strong className="tool-big-value">
            {toPersianNumber(area)} <small>واحد مربع</small>
          </strong>
        </div>
        <ResetButton
          onClick={() => {
            setWidth(5);
            setHeight(3);
          }}
          label="شروع دوباره"
        />
      </div>

      <div className="perimeter-stage">
        <div className="perimeter-stage__top">
          <span className="dimension-pill">طول: {toPersianNumber(width)}</span>
        </div>
        <div className="perimeter-shape-wrap">
          <span className="dimension-pill dimension-pill--side">
            عرض: {toPersianNumber(height)}
          </span>
          <div className="perimeter-shape">
            <div
              className="area-grid"
              style={{ gridTemplateColumns: `repeat(${width}, 1fr)` }}
              role="img"
              aria-label={`مستطیل با مساحت ${toPersianNumber(area)} واحد مربع`}
            >
              {Array.from({ length: area }, (_, index) => (
                <span key={index} aria-hidden="true" />
              ))}
            </div>
          </div>
        </div>
        <p className="tool-caption">
          تعداد خانه‌های رنگی، مساحت است و خط دور شکل، محیط را نشان می‌دهد.
        </p>
      </div>

      <div className="mini-stat-grid mini-stat-grid--two">
        <div className="mini-stat mini-stat--highlight">
          <small>مساحت</small>
          <strong>{toPersianNumber(area)}</strong>
          <span>واحد مربع</span>
        </div>
        <div className="mini-stat">
          <small>محیط</small>
          <strong>{toPersianNumber(perimeter)}</strong>
          <span>واحد طول</span>
        </div>
      </div>

      <div className="tool-split">
        <Stepper label="طول" value={width} min={1} max={10} onChange={setWidth} />
        <Stepper label="عرض" value={height} min={1} max={10} onChange={setHeight} />
      </div>

      <div className="tool-equation-card">
        <span>رابطه‌ها</span>
        <ToolEquation small>
          {toPersianNumber(width)} × {toPersianNumber(height)} = {toPersianNumber(area)}
        </ToolEquation>
        <ToolEquation small>
          ۲ × ({toPersianNumber(width)} + {toPersianNumber(height)}) = {toPersianNumber(perimeter)}
        </ToolEquation>
      </div>
    </div>
  );
}
