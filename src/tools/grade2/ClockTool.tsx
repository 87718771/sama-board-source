import { useEffect, useMemo, useState } from "react";
import { InteractiveClock, matchesClockAnswer, normalizeTime, timeToLabel, timeToReading, type ClockTime } from "../../components/InteractiveClock";
import { ResetButton } from "../shared/ToolControls";

type FocusLesson = "hour" | "half" | "quarter";
type Lesson = "free" | FocusLesson | "elapsed" | "quiz";
type QuizFocus = "all" | FocusLesson;
type QuizMode = "read" | "set";
const fa = (value: number) => value.toLocaleString("fa-IR", { useGrouping: false });
const lessonTitles: Record<Lesson, string> = { free: "تنظیم آزاد", hour: "ساعت کامل", half: "نیم‌ساعت", quarter: "ربع‌ساعت", elapsed: "گذر زمان", quiz: "آزمون تعاملی" };
const focusTitles: Record<QuizFocus, string> = { all: "ترکیبی", hour: "ساعت کامل", half: "نیم‌ساعت", quarter: "ربع‌ساعت" };
const periods = ["صبح", "ظهر", "عصر", "شب"] as const;
const periodSampleHours: Record<(typeof periods)[number], number> = { صبح: 8, ظهر: 12, عصر: 4, شب: 8 };
const focusMinutes: Record<QuizFocus, number[]> = { all: [0, 15, 30, 45], hour: [0], half: [30], quarter: [15, 45] };

function examplesFor(focus: FocusLesson, currentHour: number): ClockTime[] {
  const relatedHours = [0, 3, 6, 9].map((offset) => ((currentHour - 1 + offset) % 12) + 1);
  if (focus === "hour") return relatedHours.map((hour) => ({ hour, minute: 0 }));
  if (focus === "half") return relatedHours.map((hour) => ({ hour, minute: 30 }));
  return [0, 15, 30, 45].map((minute) => ({ hour: currentHour, minute }));
}

function stepDescription(focus: FocusLesson, time: ClockTime) {
  if (focus === "hour") return `دقیقه‌شمار روی ۱۲؛ ساعت ${fa(time.hour)} تمام`;
  if (focus === "half") return `دقیقه‌شمار روی ۶؛ ساعت ${fa(time.hour)} و نیم`;
  if (time.minute === 0) return "روی ۱۲؛ ساعت کامل";
  if (time.minute === 15) return "روی ۳؛ یک ربع گذشته";
  if (time.minute === 30) return "روی ۶؛ نیم‌ساعت";
  return "روی ۹؛ یک ربع به ساعت بعد";
}

