import { Circle, Square, Star, Triangle, type LucideIcon } from "lucide-react";
import { useState } from "react";
import { toPersianNumber } from "../../data/grades";

type ShapeId = "circle" | "star" | "triangle" | "square";

const shapes: Record<
  ShapeId,
  { label: string; icon: LucideIcon; color: string; soft: string }
> = {
  circle: { label: "دایره", icon: Circle, color: "#c85e49", soft: "#ffe8df" },
  star: { label: "ستاره", icon: Star, color: "#8d6508", soft: "#fff2c8" },
  triangle: { label: "مثلث", icon: Triangle, color: "#2f8068", soft: "#e2f5e9" },
  square: { label: "مربع", icon: Square, color: "#4a7fa7", soft: "#e4f2fc" },
};

type Pattern = {
  sequence: ShapeId[];
  answer: ShapeId;
  options: ShapeId[];
};

const patterns: Pattern[] = [
  {
    sequence: ["circle", "star", "circle", "star", "circle"],
    answer: "star",
    options: ["star", "triangle", "circle"],
  },
  {
    sequence: ["triangle", "triangle", "square", "triangle", "triangle"],
    answer: "square",
    options: ["square", "circle", "star"],
  },
  {
    sequence: ["star", "circle", "triangle", "star", "circle"],
    answer: "triangle",
    options: ["circle", "triangle", "square"],
  },
  {
    sequence: ["square", "circle", "circle", "square", "circle"],
    answer: "circle",
    options: ["star", "square", "circle"],
  },
  {
    sequence: ["star", "square", "star", "square", "star"],
    answer: "square",
    options: ["square", "triangle", "star"],
  },
];

function ShapeGlyph({ shape, size = 30 }: { shape: ShapeId; size?: number }) {
  const Icon = shapes[shape].icon;
  return <Icon size={size} strokeWidth={1.9} aria-hidden="true" />;
}

export function PatternTool() {
  const [patternIndex, setPatternIndex] = useState(0);
  const [selected, setSelected] = useState<ShapeId | null>(null);
  const [score, setScore] = useState(0);
  const pattern = patterns[patternIndex];
  const correct = selected === pattern.answer;

  const nextPattern = () => {
    setPatternIndex((index) => (index + 1) % patterns.length);
    setSelected(null);
  };

  return (
    <div className="tool-workbench pattern-tool">
      <div className="tool-toolbar">
        <div>
          <span className="tool-caption">الگوی شماره</span>
          <strong className="tool-big-value">{toPersianNumber(patternIndex + 1)}</strong>
        </div>
        <div className="score-chip">
          <Star size={15} fill="currentColor" aria-hidden="true" />
          <span>امتیاز: {toPersianNumber(score)}</span>
        </div>
      </div>

      <div className="pattern-sequence" aria-label="دنباله شکل‌ها">
        {pattern.sequence.map((shape, index) => (
          <div
            key={`${shape}-${index}`}
            className="pattern-tile"
            style={{ "--shape-color": shapes[shape].color, "--shape-soft": shapes[shape].soft } as React.CSSProperties}
          >
            <ShapeGlyph shape={shape} />
            <span>{shapes[shape].label}</span>
          </div>
        ))}
        <div
          className={`pattern-tile pattern-tile--question ${correct ? "is-correct" : ""}`}
          style={
            correct
              ? ({
                  "--shape-color": shapes[pattern.answer].color,
                  "--shape-soft": shapes[pattern.answer].soft,
                } as React.CSSProperties)
              : undefined
          }
        >
          {correct ? <ShapeGlyph shape={pattern.answer} /> : <span className="pattern-question">؟</span>}
          <span>{correct ? shapes[pattern.answer].label : "شکل بعدی"}</span>
        </div>
      </div>

      <div className="pattern-options" role="group" aria-label="گزینه‌های شکل بعدی">
        {pattern.options.map((shape) => {
          const isSelected = selected === shape;
          return (
            <button
              key={shape}
              type="button"
              className={`pattern-option ${isSelected ? "is-selected" : ""}`}
              style={{ "--shape-color": shapes[shape].color, "--shape-soft": shapes[shape].soft } as React.CSSProperties}
              onClick={() => {
                setSelected(shape);
                if (shape === pattern.answer) {
                  setScore((value) => value + 1);
                }
              }}
            >
              <ShapeGlyph shape={shape} size={26} />
              <span>{shapes[shape].label}</span>
            </button>
          );
        })}
      </div>

      <div
        className={`feedback-box ${selected ? (correct ? "is-success" : "is-retry") : ""}`}
        aria-live="polite"
      >
        {!selected
          ? "یکی از شکل‌ها را انتخاب کن تا الگو کامل شود."
          : correct
            ? "آفرین! شکل بعدی را درست پیدا کردی."
            : "یک بار دیگر به ترتیب شکل‌ها نگاه کن؛ هنوز جای امتحان دوباره هست."}
      </div>

      <div className="tool-footer-actions">
        <button className="button button--soft tool-next-button" type="button" onClick={nextPattern}>
          الگوی تازه
        </button>
        <span className="tool-caption">
          {toPersianNumber(patternIndex + 1)} از {toPersianNumber(patterns.length)} الگو
        </span>
      </div>
    </div>
  );
}
