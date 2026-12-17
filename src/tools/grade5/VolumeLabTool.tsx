import { useState } from "react";
import { toPersianNumber } from "../../data/grades";
import { ResetButton, Stepper, ToolEquation } from "../shared/ToolControls";

export function VolumeLabTool() {
  const [length, setLength] = useState(4);
  const [width, setWidth] = useState(3);
  const [height, setHeight] = useState(2);
  const volume = length * width * height;
  const surfaceArea = 2 * (length * width + length * height + width * height);

  const frontWidth = 120 + (length - 1) * 15;
  const frontHeight = 65 + (height - 1) * 16;
  const depth = 27 + (width - 1) * 9;
  const x = 58;
  const bottom = 190;
  const y = bottom - frontHeight;
  const dx = depth * 0.72;
  const dy = depth * 0.58;
  const frontTopRight = [x + frontWidth, y];
  const frontBottomLeft = [x, bottom];
  const frontBottomRight = [x + frontWidth, bottom];
  const backTopLeft = [x + dx, y - dy];
  const backTopRight = [x + frontWidth + dx, y - dy];
  const backBottomRight = [x + frontWidth + dx, bottom - dy];

  return (
    <div className="tool-workbench volume-tool">
      <div className="tool-toolbar">
        <div>
          <span className="tool-caption">حجم</span>
          <strong className="tool-big-value">
            {toPersianNumber(volume)} <small>واحد مکعب</small>
          </strong>
        </div>
        <ResetButton
          onClick={() => {
            setLength(4);
            setWidth(3);
            setHeight(2);
          }}
          label="شروع دوباره"
        />
      </div>

      <div className="volume-layout">
        <div className="volume-figure">
          <svg viewBox="0 0 350 235" role="img" aria-label={`مکعب مستطیل با حجم ${toPersianNumber(volume)} واحد مکعب`}>
            <polygon
              className="cuboid-top"
              points={`${x},${y} ${frontTopRight[0]},${frontTopRight[1]} ${backTopRight[0]},${backTopRight[1]} ${backTopLeft[0]},${backTopLeft[1]}`}
            />
            <polygon
              className="cuboid-side"
              points={`${frontTopRight[0]},${frontTopRight[1]} ${backTopRight[0]},${backTopRight[1]} ${backBottomRight[0]},${backBottomRight[1]} ${frontBottomRight[0]},${frontBottomRight[1]}`}
            />
            <rect
              className="cuboid-front"
              x={x}
              y={y}
              width={frontWidth}
              height={frontHeight}
              rx="5"
            />
            <text className="cuboid-label" x={x + frontWidth / 2} y={bottom + 25} textAnchor="middle">
              طول {toPersianNumber(length)}
            </text>
            <text
              className="cuboid-label"
              x={x - 25}
              y={y + frontHeight / 2}
              textAnchor="middle"
              transform={`rotate(-90 ${x - 25} ${y + frontHeight / 2})`}
            >
              ارتفاع {toPersianNumber(height)}
            </text>
            <text
              className="cuboid-label cuboid-label--depth"
              x={x + frontWidth + dx / 2}
              y={y - dy / 2 - 8}
              textAnchor="middle"
            >
              عرض {toPersianNumber(width)}
            </text>
            <text className="cuboid-value" x={x + frontWidth / 2} y={y + frontHeight / 2 + 8} textAnchor="middle">
              {toPersianNumber(volume)}
            </text>
          </svg>
        </div>

        <div className="volume-stats">
          <div className="mini-stat mini-stat--highlight">
            <small>حجم</small>
            <strong>{toPersianNumber(volume)}</strong>
            <span>واحد مکعب</span>
          </div>
          <div className="mini-stat">
            <small>مساحت سطح</small>
            <strong>{toPersianNumber(surfaceArea)}</strong>
            <span>واحد مربع</span>
          </div>
        </div>
      </div>

      <div className="tool-split tool-split--three">
        <Stepper label="طول" value={length} min={1} max={6} onChange={setLength} />
        <Stepper label="عرض" value={width} min={1} max={6} onChange={setWidth} />
        <Stepper label="ارتفاع" value={height} min={1} max={6} onChange={setHeight} />
      </div>

      <div className="tool-equation-card">
        <span>محاسبه حجم</span>
        <ToolEquation small>
          {toPersianNumber(length)} × {toPersianNumber(width)} × {toPersianNumber(height)} ={" "}
          {toPersianNumber(volume)}
        </ToolEquation>
        <p className="tool-caption">
          مساحت سطح این مکعب‌مستطیل {toPersianNumber(surfaceArea)} واحد مربع است.
        </p>
      </div>
    </div>
  );
}
