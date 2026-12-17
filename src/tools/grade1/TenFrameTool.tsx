import { useState } from "react";
import { toPersianNumber } from "../../data/grades";
import { numberWord } from "../shared/math";
import { ResetButton, Stepper, ToolEquation } from "../shared/ToolControls";

const cells = Array.from({ length: 10 }, (_, index) => index);

export function TenFrameTool() {
  const [count, setCount] = useState(7);

  const setCell = (index: number) => {
    setCount(index < count ? index : index + 1);
  };

  return (
    <div className="tool-workbench ten-frame-tool">
      <div className="tool-toolbar">
        <div>
          <span className="tool-caption">تعداد ساخته‌شده</span>
          <strong className="tool-big-value">{toPersianNumber(count)}</strong>
        </div>
        <ResetButton onClick={() => setCount(0)} label="خالی کردن قاب" />
      </div>

      <div className="ten-frames">
        {[0, 1].map((frameIndex) => (
          <div className="ten-frame-group" key={frameIndex}>
            <span className="ten-frame-group__label">
              قاب {toPersianNumber(frameIndex + 1)}
            </span>
            <div
              className="ten-frame"
              role="group"
              aria-label={`قاب ده‌تایی ${toPersianNumber(frameIndex + 1)}`}
            >
              {cells.map((cellIndex) => {
                const index = frameIndex * 10 + cellIndex;
                const filled = index < count;
                return (
                  <button
                    key={cellIndex}
                    type="button"
                    className={`ten-frame__cell ${filled ? "is-filled" : ""}`}
                    onClick={() => setCell(index)}
                    aria-label={`خانه ${toPersianNumber(index + 1)}`}
                    aria-pressed={filled}
                  >
                    <span aria-hidden="true" />
                  </button>
                );
              })}
            </div>
          </div>
        ))}
      </div>

      <div className="tool-split">
        <Stepper
          label="تعداد کل"
          value={count}
          min={0}
          max={20}
          onChange={setCount}
        />
        <div className="tool-result-card">
          <small>عدد و نام آن</small>
          <strong>{toPersianNumber(count)}</strong>
          <span>{numberWord(count)}</span>
        </div>
      </div>

      <div className="tool-equation-card">
        <span>یک دسته ده‌تایی و باقی‌مانده</span>
        {count > 10 ? (
          <ToolEquation small>
            ۱۰ + {toPersianNumber(count - 10)} = {toPersianNumber(count)}
          </ToolEquation>
        ) : (
          <ToolEquation small>
            {toPersianNumber(count)} = {toPersianNumber(count)}
          </ToolEquation>
        )}
      </div>
    </div>
  );
}
