import { CircleDot, Lightbulb, Rows3 } from "lucide-react";
import { useMemo, useState } from "react";
import { toPersianNumber } from "../../data/grades";
import { ResetButton, Stepper } from "./ToolControls";

const placeLabels = ["هزارگان", "صدگان", "دهگان", "یکان"];
const placeValues = [1000, 100, 10, 1];

export function AbacusTool() {
  const [rodCount, setRodCount] = useState(4);
  const [counts, setCounts] = useState([0, 0, 0, 0]);

  const visibleLabels = placeLabels.slice(4 - rodCount);
  const visibleValues = placeValues.slice(4 - rodCount);
  const visibleCounts = counts.slice(4 - rodCount);
  const total = useMemo(
    () => visibleCounts.reduce((sum, count, index) => sum + count * visibleValues[index], 0),
    [visibleCounts, visibleValues],
  );

  const updateCount = (index: number, bead: number) => {
    setCounts((current) => {
      const next = [...current];
      const actualIndex = 4 - rodCount + index;
      next[actualIndex] = next[actualIndex] === bead + 1 ? bead : bead + 1;
      return next;
    });
  };

  const reset = () => setCounts([0, 0, 0, 0]);

  return (
    <div className="tool-workbench abacus-workbench">
      <div className="tool-toolbar">
        <div>
          <strong>چرتکه آموزشی</strong>
          <span className="toolbar-caption">روی مهره‌ها بزن و عدد را در جدول ارزش مکانی ببین.</span>
        </div>
        <ResetButton onClick={reset} />
      </div>

      <div className="abacus-controls">
        <Stepper label="تعداد میله" value={rodCount} min={2} max={4} onChange={(value) => { setRodCount(value); reset(); }} suffix="میله" compact />
        <div className="abacus-total" aria-live="polite"><span>عدد ساخته‌شده</span><strong>{toPersianNumber(total)}</strong></div>
      </div>

      <div className="abacus-board" aria-label="چرتکه تعاملی">
        <div className="abacus-topbar"><Rows3 size={18} /><span>هر مهره یک واحد از مرتبه خودش است</span></div>
        <div className="abacus-rods">
          {visibleLabels.map((label, rowIndex) => {
            const count = visibleCounts[rowIndex];
            return (
              <div className="abacus-rod" key={label}>
                <div className="abacus-rod__label"><b>{label}</b><small>{toPersianNumber(visibleValues[rowIndex])}</small></div>
                <div className="abacus-rod__track">
                  <span className="abacus-rod__wire" aria-hidden="true" />
                  <div className="abacus-beads">
                    {Array.from({ length: 10 }, (_, beadIndex) => {
                      const active = beadIndex < count;
                      return (
                        <button
                          className={`abacus-bead ${active ? "is-active" : ""}`}
                          key={beadIndex}
                          type="button"
                          onClick={() => updateCount(rowIndex, beadIndex)}
                          aria-label={`${label}، مهره ${toPersianNumber(beadIndex + 1)}`}
                          aria-pressed={active}
                        ><CircleDot size={19} strokeWidth={active ? 2.8 : 1.8} /></button>
                      );
                    })}
                  </div>
                </div>
                <output className="abacus-digit" aria-label={`رقم ${label}`}>{toPersianNumber(count)}</output>
              </div>
            );
          })}
        </div>
        <div className="abacus-place-summary" aria-live="polite">
          {visibleLabels.map((label, index) => <span key={label}><b>{label}</b><strong>{toPersianNumber(visibleCounts[index])}</strong></span>)}
        </div>
      </div>

      <p className="tool-hint"><Lightbulb size={16} /> با کلیک روی مهره فعال، آن را به حالت قبل برمی‌گردانی؛ هر میله از صفر تا ۹ را نشان می‌دهد.</p>
    </div>
  );
}
