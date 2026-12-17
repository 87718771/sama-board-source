import { useEffect, useRef, useState } from "react";
import { toPersianNumber } from "../../data/grades";
import { ResetButton, Stepper } from "../shared/ToolControls";

const colors = ["#ef866f", "#57ae8a", "#f4c95d", "#5a9fcf", "#9884d2", "#db86a2"];

export function ProbabilitySpinnerTool() {
  const [sectorCount, setSectorCount] = useState(4);
  const [rotation, setRotation] = useState(0);
  const [spinning, setSpinning] = useState(false);
  const [results, setResults] = useState<number[]>(Array(4).fill(0));
  const [lastResult, setLastResult] = useState<number | null>(null);
  const timeoutRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (timeoutRef.current) window.clearTimeout(timeoutRef.current);
    };
  }, []);

  const sectorAngle = 360 / sectorCount;
  const totalSpins = results.reduce((total, count) => total + count, 0);
  const gradient = colors
    .slice(0, sectorCount)
    .map(
      (color, index) =>
        `${color} ${index * sectorAngle}deg ${(index + 1) * sectorAngle}deg`,
    )
    .join(", ");

  const changeSectorCount = (value: number) => {
    if (spinning) return;
    setSectorCount(value);
    setResults(Array(value).fill(0));
    setLastResult(null);
    setRotation(0);
  };

  const spin = () => {
    if (spinning) return;
    const selected = Math.floor(Math.random() * sectorCount);
    const center = (selected + 0.5) * sectorAngle;
    const turns = 4 + Math.floor(Math.random() * 3);
    setSpinning(true);
    setLastResult(null);
    setRotation((current) => current + turns * 360 + (360 - center));

    timeoutRef.current = window.setTimeout(() => {
      setResults((current) => {
        const next = [...current];
        next[selected] += 1;
        return next;
      });
      setLastResult(selected);
      setSpinning(false);
    }, 1150);
  };

  const reset = () => {
    if (spinning) return;
    setResults(Array(sectorCount).fill(0));
    setLastResult(null);
    setRotation(0);
  };

  const probability = 100 / sectorCount;

  return (
    <div className="tool-workbench probability-tool">
      <div className="tool-toolbar">
        <div>
          <span className="tool-caption">تعداد بخش‌ها</span>
          <strong className="tool-big-value">{toPersianNumber(sectorCount)}</strong>
        </div>
        <ResetButton onClick={reset} label="پاک کردن نتیجه‌ها" />
      </div>

      <div className="probability-layout">
        <div className="spinner-column">
          <div className="wheel-wrap">
            <span className="wheel-pointer" aria-hidden="true" />
            <div
              className="probability-wheel"
              style={{
                background: `conic-gradient(${gradient})`,
                transform: `rotate(${rotation}deg)`,
              }}
              role="img"
              aria-label={`گردونه با ${toPersianNumber(sectorCount)} بخش مساوی`}
            >
              <span className="probability-wheel__hub">
                {lastResult === null ? "؟" : toPersianNumber(lastResult + 1)}
              </span>
            </div>
          </div>
          <button
            className="button button--primary spinner-button"
            type="button"
            onClick={spin}
            disabled={spinning}
          >
            {spinning ? "گردونه می‌چرخد..." : "چرخاندن گردونه"}
          </button>
          <div className="spinner-status" aria-live="polite">
            {lastResult === null
              ? "گردونه را بچرخان و نتیجه را ببین."
              : `نتیجه این چرخش: بخش ${toPersianNumber(lastResult + 1)}`}
          </div>
        </div>

        <div className="probability-panel">
          <div className="probability-panel__head">
            <span>احتمال نظری هر بخش</span>
            <strong>{toPersianNumber(probability.toFixed(1))}٪</strong>
          </div>
          <div className="probability-panel__fraction" dir="ltr">
            ۱ / {toPersianNumber(sectorCount)}
          </div>

          <div className="tally-list">
            {results.map((count, index) => (
              <div className="tally-row" key={index}>
                <span
                  className="tally-row__dot"
                  style={{ backgroundColor: colors[index] }}
                  aria-hidden="true"
                />
                <span className="tally-row__label">بخش {toPersianNumber(index + 1)}</span>
                <span className="tally-row__bar">
                  <i
                    style={{
                      width: totalSpins ? `${(count / totalSpins) * 100}%` : "0%",
                      backgroundColor: colors[index],
                    }}
                  />
                </span>
                <strong>{toPersianNumber(count)}</strong>
              </div>
            ))}
          </div>

          <p className="tool-caption">
            تعداد کل چرخش‌ها: {toPersianNumber(totalSpins)}
          </p>
        </div>
      </div>

      <Stepper
        label="بخش‌های گردونه"
        value={sectorCount}
        min={2}
        max={6}
        onChange={changeSectorCount}
      />

      <div className="tool-equation-card">
        <span>احتمال با کسر</span>
        <div className="probability-fraction-note">
          تعداد بخش‌های دلخواه از کل بخش‌ها
        </div>
      </div>
    </div>
  );
}
