import { Fragment, useState } from "react";
import { toPersianNumber } from "../../data/grades";
import { ResetButton, ToolEquation } from "../shared/ToolControls";

const numbers = Array.from({ length: 10 }, (_, index) => index + 1);

export function MultiplicationGridTool() {
  const [row, setRow] = useState(4);
  const [column, setColumn] = useState(3);
  const product = row * column;

  return (
    <div className="tool-workbench multiplication-tool">
      <div className="tool-toolbar">
        <div>
          <span className="tool-caption">حاصل ضرب</span>
          <strong className="tool-big-value">{toPersianNumber(product)}</strong>
        </div>
        <ResetButton
          onClick={() => {
            setRow(4);
            setColumn(3);
          }}
          label="انتخاب تازه"
        />
      </div>

      <div className="tool-equation-card tool-equation-card--accent">
        <span>ضرب سطر و ستون</span>
        <ToolEquation>
          {toPersianNumber(row)} × {toPersianNumber(column)} = {toPersianNumber(product)}
        </ToolEquation>
      </div>

      <div className="multiplication-grid-scroll">
        <div className="multiplication-grid" dir="ltr" role="grid" aria-label="جدول ضرب یک تا ده">
          <div className="multiplication-grid__corner" aria-hidden="true">
            ×
          </div>
          {numbers.map((number) => (
            <div
              className={`multiplication-grid__header ${column === number ? "is-active" : ""}`}
              key={`column-${number}`}
              role="columnheader"
            >
              {toPersianNumber(number)}
            </div>
          ))}
          {numbers.map((rowNumber) => (
            <Fragment key={`row-${rowNumber}`}>
              <div
                className={`multiplication-grid__header multiplication-grid__header--row ${row === rowNumber ? "is-active" : ""}`}
                role="rowheader"
              >
                {toPersianNumber(rowNumber)}
              </div>
              {numbers.map((columnNumber) => {
                const selected = row === rowNumber && column === columnNumber;
                return (
                  <button
                    key={`${rowNumber}-${columnNumber}`}
                    type="button"
                    className={`multiplication-grid__cell ${selected ? "is-selected" : ""}`}
                    onClick={() => {
                      setRow(rowNumber);
                      setColumn(columnNumber);
                    }}
                    role="gridcell"
                    aria-label={`${toPersianNumber(rowNumber)} ضرب در ${toPersianNumber(columnNumber)}`}
                    aria-selected={selected}
                  >
                    {toPersianNumber(rowNumber * columnNumber)}
                  </button>
                );
              })}
            </Fragment>
          ))}
        </div>
      </div>

      <div className="array-visual">
        <div className="array-visual__head">
          <span>آرایه ضرب</span>
          <strong>
            {toPersianNumber(row)} ردیف × {toPersianNumber(column)} ستون
          </strong>
        </div>
        <div
          className="dot-array"
          style={{ gridTemplateColumns: `repeat(${column}, 1fr)` }}
          aria-label={`${toPersianNumber(product)} نقطه در ${toPersianNumber(row)} ردیف و ${toPersianNumber(column)} ستون`}
        >
          {Array.from({ length: product }, (_, index) => (
            <span key={index} aria-hidden="true" />
          ))}
        </div>
      </div>
    </div>
  );
}
