import { useState } from "react";
import { Dices, Pause, Play, Plus } from "lucide-react";
import { InteractiveClock, type ClockTime, timeToLabel, timeToReading } from "./InteractiveClock";

type Props = {
  time: ClockTime;
  onChange: (time: ClockTime) => void;
  showHands: boolean;
  showDigital: boolean;
  showHandles: boolean;
  faceSize: number;
  onToggle: (patch: { clockShowHands?: boolean; clockShowDigital?: boolean; clockMinuteStep?: 1 | 5; clockRunning?: boolean; clockFaceSize?: number; clockShowHandles?: boolean }) => void;
  minuteStep: 1 | 5;
  running: boolean;
  hourColor?: string;
  minuteColor?: string;
};

const fa = (value: number) => value.toLocaleString("fa-IR", { useGrouping: false });
const clamp = (value: number, min: number, max: number) => Math.max(min, Math.min(max, Number.isFinite(value) ? value : min));
const MIN_FACE_SIZE = 120;
const FACE_SIZE_STEP = 40;
const quarterPresets = [
  { minute: 0, label: "۰۰ · کامل", description: "دقیقه‌شمار روی ۱۲؛ ساعت کامل" },
  { minute: 15, label: "۱۵ · ربع‌گذشته", description: "دقیقه‌شمار روی ۳؛ یک ربع گذشته" },
  { minute: 30, label: "۳۰ · نیم", description: "دقیقه‌شمار روی ۶؛ نیم‌ساعت" },
  { minute: 45, label: "۴۵ · ربع‌مانده", description: "دقیقه‌شمار روی ۹؛ یک ربع به ساعت بعد" },
];

const maxFaceSize = () => typeof window === "undefined" ? 420 : Math.max(MIN_FACE_SIZE, Math.min(420, window.innerWidth - 64));

export function BoardClock({ time, onChange, showHands, showDigital, showHandles, faceSize, onToggle, minuteStep, running, hourColor, minuteColor }: Props) {
  const [settingsOpen, setSettingsOpen] = useState(false);
  const setPart = (part: "hour" | "minute" | "second", raw: string) => {
    const value = Number(raw);
    if (!Number.isFinite(value) || raw === "") return;
    onChange({ ...time, [part]: clamp(Math.floor(value), part === "hour" ? 1 : 0, part === "hour" ? 12 : 59) });
  };
  const setPreset = (minute: number) => onChange({ hour: time.hour, minute, second: 0 });
  const advance = (minutes: number) => {
    const total = ((time.hour % 12) * 60 + time.minute + minutes) % 720;
    onChange({ hour: Math.floor(total / 60) || 12, minute: total % 60, second: 0 });
  };
  const resizeFace = (amount: number) => onToggle({ clockFaceSize: clamp(faceSize + amount, MIN_FACE_SIZE, maxFaceSize()) });
  const randomize = () => {
    onChange({ hour: 1 + Math.floor(Math.random() * 12), minute: Math.floor(Math.random() * 12) * 5, second: 0 });
    onToggle({ clockShowDigital: false, clockRunning: false });
  };

  return <div className="instrument-clock-board">
    <InteractiveClock time={time} onChange={onChange} showHands={showHands} showDigital={showDigital} minuteStep={minuteStep} hourColor={hourColor} minuteColor={minuteColor} size="board" faceSize={faceSize} label={`ساعت آموزشی ${timeToLabel(time)}`} />
    <div className="instrument-clock-board__toolbar" data-export-ignore>
      <div className="instrument-clock-board__size" role="group" aria-label="اندازهٔ ساعت" dir="ltr">
        <button type="button" aria-label="کوچک‌کردن ساعت" title="کوچک‌تر" disabled={faceSize <= MIN_FACE_SIZE} onClick={() => resizeFace(-FACE_SIZE_STEP)}>− کوچک‌تر</button>
        <output aria-live="polite" aria-label="اندازهٔ ساعت به پیکسل">{fa(faceSize)} پیکسل</output>
        <button type="button" aria-label="بزرگ‌کردن ساعت" title="بزرگ‌تر" disabled={faceSize >= maxFaceSize()} onClick={() => resizeFace(FACE_SIZE_STEP)}>بزرگ‌تر +</button>
      </div>
      <div className="instrument-clock-board__toolbar-actions" role="group" aria-label="نمایش ساعت">
        <button type="button" aria-pressed={showHands} onClick={() => onToggle({ clockShowHands: !showHands })}>{showHands ? "پنهان‌کردن عقربه‌ها" : "نمایش عقربه‌ها"}</button>
        <button type="button" aria-expanded={settingsOpen} onClick={() => setSettingsOpen((open) => !open)}>{settingsOpen ? "پنهان‌کردن تنظیمات" : "نمایش تنظیمات ساعت"}</button>
        <button type="button" aria-pressed={showHandles} onClick={() => onToggle({ clockShowHandles: !showHandles })}>{showHandles ? "پنهان‌کردن دستگیره‌ها" : "نمایش دستگیره‌ها"}</button>
      </div>
    </div>
    {settingsOpen && <div className="instrument-clock-board__controls" aria-label="ویژگی‌های ساعت" data-export-ignore>
      <p className="instrument-clock-board__reading" aria-live="polite">{timeToReading(time)}</p>
      <div className="instrument-clock-board__inputs">
        <label>ساعت<input aria-label="ساعت" type="number" min="1" max="12" value={time.hour} onChange={(event) => setPart("hour", event.target.value)} /></label>
        <span>:</span>
        <label>دقیقه<input aria-label="دقیقه" type="number" min="0" max="59" value={time.minute} onChange={(event) => setPart("minute", event.target.value)} /></label>
        <span>:</span>
        <label>ثانیه<input aria-label="ثانیه" type="number" min="0" max="59" value={time.second ?? 0} onChange={(event) => setPart("second", event.target.value)} /></label>
      </div>
      <div className="instrument-clock-board__presets" role="group" aria-label="نمونه‌های ساعت کامل و ربع‌ساعت">
        {quarterPresets.map(({ minute, label, description }) => <button key={minute} type="button" title={description} aria-label={description} aria-pressed={time.minute === minute} className={time.minute === minute ? "is-active" : ""} onClick={() => setPreset(minute)}>{label}</button>)}
      </div>
      <div className="instrument-clock-board__actions">
        <button type="button" onClick={() => onToggle({ clockShowDigital: !showDigital })}>{showDigital ? "پنهان‌کردن پاسخ" : "نمایش پاسخ"}</button>
        <button type="button" onClick={() => onToggle({ clockMinuteStep: minuteStep === 1 ? 5 : 1 })}>گام {minuteStep === 1 ? "۱" : "۵"} دقیقه‌ای</button>
        <button type="button" onClick={randomize}><Dices size={14} /> ساعت تصادفی</button>
        <button type="button" onClick={() => onToggle({ clockRunning: !running })}>{running ? <Pause size={14} /> : <Play size={14} />}{running ? "توقف" : "شروع"}</button>
      </div>
      <div className="instrument-clock-board__advance" aria-label="جلو بردن زمان">
        {[1, 5, 15, 60].map((minutes) => <button key={minutes} type="button" onClick={() => advance(minutes)}><Plus size={13} />{fa(minutes)} دقیقه</button>)}
      </div>
    </div>}
  </div>;
}
