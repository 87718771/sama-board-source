import { useEffect, useState } from "react";
import { calculateFraction, parseFractionInteger, type FractionOperation } from "../lib/fractionMath";

const fa = (value: number) => value.toLocaleString("fa-IR", { useGrouping: false });

export function FractionOperationsInstrument() {
  const [compact, setCompact] = useState(() => typeof window !== "undefined" && window.innerWidth < 1180);
  const [expanded, setExpanded] = useState(() => typeof window === "undefined" || window.innerWidth >= 1180);
  const [operation, setOperation] = useState<FractionOperation>("add");
  const [left, setLeft] = useState({ numerator: "1", denominator: "2" });
  const [right, setRight] = useState({ numerator: "1", denominator: "3" });
  const leftNumerator = parseFractionInteger(left.numerator);
  const leftDenominator = parseFractionInteger(left.denominator);
  const rightNumerator = parseFractionInteger(right.numerator);
  const rightDenominator = parseFractionInteger(right.denominator);
  const operandsValid = leftNumerator !== null && leftDenominator !== null && leftDenominator > 0 && rightNumerator !== null && rightDenominator !== null && rightDenominator > 0;
  const result = operandsValid ? calculateFraction(leftNumerator, leftDenominator, rightNumerator, rightDenominator, operation) : null;
  const resultLabel = !operandsValid ? "صورت و مخرج معتبر وارد کنید" : result === null ? "تقسیم بر صفر تعریف نشده است" : "پاسخ ساده‌شده";
  useEffect(() => {
    const media = window.matchMedia("(max-width: 1179px)");
    const update = () => {
      setCompact(media.matches);
      setExpanded(!media.matches);
    };
    update();
    media.addEventListener("change", update);
    return () => media.removeEventListener("change", update);
  }, []);

  return <section className={`fraction-operation fraction-calculator ${expanded ? "" : "is-collapsed"} ${compact && expanded ? "is-compact-expanded" : ""}`} data-instrument-no-drag role="region" aria-label="محاسبات کسرها" dir="rtl">
    <div className="fraction-operation__header"><h3 className="fraction-operation__title">جمع، تفریق، ضرب و تقسیم کسرها</h3><button type="button" className="fraction-operation__toggle" aria-expanded={expanded} onClick={() => setExpanded((value) => !value)}>{expanded ? "جمع‌کردن" : "نمایش محاسبات"}</button></div>
    {expanded && <div className="fraction-operation__body">
      <div className="fraction-operation__operand">
        <label>صورت کسر اول<input aria-label="صورت کسر اول" type="text" inputMode="numeric" value={left.numerator} onChange={(event) => setLeft((current) => ({ ...current, numerator: event.target.value }))} /></label>
        <i className="fraction-operation__divider" aria-hidden="true" />
        <label>مخرج کسر اول<input aria-label="مخرج کسر اول" type="text" inputMode="numeric" value={left.denominator} onChange={(event) => setLeft((current) => ({ ...current, denominator: event.target.value }))} /></label>
      </div>
      <select className="fraction-operation__sign" aria-label="عملیات کسر" value={operation} onChange={(event) => setOperation(event.target.value as FractionOperation)}>
        <option value="add">+ جمع</option><option value="subtract">− تفریق</option><option value="multiply">× ضرب</option><option value="divide">÷ تقسیم</option>
      </select>
      <div className="fraction-operation__operand">
        <label>صورت کسر دوم<input aria-label="صورت کسر دوم" type="text" inputMode="numeric" value={right.numerator} onChange={(event) => setRight((current) => ({ ...current, numerator: event.target.value }))} /></label>
        <i className="fraction-operation__divider" aria-hidden="true" />
        <label>مخرج کسر دوم<input aria-label="مخرج کسر دوم" type="text" inputMode="numeric" value={right.denominator} onChange={(event) => setRight((current) => ({ ...current, denominator: event.target.value }))} /></label>
      </div>
      <div className={`fraction-operation__answer ${result ? "" : "is-invalid"}`} role="status" aria-live="polite">
        <span>{resultLabel}</span>
        <output>{result ? result.denominator === 1 ? fa(result.numerator) : `${fa(result.numerator)} / ${fa(result.denominator)}` : "—"}</output>
      </div>
    </div>}
  </section>;
}
