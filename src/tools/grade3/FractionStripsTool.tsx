import { useState } from "react";
import { toPersianNumber } from "../../data/grades";
import { ResetButton, Stepper } from "../shared/ToolControls";

export function FractionStripsTool() {
  const [denominator, setDenominator] = useState(4);
  const [numerator, setNumerator] = useState(3);

  const changeDenominator = (value: number) => {
    setDenominator(value);
    setNumerator((current) => Math.min(current, value));
  };

  return (
    <div className="tool-workbench fraction-strip-tool">
      <div className="tool-toolbar">
        <div>
          <span className="tool-caption">کسر ساخته‌شده</span>
          <div className="fraction-big" dir="ltr">
            <span>{toPersianNumber(numerator)}</span>
            <i />
            <span>{toPersianNumber(denominator)}</span>
          </div>
        </div>
        <ResetButton
          onClick={() => {
            setDenominator(4);
            setNumerator(3);
          }}
          label="شروع دوباره"
        />
      </div>

      <div className="fraction-bar-wrap">
        <div className="fraction-bar" role="group" aria-label="نوار کسر">
          {Array.from({ length: denominator }, (_, index) => {
            const filled = index < numerator;
            return (
              <button
                key={index}
                type="button"
                className={`fraction-bar__segment ${filled ? "is-filled" : ""}`}
                onClick={() => setNumerator(index + 1)}
                aria-label={`قسمت ${toPersianNumber(index + 1)}`}
                aria-pressed={filled}
              >
                <span aria-hidden="true" />
              </button>
            );
          })}
        </div>
        <div className="fraction-bar__legend">
          <span>
            <i className="legend-dot legend-dot--filled" /> قسمت‌های رنگی
          </span>
          <span>
            <i className="legend-dot" /> قسمت‌های خالی
          </span>
        </div>
      </div>

      <div className="tool-split">
        <Stepper
          label="قسمت‌های رنگی"
          value={numerator}
          min={1}
          max={denominator}
          onChange={setNumerator}
        />
        <Stepper
          label="کل قسمت‌ها"
          value={denominator}
          min={2}
          max={10}
          onChange={changeDenominator}
        />
      </div>

      <div className="tool-equation-card">
        <span>این کسر یعنی</span>
        <strong className="tool-reading">
          {toPersianNumber(numerator)} قسمت از {toPersianNumber(denominator)} قسمت مساوی
        </strong>
        <p className="tool-caption">
          نوار به {toPersianNumber(denominator)} قسمت مساوی تقسیم شده و{" "}
          {toPersianNumber(numerator)} قسمت آن رنگی است.
        </p>
      </div>
    </div>
  );
}
