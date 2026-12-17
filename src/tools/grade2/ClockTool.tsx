import { useEffect, useMemo, useState } from "react";
import { InteractiveClock, normalizeTime, timeToLabel, timeToReading, type ClockTime } from "../../components/InteractiveClock";
import { ResetButton } from "../shared/ToolControls";

type Lesson = "free" | "hour" | "half" | "quarter" | "elapsed" | "quiz";
const fa = (value: number) => value.toLocaleString("fa-IR", { useGrouping: false });
const lessonTitles: Record<Lesson, string> = { free: "تنظیم آزاد", hour: "ساعت کامل", half: "نیم‌ساعت", quarter: "ربع‌ساعت", elapsed: "گذر زمان", quiz: "آزمون تعاملی" };
const randomTimes = (): ClockTime[] => [{ hour: Math.floor(Math.random() * 12) + 1, minute: [0, 15, 30, 45][Math.floor(Math.random() * 4)] }];
const periods = ["صبح", "ظهر", "عصر", "شب"] as const;

export function ClockTool() {
  const [time, setTime] = useState<ClockTime>({ hour: 3, minute: 15 });
  const [lesson, setLesson] = useState<Lesson>("free");
  const [minuteStep, setMinuteStep] = useState<1 | 5>(5);
  const [showHands, setShowHands] = useState(true);
  const [showDigital, setShowDigital] = useState(true);
  const [hourColor, setHourColor] = useState("#d66375");
  const [minuteColor, setMinuteColor] = useState("#3d76bd");
  const [elapsedFrom, setElapsedFrom] = useState<ClockTime>({ hour: 3, minute: 0 });
  const [elapsedAmount, setElapsedAmount] = useState(30);
  const [quizTarget, setQuizTarget] = useState<ClockTime>(() => randomTimes()[0]);
  const [quizMode, setQuizMode] = useState<"read" | "set">("read");
  const [answer, setAnswer] = useState("");
  const [feedback, setFeedback] = useState("");
  const [isRunning, setIsRunning] = useState(false);
  const [period, setPeriod] = useState<(typeof periods)[number]>("صبح");
  const [teacherTime, setTeacherTime] = useState<ClockTime>({ hour: 4, minute: 15 });
  const timeReading = timeToReading(time);
  const elapsedMinutes = useMemo(() => ((time.hour * 60 + time.minute) - (elapsedFrom.hour * 60 + elapsedFrom.minute) + 720) % 720, [time, elapsedFrom]);
  const setTotal = (total: number) => setTime(normalizeTime(total));
  const addMinutes = (amount: number) => setTotal(time.hour * 60 + time.minute + amount);
  useEffect(() => {
    if (!isRunning) return;
    const timer = window.setInterval(() => setTime((current) => normalizeTime(current.hour * 60 + current.minute + minuteStep)), 1000);
    return () => window.clearInterval(timer);
  }, [isRunning, minuteStep]);
  const setLessonTime = (kind: Lesson) => {
    setLesson(kind);
    setFeedback("");
    if (kind === "hour") setTime({ hour: 3, minute: 0 });
    if (kind === "half") setTime({ hour: 2, minute: 30 });
    if (kind === "quarter") setTime({ hour: 4, minute: 15 });
    if (kind === "elapsed") { setElapsedFrom({ hour: 3, minute: 0 }); setTime({ hour: 3, minute: 30 }); }
  };
  const newQuiz = () => { const target = randomTimes()[0]; setQuizTarget(target); setQuizMode(Math.random() > .5 ? "read" : "set"); setTime({ hour: 12, minute: 0 }); setAnswer(""); setFeedback(""); setLesson("quiz"); };
  const startTeacherQuiz = () => { setQuizTarget(teacherTime); setQuizMode("set"); setTime({ hour: 12, minute: 0 }); setAnswer(""); setFeedback(""); setLesson("quiz"); };
  const checkQuiz = () => {
    const correct = quizMode === "read" ? answer.replace(/\s/g, "") === timeToLabel(quizTarget) : time.hour === quizTarget.hour && time.minute === quizTarget.minute;
    setFeedback(correct ? "آفرین! پاسخ درست است." : `هنوز درست نیست؛ پاسخ ${timeToLabel(quizTarget)} است.`);
  };
  return <div className="tool-workbench clock-tool clock-classroom" dir="rtl">
    <header className="clock-classroom__header"><div><span className="tool-kicker">پایهٔ دوم ابتدایی</span><h2>ساعت آموزشی تعاملی</h2><p>عقربه‌ها را با ماوس یا لمس بکشید؛ زمان دیجیتال و خوانش آموزشی هم‌زمان تغییر می‌کند.</p></div><ResetButton onClick={() => { setTime({ hour: 3, minute: 15 }); setLesson("free"); setFeedback(""); setIsRunning(false); }} label="بازنشانی ساعت" /></header>
    <nav className="clock-lessons" aria-label="درس‌های ساعت">{Object.entries(lessonTitles).map(([key, title]) => <button key={key} type="button" className={lesson === key ? "is-active" : ""} onClick={() => key === "quiz" ? newQuiz() : setLessonTime(key as Lesson)}>{title}</button>)}</nav>
    <div className="clock-classroom__main">
      <section className="clock-classroom__stage"><InteractiveClock time={time} onChange={setTime} showHands={showHands} showDigital={showDigital} minuteStep={minuteStep} hourColor={hourColor} minuteColor={minuteColor} label={`ساعت آموزشی ${timeToLabel(time)}`} /><div className="clock-legend"><span><i style={{ background: hourColor }} />ساعت‌شمار</span><span><i style={{ background: minuteColor }} />دقیقه‌شمار</span></div><p className="clock-reading">{timeReading}</p></section>
      <aside className="clock-classroom__controls">
        <div className="clock-control-card"><h3>تنظیم دقیق</h3><label>ساعت <input aria-label="ساعت" type="number" min="1" max="12" value={time.hour} onChange={(e) => setTime({ ...time, hour: Math.max(1, Math.min(12, Number(e.target.value) || 1)) })} /></label><label>دقیقه <input aria-label="دقیقه" type="number" min="0" max="59" value={time.minute} onChange={(e) => setTime({ ...time, minute: Math.max(0, Math.min(59, Number(e.target.value) || 0)) })} /></label><div className="clock-step-buttons"><button type="button" className={minuteStep === 5 ? "is-active" : ""} onClick={() => setMinuteStep(5)}>گام ۵ دقیقه</button><button type="button" className={minuteStep === 1 ? "is-active" : ""} onClick={() => setMinuteStep(1)}>گام ۱ دقیقه</button></div></div>
        <div className="clock-control-card"><h3>نمایش و رنگ</h3><label className="clock-check"><input type="checkbox" checked={showHands} onChange={(e) => setShowHands(e.target.checked)} /> نمایش عقربه‌ها</label><label className="clock-check"><input type="checkbox" checked={showDigital} onChange={(e) => setShowDigital(e.target.checked)} /> نمایش زمان دیجیتال</label><label className="clock-color-field">رنگ ساعت‌شمار <input type="color" value={hourColor} onChange={(e) => setHourColor(e.target.value)} /></label><label className="clock-color-field">رنگ دقیقه‌شمار <input type="color" value={minuteColor} onChange={(e) => setMinuteColor(e.target.value)} /></label></div>
        <div className="clock-control-card"><h3>حرکت زمان</h3><div className="clock-jump-buttons">{[5, 10, 15, 30, 60].map((amount) => <button type="button" key={amount} onClick={() => addMinutes(amount)}>+{fa(amount)} دقیقه</button>)}</div><button type="button" className="clock-random" onClick={() => setTime(randomTimes()[0])}>ساعت تصادفی</button><button type="button" className="clock-play" onClick={() => setIsRunning((running) => !running)}>{isRunning ? "توقف حرکت" : "شروع حرکت"}</button></div>
        <div className="clock-control-card"><h3>صبح تا شب</h3><div className="clock-periods">{periods.map((item) => <button type="button" key={item} className={period === item ? "is-active" : ""} onClick={() => setPeriod(item)}>{item}</button>)}</div><p className="clock-period-readout">اکنون: {period}</p></div>
      </aside>
    </div>
    {lesson === "half" && <div className="clock-explanation"><strong>نیم‌ساعت</strong><span>دقیقه‌شمار روی ۶ است و ساعت‌شمار بین دو عدد قرار می‌گیرد. نیم‌ساعت یعنی ۳۰ دقیقه گذشته است.</span></div>}
    {lesson === "quarter" && <div className="clock-explanation"><strong>ربع‌ساعت</strong><span>روی ۳ یعنی یک ربع گذشته و روی ۹ یعنی یک ربع به ساعت بعد مانده است؛ هر ربع ۱۵ دقیقه است.</span></div>}
    {lesson === "elapsed" && <div className="clock-explanation"><strong>گذر زمان</strong><span>از {timeToLabel(elapsedFrom)} تا {timeToLabel(time)}، {fa(elapsedMinutes)} دقیقه گذشته است.</span><div className="clock-jump-buttons">{[5, 10, 15, 30, 60].map((amount) => <button type="button" key={amount} onClick={() => { setElapsedAmount(amount); setTime(normalizeTime(elapsedFrom.hour * 60 + elapsedFrom.minute + amount)); }}>بعد از {fa(amount)} دقیقه</button>)}</div></div>}
    {lesson === "quiz" && <div className="clock-quiz"><div><span className="tool-kicker">تمرین {quizMode === "read" ? "خواندن ساعت" : "رسم عقربه‌ها"}</span><h3>{quizMode === "read" ? "زمان ساعت را بنویس" : `ساعت ${timeToLabel(quizTarget)} را روی ساعت نشان بده`}</h3></div>{quizMode === "read" && <input aria-label="پاسخ آزمون ساعت" value={answer} onChange={(e) => setAnswer(e.target.value)} placeholder="مثلاً ۰۳:۱۵" />}<button type="button" className="clock-check-answer" onClick={checkQuiz}>بررسی پاسخ</button><button type="button" onClick={newQuiz}>سؤال تازه</button>{feedback && <strong className={feedback.startsWith("آفرین") ? "is-correct" : "is-wrong"}>{feedback}</strong>}<div className="clock-teacher-question"><strong>ساخت سؤال آموزگار</strong><label>ساعت <input type="number" min="1" max="12" value={teacherTime.hour} onChange={(e) => setTeacherTime({ ...teacherTime, hour: Math.max(1, Math.min(12, Number(e.target.value) || 1)) })} /></label><label>دقیقه <input type="number" min="0" max="59" step="5" value={teacherTime.minute} onChange={(e) => setTeacherTime({ ...teacherTime, minute: Math.max(0, Math.min(59, Number(e.target.value) || 0)) })} /></label><button type="button" onClick={startTeacherQuiz}>اجرای سؤال آموزگار</button></div></div>}
    <div className="clock-multiple"><h3>مقایسهٔ چند ساعت</h3><div>{[{ hour: 1, minute: 0 }, { hour: 2, minute: 30 }, { hour: 5, minute: 45 }].map((item) => <article key={timeToLabel(item)}><InteractiveClock time={item} onChange={() => {}} size="board" /><button type="button" onClick={() => setTime(item)}>انتخاب {timeToLabel(item)}</button></article>)}</div></div>
  </div>;
}