export function ClockTool() {
  const [time, setTime] = useState<ClockTime>({ hour: 3, minute: 15 });
  const [lesson, setLesson] = useState<Lesson>("free");
  const [minuteStep, setMinuteStep] = useState<1 | 5>(5);
  const [showHands, setShowHands] = useState(true);
  const [showDigital, setShowDigital] = useState(true);
  const [hourColor, setHourColor] = useState("#d66375");
  const [minuteColor, setMinuteColor] = useState("#3d76bd");
  const [elapsedFrom, setElapsedFrom] = useState<ClockTime>({ hour: 3, minute: 0 });
  const [quizTarget, setQuizTarget] = useState<ClockTime>({ hour: 4, minute: 15 });
  const [quizMode, setQuizMode] = useState<QuizMode>("read");
  const [quizFocus, setQuizFocus] = useState<QuizFocus>("all");
  const [answer, setAnswer] = useState("");
  const [feedback, setFeedback] = useState("");
  const [isRunning, setIsRunning] = useState(false);
  const [period, setPeriod] = useState<(typeof periods)[number]>("صبح");
  const [teacherTime, setTeacherTime] = useState<ClockTime>({ hour: 4, minute: 15 });

  const timeReading = timeToReading(time);
  const elapsedMinutes = useMemo(() => ((time.hour * 60 + time.minute) - (elapsedFrom.hour * 60 + elapsedFrom.minute) + 720) % 720, [time, elapsedFrom]);
  const focusedLesson: FocusLesson | null = lesson === "hour" || lesson === "half" || lesson === "quarter" ? lesson : null;
  const focusExamples = focusedLesson ? examplesFor(focusedLesson, time.hour) : [];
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

  const createTarget = (focus: QuizFocus): ClockTime => {
    const hour = Math.floor(Math.random() * 12) + 1;
    const minutes = focusMinutes[focus];
    return { hour, minute: minutes[Math.floor(Math.random() * minutes.length)] };
  };

  const startQuiz = (focus: QuizFocus = "all", mode: QuizMode = "read") => {
    const target = createTarget(focus);
    setIsRunning(false);
    setQuizTarget(target);
    setQuizFocus(focus);
    setQuizMode(mode);
    setLesson("quiz");
    setTime(mode === "read" ? target : { hour: 12, minute: 0 });
    setAnswer("");
    setFeedback("");
  };

  const switchQuizMode = (mode: QuizMode) => {
    setQuizMode(mode);
    setTime(mode === "read" ? quizTarget : { hour: 12, minute: 0 });
    setAnswer("");
    setFeedback("");
  };

  const newQuiz = () => startQuiz(quizFocus, quizMode);
  const startTeacherQuiz = () => {
    setIsRunning(false);
    setQuizTarget(teacherTime);
    setQuizFocus("all");
    setQuizMode("set");
    setTime({ hour: 12, minute: 0 });
    setAnswer("");
    setFeedback("");
    setLesson("quiz");
  };
  const checkQuiz = () => {
    const correct = quizMode === "read"
      ? matchesClockAnswer(answer, quizTarget)
      : time.hour === quizTarget.hour && time.minute === quizTarget.minute;
    setFeedback(correct ? "آفرین! پاسخ درست است." : `هنوز درست نیست؛ پاسخ ${timeToLabel(quizTarget)} است.`);
  };

  const isQuiz = lesson === "quiz";
  const isReadQuiz = isQuiz && quizMode === "read";

  return <div className="tool-workbench clock-tool clock-classroom" dir="rtl">
    <header className="clock-classroom__header">
      <div><span className="tool-kicker">پایهٔ دوم ابتدایی · زمان و اندازه‌گیری</span><h2>ساعت آموزشی تعاملی</h2><p>از ساعت کامل شروع کن، بعد نیم‌ساعت و ربع‌ها را با حرکت عقربه‌ها کشف کن.</p></div>
      <ResetButton onClick={() => { setTime({ hour: 3, minute: 15 }); setLesson("free"); setFeedback(""); setIsRunning(false); }} label="بازنشانی ساعت" />
    </header>

    <nav className="clock-lessons" aria-label="درس‌های ساعت">{Object.entries(lessonTitles).map(([key, title]) => <button key={key} type="button" className={lesson === key ? "is-active" : ""} aria-pressed={lesson === key} onClick={() => key === "quiz" ? startQuiz("all", "read") : setLessonTime(key as Lesson)}>{title}</button>)}</nav>

    <div className="clock-classroom__main">
      <section className={`clock-classroom__stage${isQuiz ? " is-quiz" : ""}`}>
        <InteractiveClock time={time} onChange={setTime} showHands={isQuiz ? true : showHands} showDigital={isQuiz ? false : showDigital} interactive={!isReadQuiz} minuteStep={minuteStep} hourColor={hourColor} minuteColor={minuteColor} label={isReadQuiz ? "ساعت را از روی عقربه‌ها بخوان" : `ساعت آموزشی ${timeToLabel(time)}`} />
        <div className="clock-legend"><span><i style={{ background: hourColor }} />ساعت‌شمار</span><span><i style={{ background: minuteColor }} />دقیقه‌شمار</span></div>
        {!isQuiz && <p className="clock-reading" aria-live="polite">{timeReading}</p>}
        {isQuiz && <p className="clock-quiz-hint">{isReadQuiz ? "به جای عقربهٔ دقیقه‌شمار نگاه کن و زمان را بنویس." : "عقربه‌ها را بکش تا زمان خواسته‌شده را نشان بدهی."}</p>}
      </section>

      {!isQuiz && <aside className="clock-classroom__controls">
        <div className="clock-control-card"><h3>تنظیم دقیق</h3><label>ساعت <input aria-label="ساعت" type="number" min="1" max="12" value={time.hour} onChange={(e) => setTime({ ...time, hour: Math.max(1, Math.min(12, Number(e.target.value) || 1)) })} /></label><label>دقیقه <input aria-label="دقیقه" type="number" min="0" max="59" value={time.minute} onChange={(e) => setTime({ ...time, minute: Math.max(0, Math.min(59, Number(e.target.value) || 0)) })} /></label><div className="clock-step-buttons"><button type="button" className={minuteStep === 5 ? "is-active" : ""} onClick={() => setMinuteStep(5)}>گام ۵ دقیقه</button><button type="button" className={minuteStep === 1 ? "is-active" : ""} onClick={() => setMinuteStep(1)}>گام ۱ دقیقه</button></div></div>
        <div className="clock-control-card"><h3>نمایش و رنگ</h3><label className="clock-check"><input type="checkbox" checked={showHands} onChange={(e) => setShowHands(e.target.checked)} /> نمایش عقربه‌ها</label><label className="clock-check"><input type="checkbox" checked={showDigital} onChange={(e) => setShowDigital(e.target.checked)} /> نمایش زمان دیجیتال</label><label className="clock-color-field">رنگ ساعت‌شمار <input type="color" value={hourColor} onChange={(e) => setHourColor(e.target.value)} /></label><label className="clock-color-field">رنگ دقیقه‌شمار <input type="color" value={minuteColor} onChange={(e) => setMinuteColor(e.target.value)} /></label></div>
        <div className="clock-control-card"><h3>حرکت زمان</h3><div className="clock-jump-buttons">{[5, 10, 15, 30, 60].map((amount) => <button type="button" key={amount} onClick={() => addMinutes(amount)}>+{fa(amount)} دقیقه</button>)}</div><button type="button" className="clock-random" onClick={() => setTime(createTarget("all"))}>ساعت تصادفی</button><button type="button" className="clock-play" onClick={() => setIsRunning((running) => !running)}>{isRunning ? "توقف حرکت" : "شروع حرکت"}</button></div>
        <div className="clock-control-card"><h3>زمان در بخش‌های روز</h3><div className="clock-periods">{periods.map((item) => <button type="button" key={item} className={period === item ? "is-active" : ""} aria-pressed={period === item} onClick={() => { setPeriod(item); setTime({ hour: periodSampleHours[item], minute: 0 }); }}>{item}</button>)}</div><p className="clock-period-readout">نمونهٔ {period}: {timeToLabel(time)}</p></div>
      </aside>}
    </div>

    {focusedLesson && <section className={`clock-learning clock-learning--${focusedLesson}`} aria-labelledby="clock-learning-title">
      <div className="clock-learning__heading"><div><span className="tool-kicker">یادگیری گام‌به‌گام</span><h3 id="clock-learning-title">{lessonTitles[focusedLesson]} را ببین و تمرین کن</h3><p>{focusedLesson === "hour" ? "وقتی دقیقه‌شمار روی ۱۲ است، یک ساعت کامل شده است." : focusedLesson === "half" ? "عقربهٔ دقیقه‌شمار روی ۶ ایستاده؛ ۳۰ دقیقه یعنی نصف یک ساعت." : "یک دور کامل ۶۰ دقیقه است: از ۱۲ تا ۳، ۱۵ دقیقه؛ تا ۶، ۳۰ دقیقه؛ تا ۹، ۴۵ دقیقه."}</p></div><button type="button" className="clock-focused-quiz" onClick={() => startQuiz(focusedLesson, "read")}>تمرین همین مبحث</button></div>
      <div className="clock-learning__steps" role="group" aria-label={`نمونه‌های ${lessonTitles[focusedLesson]}`}>
        {focusExamples.map((example) => {
          const isCurrent = time.hour === example.hour && time.minute === example.minute;
          return <button key={timeToLabel(example)} type="button" data-clock-minute={example.minute} aria-pressed={isCurrent} className={`clock-learning-step${isCurrent ? " is-active" : ""}`} onClick={() => setTime(example)}>
            <span className="clock-learning-step__face">{focusedLesson === "quarter" ? `دقیقه‌شمار روی ${example.minute === 0 ? "۱۲" : example.minute === 15 ? "۳" : example.minute === 30 ? "۶" : "۹"}` : "نمونهٔ ساعت"}</span>
            <strong>{timeToLabel(example)}</strong>
            <span>{stepDescription(focusedLesson, example)}</span>
            <small>{timeToReading(example)}</small>
          </button>;
        })}
      </div>
    </section>}

    {lesson === "elapsed" && <div className="clock-explanation"><strong>گذر زمان</strong><span>از {timeToLabel(elapsedFrom)} تا {timeToLabel(time)}، {fa(elapsedMinutes)} دقیقه گذشته است.</span><div className="clock-jump-buttons">{[5, 10, 15, 30, 60].map((amount) => <button type="button" key={amount} onClick={() => setTime(normalizeTime(elapsedFrom.hour * 60 + elapsedFrom.minute + amount))}>بعد از {fa(amount)} دقیقه</button>)}</div></div>}

    {lesson === "quiz" && <section className="clock-quiz" aria-label="آزمون ساعت">
      <div className="clock-quiz__heading"><div><span className="tool-kicker">تمرین {focusTitles[quizFocus]}</span><h3>{quizMode === "read" ? "ساعت را بخوان و زمانش را بنویس" : `ساعت ${timeToLabel(quizTarget)} را روی صفحه نشان بده`}</h3></div>
        <div className="clock-quiz__modes" role="group" aria-label="نوع تمرین"><button type="button" className={quizMode === "read" ? "is-active" : ""} aria-pressed={quizMode === "read"} onClick={() => switchQuizMode("read")}>خواندن ساعت</button><button type="button" className={quizMode === "set" ? "is-active" : ""} aria-pressed={quizMode === "set"} onClick={() => switchQuizMode("set")}>تنظیم عقربه‌ها</button></div>
      </div>
      {quizMode === "read" && <label className="clock-quiz__answer-label">زمان را با رقم بنویس<input aria-label="پاسخ آزمون ساعت" value={answer} onChange={(e) => setAnswer(e.target.value)} placeholder="مثلاً ۰۴:۱۵" inputMode="numeric" /></label>}
      <div className="clock-quiz__actions"><button type="button" className="clock-check-answer" onClick={checkQuiz}>بررسی پاسخ</button><button type="button" onClick={newQuiz}>سؤال تازه</button></div>
      {feedback && <strong role="status" className={`clock-quiz__feedback${feedback.startsWith("آفرین") ? " is-correct" : " is-wrong"}`}>{feedback}</strong>}
      <div className="clock-teacher-question"><strong>ساخت سؤال آموزگار</strong><label>ساعت <input aria-label="ساعت سؤال آموزگار" type="number" min="1" max="12" value={teacherTime.hour} onChange={(e) => setTeacherTime({ ...teacherTime, hour: Math.max(1, Math.min(12, Number(e.target.value) || 1)) })} /></label><label>دقیقه <input aria-label="دقیقهٔ سؤال آموزگار" type="number" min="0" max="59" step="5" value={teacherTime.minute} onChange={(e) => setTeacherTime({ ...teacherTime, minute: Math.max(0, Math.min(59, Number(e.target.value) || 0)) })} /></label><button type="button" onClick={startTeacherQuiz}>اجرای سؤال آموزگار</button></div>
    </section>}

    {!isQuiz && <section className="clock-multiple"><div className="clock-multiple__heading"><h3>سه نمونه برای گفت‌وگو</h3><p>یکی را انتخاب کن و جای عقربهٔ دقیقه‌شمار را توضیح بده.</p></div><div>{[{ hour: 1, minute: 0 }, { hour: 2, minute: 30 }, { hour: 5, minute: 45 }].map((item) => <article key={timeToLabel(item)}><InteractiveClock time={item} onChange={() => {}} size="board" interactive={false} /><strong>{timeToReading(item)}</strong><button type="button" onClick={() => { setLesson("free"); setTime(item); }}>انتخاب {timeToLabel(item)}</button></article>)}</div></section>}
  </div>;
}
