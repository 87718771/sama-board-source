import { Minus, Plus, RotateCcw } from "lucide-react";
import type { CSSProperties } from "react";
import { toPersianNumber } from "../../data/grades";

type StepperProps = {
  label: string;
  value: number;
  min: number;
  max: number;
  onChange: (value: number) => void;
  suffix?: string;
  compact?: boolean;
};

export function Stepper({
  label,
  value,
  min,
  max,
  onChange,
  suffix,
  compact = false,
}: StepperProps) {
  return (
    <div className={`stepper ${compact ? "stepper--compact" : ""}`}>
      <span className="stepper__label">{label}</span>
      <div className="stepper__controls">
        <button
          className="stepper__button"
          type="button"
          onClick={() => onChange(Math.max(min, value - 1))}
          disabled={value <= min}
          aria-label={`کاهش ${label}`}
        >
          <Minus size={16} strokeWidth={2.6} aria-hidden="true" />
        </button>
        <output className="stepper__value" aria-live="polite">
          {toPersianNumber(value)}
          {suffix ? <small>{suffix}</small> : null}
        </output>
        <button
          className="stepper__button"
          type="button"
          onClick={() => onChange(Math.min(max, value + 1))}
          disabled={value >= max}
          aria-label={`افزایش ${label}`}
        >
          <Plus size={16} strokeWidth={2.6} aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}

type RangeFieldProps = {
  label: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  onChange: (value: number) => void;
  displayValue?: string;
};

export function RangeField({
  label,
  value,
  min,
  max,
  step = 1,
  onChange,
  displayValue,
}: RangeFieldProps) {
  const progress = ((value - min) / (max - min)) * 100;
  const style = { "--range-progress": `${progress}%` } as CSSProperties;

  return (
    <label className="range-field">
      <span className="range-field__top">
        <span>{label}</span>
        <output>{displayValue ?? toPersianNumber(value)}</output>
      </span>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        style={style}
        onChange={(event) => onChange(Number(event.target.value))}
      />
    </label>
  );
}

export function ResetButton({ onClick, label = "شروع دوباره" }: { onClick: () => void; label?: string }) {
  return (
    <button className="tool-reset" type="button" onClick={onClick}>
      <RotateCcw size={15} strokeWidth={2.2} aria-hidden="true" />
      {label}
    </button>
  );
}

export function ToolEquation({ children, small = false }: { children: React.ReactNode; small?: boolean }) {
  return (
    <div className={`tool-equation ${small ? "tool-equation--small" : ""}`} dir="ltr">
      {children}
    </div>
  );
}
