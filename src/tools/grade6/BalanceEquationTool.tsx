import { useState } from "react";
import { Star } from "lucide-react";
import { toPersianNumber } from "../../data/grades";
import { RangeField, ResetButton, ToolEquation } from "../shared/ToolControls";

type Equation = {
  coefficient: number;
  constant: number;
  result: number;
  solution: number;
};

const randomInt = (min: number, max: number) =>
  Math.floor(Math.random() * (max - min + 1)) + min;

const createEquation = (): Equation => {
  const solution = randomInt(2, 9);
  const coefficient = randomInt(1, 3);
  const constant = randomInt(1, 9);
  return {
    coefficient,
    constant,
    result: coefficient * solution + constant,
    solution,
  };
};

export function BalanceEquationTool() {
  const [equation, setEquation] = useState<Equation>(() => createEquation());
  const [guess, setGuess] = useState(1);
  const left = equation.coefficient * guess + equation.constant;
  const difference = left - equation.result;
  const solved = difference === 0;
  const tilt = solved ? 0 : Math.max(-7, Math.min(7, difference * 1.4));

  const newEquation = () => {
    setEquation(createEquation());
    setGuess(1);
  };

  const term =
    equation.coefficient === 1
      ? "x"
      : `${toPersianNumber(equation.coefficient)}x`;

  return (
    <div className="tool-workbench equation-tool">
      <div className="tool-toolbar">
        <div>
          <span className="tool-caption">معادله</span>
          <strong className="equation-display" dir="ltr">
            {term} + {toPersianNumber(equation.constant)} ={" "}
            {toPersianNumber(equation.result)}
          </strong>
        </div>
        <ResetButton onClick={newEquation} label="معادله تازه" />
      </div>

      <div className={`balance-stage ${solved ? "is-solved" : ""}`}>
        <div className="balance-stage__beam" style={{ transform: `rotate(${tilt}deg)` }}>
          <span className="balance-pan balance-pan--left">
            <span className="balance-pan__value">{toPersianNumber(left)}</span>
            <span className="balance-pan__label">سمت چپ</span>
          </span>
          <span className="balance-pan balance-pan__right">
            <span className="balance-pan__value">{toPersianNumber(equation.result)}</span>
            <span className="balance-pan__label">سمت راست</span>
          </span>
        </div>
        <span className="balance-stage__stand" aria-hidden="true" />
        <span className="balance-stage__base" aria-hidden="true" />
        {solved ? (
          <span className="balance-solved" aria-live="polite">
            <Star size={16} fill="currentColor" aria-hidden="true" />
            ترازو در تعادل است؛ x = {toPersianNumber(guess)}
          </span>
        ) : null}
      </div>

      <RangeField
        label="مقدار x را تغییر بده"
        value={guess}
        min={1}
        max={10}
        onChange={setGuess}
        displayValue={`x = ${toPersianNumber(guess)}`}
      />

      <div className={`feedback-box ${solved ? "is-success" : ""}`} aria-live="polite">
        {solved
          ? "آفرین! هر دو طرف معادله برابر شدند."
          : difference > 0
            ? "سمت چپ سنگین‌تر است؛ x را کمی کمتر کن."
            : "سمت راست سنگین‌تر است؛ x را کمی بیشتر کن."}
      </div>

      <div className="tool-equation-card">
        <span>بررسی جواب</span>
        <ToolEquation small>
          {toPersianNumber(equation.coefficient)} × {toPersianNumber(guess)} +{" "}
          {toPersianNumber(equation.constant)} = {toPersianNumber(left)}
        </ToolEquation>
        <p className="tool-caption">
          جواب معادله را با صاف شدن ترازو پیدا کن؛ لازم نیست حدس بزنی.
        </p>
      </div>
    </div>
  );
}
