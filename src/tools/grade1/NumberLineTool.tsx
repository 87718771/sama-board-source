import { ArrowLeft, ArrowRight } from "lucide-react";
import { useState } from "react";
import { toPersianNumber } from "../../data/grades";
import { numberWord } from "../shared/math";
import { ToolEquation } from "../shared/ToolControls";

const numbers = Array.from({ length: 21 }, (_, index) => index);

export function NumberLineTool() {
  const [selected, setSelected] = useState(7);
  const before = selected > 0 ? selected - 1 : null;
  const after = selected < 20 ? selected + 1 : null;
  const isEven = selected % 2 === 0;

  return (
    <div className="tool-workbench number-line-tool">
      <div className="tool-toolbar">
        <div>
          <span className="tool-caption">عدد انتخاب‌شده</span>
          <strong className="tool-big-value">{toPersianNumber(selected)}</strong>
        </div>
        <div className="tool-inline-actions">
          <button
            className="tool-icon-button"
            type="button"
            onClick={() => setSelected((value) => Math.max(0, value - 1))}
            disabled={selected === 0}
            aria-label="عدد قبلی"
          >
            <ArrowRight size={18} aria-hidden="true" />
          </button>
          <button
            className="tool-icon-button"
            type="button"
            onClick={() => setSelected((value) => Math.min(20, value + 1))}
            disabled={selected === 20}
            aria-label="عدد بعدی"
          >
            <ArrowLeft size={18} aria-hidden="true" />
          </button>
        </div>
      </div>

      <div className="number-line-scroll">
        <div className="number-line" dir="ltr">
          <div className="number-line__track" aria-hidden="true" />
          <div
            className="number-line__marker"
            style={{ left: `${(selected / 20) * 100}%` }}
            aria-hidden="true"
          >
            <span>{toPersianNumber(selected)}</span>
          </div>
          {numbers.map((number) => (
            <button
              key={number}
              type="button"
              className={`number-line__point ${number === selected ? "is-selected" : ""} ${number % 2 === 0 ? "is-even" : "is-odd"}`}
              style={{ left: `${(number / 20) * 100}%` }}
              onClick={() => setSelected(number)}
              aria-label={`عدد ${toPersianNumber(number)}`}
              aria-pressed={number === selected}
            >
              <span className="number-line__dot" aria-hidden="true" />
              <span className="number-line__label">{toPersianNumber(number)}</span>
            </button>
          ))}
        </div>
      </div>

      <div className="mini-stat-grid mini-stat-grid--four">
        <div className="mini-stat">
          <small>عدد</small>
          <strong>{toPersianNumber(selected)}</strong>
          <span>{numberWord(selected)}</span>
        </div>
        <div className="mini-stat">
          <small>عدد قبل</small>
          <strong>{before === null ? "—" : toPersianNumber(before)}</strong>
          <span>{before === null ? "شروع خط" : "یک قدم عقب‌تر"}</span>
        </div>
        <div className="mini-stat">
          <small>عدد بعد</small>
          <strong>{after === null ? "—" : toPersianNumber(after)}</strong>
          <span>{after === null ? "پایان خط" : "یک قدم جلوتر"}</span>
        </div>
        <div className={`mini-stat ${isEven ? "mini-stat--even" : "mini-stat--odd"}`}>
          <small>نوع عدد</small>
          <strong>{isEven ? "زوج" : "فرد"}</strong>
          <span>{isEven ? "دوتا دوتا کامل می‌شود" : "یک تا باقی می‌ماند"}</span>
        </div>
      </div>

      <div className="tool-equation-card">
        <span>مقایسه با عدد ۱۰</span>
        <ToolEquation small>
          ۱۰ {selected > 10 ? "<" : selected < 10 ? ">" : "="} {toPersianNumber(selected)}
        </ToolEquation>
        <p className="tool-caption">
          {selected > 10
            ? `عدد ${toPersianNumber(selected)} از ۱۰ بزرگ‌تر است.`
            : selected < 10
              ? `عدد ${toPersianNumber(selected)} از ۱۰ کوچک‌تر است.`
              : "عدد انتخاب‌شده با ۱۰ برابر است."}
        </p>
      </div>
    </div>
  );
}
