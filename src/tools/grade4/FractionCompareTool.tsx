import { useState } from "react";
import { toPersianNumber } from "../../data/grades";
import { ResetButton, Stepper, ToolEquation } from "../shared/ToolControls";

type FractionPanelProps = {
  title: string;
  numerator: number;
  denominator: number;
  tone: "violet" | "blue";
  onNumeratorChange: (value: number) => void;
  onDenominatorChange: (value: number) => void;
};

function FractionPanel({
  title,
  numerator,
  denominator,
  tone,
  onNumeratorChange,
  onDenominatorChange,
}: FractionPanelProps) {
  const changeDenominator = (value: number) => {
    onDenominatorChange(value);
    if (numerator > value) onNumeratorChange(value);
  };

  return (
    <div className={`fraction-panel fraction-panel--${tone}`}>
      <span className="fraction-panel__title">{title}</span>
      <div className="fraction-big" dir="ltr">
        <span>{toPersianNumber(numerator)}</span>
        <i />
        <span>{toPersianNumber(denominator)}</span>
      </div>
      <div className="fraction-bar fraction-bar--compact" role="group" aria-label={`نوار ${title}`}>
        {Array.from({ length: denominator }, (_, index) => (
          <button
            key={index}
            type="button"
            className={`fraction-bar__segment ${index < numerator ? "is-filled" : ""}`}
            onClick={() => onNumeratorChange(index + 1)}
            aria-label={`قسمت ${toPersianNumber(index + 1)} از ${title}`}
            aria-pressed={index < numerator}
          >
            <span aria-hidden="true" />
          </button>
        ))}
      </div>
      <div className="fraction-panel__controls">
        <Stepper
          label="صورت"
          value={numerator}
          min={1}
          max={denominator}
          onChange={onNumeratorChange}
          compact
        />
        <Stepper
          label="مخرج"
          value={denominator}
          min={2}
          max={10}
          onChange={changeDenominator}
          compact
        />
      </div>
    </div>
  );
}

export function FractionCompareTool() {
  const [numeratorA, setNumeratorA] = useState(2);
  const [denominatorA, setDenominatorA] = useState(3);
  const [numeratorB, setNumeratorB] = useState(3);
  const [denominatorB, setDenominatorB] = useState(4);

  const valueA = numeratorA / denominatorA;
  const valueB = numeratorB / denominatorB;
  const sign = valueA > valueB ? ">" : valueA < valueB ? "<" : "=";
  const crossA = numeratorA * denominatorB;
  const crossB = numeratorB * denominatorA;

  return (
    <div className="tool-workbench fraction-compare-tool">
      <div className="tool-toolbar">
        <div>
          <span className="tool-caption">نتیجه مقایسه</span>
          <strong className="tool-big-value">{sign}</strong>
        </div>
        <ResetButton
          onClick={() => {
            setNumeratorA(2);
            setDenominatorA(3);
            setNumeratorB(3);
            setDenominatorB(4);
          }}
          label="شروع دوباره"
        />
      </div>

      <div className="compare-layout">
        <FractionPanel
          title="کسر اول"
          numerator={numeratorA}
          denominator={denominatorA}
          tone="violet"
          onNumeratorChange={setNumeratorA}
          onDenominatorChange={setDenominatorA}
        />
        <div className="compare-sign" aria-live="polite">
          {sign}
        </div>
        <FractionPanel
          title="کسر دوم"
          numerator={numeratorB}
          denominator={denominatorB}
          tone="blue"
          onNumeratorChange={setNumeratorB}
          onDenominatorChange={setDenominatorB}
        />
      </div>

      <div className="tool-equation-card">
        <span>مقایسه با ضرب متقاطع</span>
        <ToolEquation small>
          {toPersianNumber(numeratorA)} × {toPersianNumber(denominatorB)} ={" "}
          {toPersianNumber(crossA)}
        </ToolEquation>
        <ToolEquation small>
          {toPersianNumber(numeratorB)} × {toPersianNumber(denominatorA)} ={" "}
          {toPersianNumber(crossB)}
        </ToolEquation>
        <p className="tool-caption">
          {valueA === valueB
            ? "دو کسر با هم برابرند."
            : `کسر ${sign === ">" ? "اول" : "دوم"} بزرگ‌تر است.`}
        </p>
      </div>
    </div>
  );
}
