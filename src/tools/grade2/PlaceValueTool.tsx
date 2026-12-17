import { useState } from "react";
import { toPersianNumber } from "../../data/grades";
import { ResetButton, Stepper, ToolEquation } from "../shared/ToolControls";

const rodSections = Array.from({ length: 10 }, (_, index) => index);

export function PlaceValueTool() {
  const [tens, setTens] = useState(3);
  const [ones, setOnes] = useState(4);
  const number = tens * 10 + ones;

  return (
    <div className="tool-workbench place-value-tool">
      <div className="tool-toolbar">
        <div>
          <span className="tool-caption">عدد ساخته‌شده</span>
          <strong className="tool-big-value">{toPersianNumber(number)}</strong>
        </div>
        <ResetButton
          onClick={() => {
            setTens(0);
            setOnes(0);
          }}
          label="خالی کردن"
        />
      </div>

      <div className="base-ten-board">
        <div className="base-ten-group">
          <div className="base-ten-group__head">
            <span>دهگان</span>
            <strong>{toPersianNumber(tens)}</strong>
          </div>
          <div className="base-ten-rods" aria-label={`${toPersianNumber(tens)} میله ده‌تایی`}>
            {Array.from({ length: tens }, (_, rodIndex) => (
              <div className="base-ten-rod" key={rodIndex} aria-hidden="true">
                {rodSections.map((section) => (
                  <span key={section} />
                ))}
              </div>
            ))}
            {tens === 0 ? <span className="base-ten-empty">هنوز میله‌ای نیست</span> : null}
          </div>
          <p>هر میله = ۱۰ تا</p>
        </div>

        <div className="base-ten-group">
          <div className="base-ten-group__head">
            <span>یکی</span>
            <strong>{toPersianNumber(ones)}</strong>
          </div>
          <div className="base-ten-units" aria-label={`${toPersianNumber(ones)} مکعب یکی`}>
            {Array.from({ length: ones }, (_, unitIndex) => (
              <span className="base-ten-unit" key={unitIndex} aria-hidden="true" />
            ))}
            {ones === 0 ? <span className="base-ten-empty">هنوز مکعبی نیست</span> : null}
          </div>
          <p>هر مکعب = ۱ تا</p>
        </div>
      </div>

      <div className="tool-split">
        <Stepper label="دهگان" value={tens} min={0} max={9} onChange={setTens} />
        <Stepper label="یکی" value={ones} min={0} max={9} onChange={setOnes} />
      </div>

      <div className="tool-equation-card">
        <span>شکل گسترده عدد</span>
        <ToolEquation small>
          {toPersianNumber(tens * 10)} + {toPersianNumber(ones)} = {toPersianNumber(number)}
        </ToolEquation>
        <p className="tool-caption">
          {toPersianNumber(tens)} ده‌تایی و {toPersianNumber(ones)} یکی، عدد{" "}
          {toPersianNumber(number)} را می‌سازند.
        </p>
      </div>
    </div>
  );
}
