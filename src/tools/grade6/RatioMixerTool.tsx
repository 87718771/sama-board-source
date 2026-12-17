import { useState } from "react";
import { toPersianNumber } from "../../data/grades";
import { simplifyRatio } from "../shared/math";
import { ResetButton, Stepper } from "../shared/ToolControls";

export function RatioMixerTool() {
  const [juice, setJuice] = useState(2);
  const [water, setWater] = useState(3);
  const [simpleJuice, simpleWater] = simplifyRatio(juice, water);
  const total = juice + water;

  return (
    <div className="tool-workbench ratio-tool">
      <div className="tool-toolbar">
        <div>
          <span className="tool-caption">نسبت آبمیوه به آب</span>
          <strong className="ratio-display" dir="ltr">
            {toPersianNumber(juice)} : {toPersianNumber(water)}
          </strong>
        </div>
        <ResetButton
          onClick={() => {
            setJuice(2);
            setWater(3);
          }}
          label="شروع دوباره"
        />
      </div>

      <div className="ratio-layout">
        <div className="mix-jars">
          <div className="mix-jar-group">
            <div className="mix-jar mix-jar--juice">
              <span className="mix-jar__liquid" style={{ height: `${juice * 10}%` }} />
              <span className="mix-jar__shine" aria-hidden="true" />
            </div>
            <strong>{toPersianNumber(juice)}</strong>
            <span>لیوان آبمیوه</span>
          </div>
          <span className="ratio-plus" aria-hidden="true">
            +
          </span>
          <div className="mix-jar-group">
            <div className="mix-jar mix-jar--water">
              <span className="mix-jar__liquid" style={{ height: `${water * 10}%` }} />
              <span className="mix-jar__shine" aria-hidden="true" />
            </div>
            <strong>{toPersianNumber(water)}</strong>
            <span>لیوان آب</span>
          </div>
        </div>

        <div className="ratio-summary">
          <div className="ratio-summary__main">
            <small>نسبت ساده‌شده</small>
            <strong dir="ltr">
              {toPersianNumber(simpleJuice)} : {toPersianNumber(simpleWater)}
            </strong>
          </div>
          <div className="mini-stat">
            <small>مقدار کل</small>
            <strong>{toPersianNumber(total)}</strong>
            <span>لیوان مخلوط</span>
          </div>
          <p>
            به ازای هر {toPersianNumber(simpleJuice)} لیوان آبمیوه،{" "}
            {toPersianNumber(simpleWater)} لیوان آب لازم است.
          </p>
        </div>
      </div>

      <div className="tool-split">
        <Stepper label="آبمیوه" value={juice} min={1} max={10} onChange={setJuice} />
        <Stepper label="آب" value={water} min={1} max={10} onChange={setWater} />
      </div>

      <div className="tool-equation-card">
        <span>خواندن نسبت</span>
        <strong className="tool-reading" dir="ltr">
          {toPersianNumber(juice)} : {toPersianNumber(water)} ={" "}
          {toPersianNumber(simpleJuice)} : {toPersianNumber(simpleWater)}
        </strong>
        <p className="tool-caption">
          نسبت {toPersianNumber(juice)} به {toPersianNumber(water)} با تقسیم هر دو عدد بر
          بزرگ‌ترین مقسوم‌علیه مشترک ساده شده است.
        </p>
      </div>
    </div>
  );
}
