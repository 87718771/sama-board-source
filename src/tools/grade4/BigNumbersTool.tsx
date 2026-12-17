import { Minus, Plus } from "lucide-react";
import { useState } from "react";
import { toPersianNumber } from "../../data/grades";
import { formatNumber } from "../shared/math";
import { ResetButton, ToolEquation } from "../shared/ToolControls";

const placeLabels = [
  "صدگان هزار",
  "دهگان هزار",
  "یکان هزار",
  "صدگان",
  "دهگان",
  "یکان",
];

const initialDigits = [2, 4, 5, 6, 3, 1];

export function BigNumbersTool() {
  const [digits, setDigits] = useState(initialDigits);

  const value = digits.reduce((total, digit, index) => {
    const place = digits.length - 1 - index;
    return total + digit * 10 ** place;
  }, 0);

  const expandedTerms = digits
    .map((digit, index) => ({
      digit,
      value: digit * 10 ** (digits.length - 1 - index),
    }))
    .filter((term) => term.digit !== 0);

  const changeDigit = (index: number, delta: number) => {
    setDigits((current) =>
      current.map((digit, digitIndex) =>
        digitIndex === index ? (digit + delta + 10) % 10 : digit,
      ),
    );
  };

  return (
    <div className="tool-workbench big-numbers-tool">
      <div className="tool-toolbar">
        <div>
          <span className="tool-caption">عدد شش‌رقمی</span>
          <strong className="tool-big-value tool-big-value--long">{formatNumber(value)}</strong>
        </div>
        <ResetButton onClick={() => setDigits(initialDigits)} label="شروع دوباره" />
      </div>

      <div className="place-value-digits">
        {digits.map((digit, index) => (
          <div className="digit-column" key={placeLabels[index]}>
            <span className="digit-column__place">{placeLabels[index]}</span>
            <button
              type="button"
              className="digit-column__adjust"
              onClick={() => changeDigit(index, 1)}
              aria-label={`افزایش رقم ${placeLabels[index]}`}
            >
              <Plus size={14} aria-hidden="true" />
            </button>
            <strong className="digit-column__digit">{toPersianNumber(digit)}</strong>
            <button
              type="button"
              className="digit-column__adjust"
              onClick={() => changeDigit(index, -1)}
              aria-label={`کاهش رقم ${placeLabels[index]}`}
            >
              <Minus size={14} aria-hidden="true" />
            </button>
            <small>{formatNumber(digit * 10 ** (digits.length - 1 - index))}</small>
          </div>
        ))}
      </div>

      <div className="tool-equation-card">
        <span>شکل گسترده عدد</span>
        <div className="expanded-terms" dir="ltr">
          {expandedTerms.length === 0 ? (
            <span className="tool-equation">۰</span>
          ) : (
            expandedTerms.map((term, index) => (
              <span key={term.value}>
                {formatNumber(term.value)}
                {index < expandedTerms.length - 1 ? <b> + </b> : null}
              </span>
            ))
          )}
        </div>
        <ToolEquation small>
          = {formatNumber(value)}
        </ToolEquation>
        <p className="tool-caption">
          ارزش هر رقم را با جای آن در عدد مقایسه کن؛ جای رقم، ارزش آن را تغییر می‌دهد.
        </p>
      </div>
    </div>
  );
}
