import { useState } from "react";
import { toPersianNumber } from "../../data/grades";
import { formatDecimal } from "../shared/math";
import { ResetButton, Stepper, ToolEquation } from "../shared/ToolControls";

const cells = Array.from({ length: 100 }, (_, index) => index);

export function DecimalLabTool() {
  const [whole, setWhole] = useState(2);
  const [tenths, setTenths] = useState(3);
  const [hundredths, setHundredths] = useState(4);
  const coloredCells = tenths * 10 + hundredths;

  const tenthsDecimal = toPersianNumber((tenths / 10).toFixed(1)).replace(".", "٫");
  const hundredthsDecimal = toPersianNumber((hundredths / 100).toFixed(2)).replace(".", "٫");

  return (
    <div className="tool-workbench decimal-tool">
      <div className="tool-toolbar">
        <div>
          <span className="tool-caption">عدد اعشاری</span>
          <strong className="tool-big-value tool-big-value--long">
            {formatDecimal(whole, tenths, hundredths)}
          </strong>
        </div>
        <ResetButton
          onClick={() => {
            setWhole(2);
            setTenths(3);
            setHundredths(4);
          }}
          label="شروع دوباره"
        />
      </div>

      <div className="decimal-layout">
        <div className="place-value-chart">
          <div className="place-value-chart__head">
            <span>یکان</span>
            <span>دهم</span>
            <span>صدم</span>
          </div>
          <div className="place-value-chart__digits" dir="ltr">
            <strong>{toPersianNumber(whole)}</strong>
            <b>٫</b>
            <strong>{toPersianNumber(tenths)}</strong>
            <strong>{toPersianNumber(hundredths)}</strong>
          </div>
          <div className="place-value-chart__labels">
            <span>بخش صحیح</span>
            <span>یک دهم</span>
            <span>یک صدم</span>
          </div>
        </div>

        <div className="hundred-grid-card">
          <div className="hundred-grid-card__head">
            <span>بخش اعشاری روی جدول صدم</span>
            <strong>{toPersianNumber(coloredCells)} از ۱۰۰</strong>
          </div>
          <div
            className="hundred-grid"
            role="img"
            aria-label={`${toPersianNumber(coloredCells)} خانه از ۱۰۰ خانه رنگی است`}
          >
            {cells.map((cell) => (
              <span key={cell} className={cell < coloredCells ? "is-filled" : ""} aria-hidden="true" />
            ))}
          </div>
        </div>
      </div>

      <div className="tool-split tool-split--three">
        <Stepper label="یکان" value={whole} min={0} max={9} onChange={setWhole} />
        <Stepper label="دهم" value={tenths} min={0} max={9} onChange={setTenths} />
        <Stepper label="صدم" value={hundredths} min={0} max={9} onChange={setHundredths} />
      </div>

      <div className="tool-equation-card">
        <span>شکل گسترده</span>
        <ToolEquation small>
          {toPersianNumber(whole)} + {tenthsDecimal} + {hundredthsDecimal} ={" "}
          {formatDecimal(whole, tenths, hundredths)}
        </ToolEquation>
        <p className="tool-caption">
          {toPersianNumber(tenths)} دهم برابر {toPersianNumber(tenths * 10)} صدم است.
        </p>
      </div>
    </div>
  );
}
