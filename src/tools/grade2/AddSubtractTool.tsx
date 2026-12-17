import { useState } from "react";
import { toPersianNumber } from "../../data/grades";
import { ResetButton, Stepper, ToolEquation } from "../shared/ToolControls";

type Operation = "add" | "subtract";

export function AddSubtractTool() {
  const [first, setFirst] = useState(8);
  const [second, setSecond] = useState(5);
  const [operation, setOperation] = useState<Operation>("add");

  const effectiveSecond = operation === "subtract" ? Math.min(second, first) : second;
  const result = operation === "add" ? first + effectiveSecond : first - effectiveSecond;

  const changeOperation = (next: Operation) => {
    setOperation(next);
    if (next === "subtract" && second > first) {
      setSecond(first);
    }
  };

  const changeFirst = (value: number) => {
    setFirst(value);
    if (operation === "subtract" && second > value) {
      setSecond(value);
    }
  };

  return (
    <div className="tool-workbench add-subtract-tool">
      <div className="tool-toolbar">
        <div>
          <span className="tool-caption">حاصل</span>
          <strong className="tool-big-value">{toPersianNumber(result)}</strong>
        </div>
        <ResetButton
          onClick={() => {
            setFirst(8);
            setSecond(5);
            setOperation("add");
          }}
          label="شروع دوباره"
        />
      </div>

      <div className="operation-toggle" role="group" aria-label="نوع عملیات">
        <button
          type="button"
          className={operation === "add" ? "is-active" : ""}
          onClick={() => changeOperation("add")}
          aria-pressed={operation === "add"}
        >
          جمع
        </button>
        <button
          type="button"
          className={operation === "subtract" ? "is-active" : ""}
          onClick={() => changeOperation("subtract")}
          aria-pressed={operation === "subtract"}
        >
          تفریق
        </button>
      </div>

      <div className="counter-groups">
        <div className="counter-group">
          <div className="counter-group__head">
            <span>عدد اول</span>
            <strong>{toPersianNumber(first)}</strong>
          </div>
          <div className="counter-dots">
            {Array.from({ length: first }, (_, index) => {
              const removed =
                operation === "subtract" && index >= Math.max(0, first - effectiveSecond);
              return (
                <span
                  key={index}
                  className={`counter-dot counter-dot--coral ${removed ? "is-removed" : ""}`}
                  aria-hidden="true"
                />
              );
            })}
          </div>
        </div>

        <div className="counter-group">
          <div className="counter-group__head">
            <span>{operation === "add" ? "عدد دوم" : "کم می‌شود"}</span>
            <strong>{toPersianNumber(effectiveSecond)}</strong>
          </div>
          <div className="counter-dots">
            {Array.from({ length: effectiveSecond }, (_, index) => (
              <span
                key={index}
                className={`counter-dot ${operation === "add" ? "counter-dot--mint" : "counter-dot--removed"}`}
                aria-hidden="true"
              />
            ))}
          </div>
        </div>
      </div>

      <div className="tool-split">
        <Stepper label="عدد اول" value={first} min={0} max={20} onChange={changeFirst} />
        <Stepper
          label="عدد دوم"
          value={effectiveSecond}
          min={0}
          max={operation === "subtract" ? first : 20}
          onChange={setSecond}
        />
      </div>

      <div className="tool-equation-card">
        <span>نوشتن عددی</span>
        <ToolEquation>
          {toPersianNumber(first)} {operation === "add" ? "+" : "−"}{" "}
          {toPersianNumber(effectiveSecond)} = {toPersianNumber(result)}
        </ToolEquation>
        <p className="tool-caption">
          {operation === "add"
            ? `${toPersianNumber(first)} و ${toPersianNumber(effectiveSecond)} کنار هم، ${toPersianNumber(result)} تا می‌شوند.`
            : `از ${toPersianNumber(first)} تا، ${toPersianNumber(effectiveSecond)} تا کم کردیم و ${toPersianNumber(result)} تا ماند.`}
        </p>
      </div>
    </div>
  );
}
