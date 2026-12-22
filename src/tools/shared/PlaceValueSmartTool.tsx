import { useState } from "react";
import type { CSSProperties } from "react";
import {
  Check,
  Eye,
  EyeOff,
  Minus,
  Plus,
  RotateCcw,
  Trash2,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
import { toPersianNumber } from "../../data/grades";
import {
  digitsFromPlaceValueInput,
  formatPersianPlaceValueNumber,
  normalizePlaceValueInput,
  persianPlaceValueNumberInWords,
  placeValueDigitsToBigInt,
  PLACE_VALUE_MAX_DIGITS,
} from "../../lib/placeValueMath";

const PLACE_CLASSES = [
  { title: "یکان‌ها", color: "ones", scale: "" },
  { title: "هزارها", color: "thousands", scale: "هزار" },
  { title: "میلیون‌ها", color: "millions", scale: "میلیون" },
  { title: "میلیاردها", color: "billions", scale: "میلیارد" },
] as const;

const BASIC_PLACE_NAMES = ["یکان", "دهگان", "صدگان"] as const;
const blankDigits = () => Array.from({ length: PLACE_VALUE_MAX_DIGITS }, () => "");

function placeLabel(power: number) {
  const base = BASIC_PLACE_NAMES[power % 3];
  const groupScale = PLACE_CLASSES[Math.floor(power / 3)].scale;
  return groupScale ? `${base} ${groupScale}` : base;
}

function classCountForNumber(number: string) {
  const significantDigits = number.replace(/^0+/, "") || "0";
  return Math.max(1, Math.min(PLACE_CLASSES.length, Math.ceil(significantDigits.length / 3)));
}

function normalizeCellValue(raw: string) {
  if (raw === "") return "";
  const normalized = normalizePlaceValueInput(raw);
  return normalized?.slice(-1) ?? null;
}

export function PlaceValueSmartTool() {
  const [digits, setDigits] = useState<string[]>(blankDigits);
  const [visibleClassCount, setVisibleClassCount] = useState(1);
  const [zoom, setZoom] = useState(1);
  const [showDigitValues, setShowDigitValues] = useState(false);
  const [showWords, setShowWords] = useState(false);
  const [showExpanded, setShowExpanded] = useState(false);
  const [teacherInput, setTeacherInput] = useState("");
  const [teacherAnswer, setTeacherAnswer] = useState<string[] | null>(null);
  const [answerVisible, setAnswerVisible] = useState(true);
  const [feedback, setFeedback] = useState("");
  const [hasAttempt, setHasAttempt] = useState(false);
  const [inputError, setInputError] = useState("");

  const number = placeValueDigitsToBigInt(digits);
  const formattedNumber = formatPersianPlaceValueNumber(number);
  const words = persianPlaceValueNumberInWords(number);
  const hiddenTeacherAnswer = teacherAnswer !== null && !answerVisible;
  const expandedTerms = digits
    .map((digit, power) => ({ digit, power }))
    .filter(({ digit }) => digit !== "" && digit !== "0")
    .reverse()
    .map(({ digit, power }) => {
      const value = BigInt(digit) * (10n ** BigInt(power));
      return {
        key: power,
        text: `${toPersianNumber(digit)} × ${placeLabel(power)} = ${formatPersianPlaceValueNumber(value)}`,
        value: formatPersianPlaceValueNumber(value),
      };
    });

  const handleDigitChange = (power: number, raw: string) => {
    const nextDigit = normalizeCellValue(raw);
    if (nextDigit === null) return;
    setDigits((current) => current.map((digit, index) => index === power ? nextDigit : digit));
    setHasAttempt(true);
    setFeedback("");
  };

  const loadTeacherNumber = () => {
    const normalized = normalizePlaceValueInput(teacherInput);
    if (!normalized) {
      setInputError("یک عدد صحیح از صفر تا ۹۹۹٬۹۹۹٬۹۹۹٬۹۹۹ وارد کنید.");
      return;
    }
    const nextDigits = digitsFromPlaceValueInput(normalized);
    setDigits(nextDigits);
    setTeacherAnswer(nextDigits);
    setVisibleClassCount((current) => Math.max(current, classCountForNumber(normalized)));
    setTeacherInput(formatPersianPlaceValueNumber(BigInt(normalized)));
    setAnswerVisible(true);
    setFeedback("");
    setHasAttempt(false);
    setInputError("");
  };

  const hideAnswer = () => {
    const answer = [...digits];
    setTeacherAnswer(answer);
    setDigits(blankDigits());
    setAnswerVisible(false);
    setFeedback("");
    setHasAttempt(false);
  };

  const revealAnswer = () => {
    if (!teacherAnswer) return;
    setDigits([...teacherAnswer]);
    setAnswerVisible(true);
    setFeedback("");
    setHasAttempt(false);
  };

  const checkAnswer = () => {
    if (!teacherAnswer) return;
    if (!hasAttempt) {
      setFeedback("اول رقم‌های جدول را وارد کنید، سپس پاسخ را بررسی کنید.");
      return;
    }
    const isCorrect = digits.every((digit, index) => (digit || "0") === (teacherAnswer[index] || "0"));
    setFeedback(isCorrect ? "آفرین! عدد را درست در جدول قرار دادی." : "هنوز درست نیست؛ ارزش مکانی هر رقم را دوباره بررسی کن.");
  };

  const clearTable = () => {
    setDigits(blankDigits());
    setVisibleClassCount(1);
    setTeacherInput("");
    setTeacherAnswer(null);
    setAnswerVisible(true);
    setFeedback("");
    setHasAttempt(false);
    setInputError("");
    setShowDigitValues(false);
    setShowWords(false);
    setShowExpanded(false);
  };

  const addClass = () => {
    setVisibleClassCount((count) => Math.min(PLACE_CLASSES.length, count + 1));
  };

  const removeLastClass = () => {
    if (visibleClassCount <= 1) return;
    const removedStart = (visibleClassCount - 1) * 3;
    const hasDigits = digits.slice(removedStart, removedStart + 3).some((digit) => digit !== "");
    if (hasDigits && !window.confirm("رقم‌های این طبقه پاک می‌شوند. ادامه می‌دهید؟")) return;
    setDigits((current) => current.map((digit, index) => index >= removedStart && index < removedStart + 3 ? "" : digit));
    setTeacherAnswer((answer) => answer?.map((digit, index) => index >= removedStart && index < removedStart + 3 ? "" : digit) ?? null);
    setVisibleClassCount((count) => Math.max(1, count - 1));
    setFeedback("");
  };

  const changeZoom = (amount: number) => setZoom((current) => Math.max(0.75, Math.min(1.5, Math.round((current + amount) * 100) / 100)));
  const tableStyle = { "--place-value-scale": zoom } as CSSProperties;

  return (
    <section className="place-value-smart" dir="rtl" aria-label="جدول ارزش مکانی هوشمند">
      <header className="place-value-smart__intro">
        <div>
          <span className="place-value-smart__eyebrow">ابزار آموزشی تعاملی</span>
          <h2>جدول ارزش مکانی</h2>
          <p>رقم‌ها را در خانه‌های جدول وارد کن؛ از یکان تا میلیارد عدد بساز.</p>
        </div>
        <div className="place-value-smart__limit" aria-label="حداکثر عدد قابل نمایش">تا ۱۲ رقم · میلیاردها</div>
      </header>

      <section className="place-value-smart__teacher" aria-labelledby="pvt-teacher-title">
        <div className="place-value-smart__teacher-copy">
          <strong id="pvt-teacher-title">حالت آموزشی معلم</strong>
          <span>یک عدد تعیین کنید تا در خانه‌های ارزش مکانی قرار بگیرد؛ سپس پاسخ را پنهان کنید تا دانش‌آموز جدول را کامل کند.</span>
        </div>
        <div className="place-value-smart__teacher-controls">
          <label className="place-value-smart__teacher-input">
            <span>عدد تمرین</span>
            <input
              type="text"
              inputMode="numeric"
              dir="ltr"
              maxLength={15}
              value={teacherInput}
              onChange={(event) => {
                setTeacherInput(event.target.value);
                setInputError("");
              }}
              onKeyDown={(event) => {
                if (event.key === "Enter") loadTeacherNumber();
              }}
              placeholder="مثلاً ۵۰٬۱۲۳٬۴۵۶"
              aria-label="عدد تمرین معلم"
              aria-describedby={inputError ? "pvt-input-error" : undefined}
            />
          </label>
          <button className="place-value-smart__button place-value-smart__button--teacher" type="button" onClick={loadTeacherNumber}>
            <Check size={17} aria-hidden="true" /> قرار دادن عدد در جدول
          </button>
        </div>
        {inputError && <p className="place-value-smart__error" id="pvt-input-error" role="alert">{inputError}</p>}
      </section>

      <div className="place-value-smart__table-head">
        <div>
          <h3>جدول کلاس‌ها</h3>
          <p>ترتیب خانه‌ها در هر طبقه از راست به چپ است.</p>
        </div>
        <div className="place-value-smart__tier-actions">
          <button
            className="place-value-smart__button place-value-smart__button--add"
            type="button"
            onClick={addClass}
            disabled={visibleClassCount >= PLACE_CLASSES.length}
            aria-label="افزودن طبقه جدید به سمت چپ جدول"
          >
            <Plus size={21} strokeWidth={2.8} aria-hidden="true" /> افزودن طبقه +
          </button>
          <button
            className="place-value-smart__button place-value-smart__button--remove-tier"
            type="button"
            onClick={removeLastClass}
            disabled={visibleClassCount <= 1}
            aria-label="حذف آخرین طبقه از سمت چپ جدول"
            title="حذف آخرین طبقه"
          >
            <Minus size={16} aria-hidden="true" /> حذف طبقه
          </button>
        </div>
      </div>

      <div className="place-value-smart__scroll" aria-label="جدول قابل پیمایش افقی">
        <div className="place-value-smart__table" style={tableStyle}>
          {PLACE_CLASSES.slice(0, visibleClassCount).map((placeClass, classIndex) => (
            <section
              className={`place-value-smart__group place-value-smart__group--${placeClass.color}`}
              key={placeClass.color}
              aria-label={`طبقه ${placeClass.title}`}
            >
              <h4 className="place-value-smart__group-title">{placeClass.title}</h4>
              <div className="place-value-smart__columns">
                {Array.from({ length: 3 }, (_, localColumn) => {
                  const power = classIndex * 3 + localColumn;
                  const digit = digits[power] ?? "";
                  const placeValue = digit ? BigInt(digit) * (10n ** BigInt(power)) : 0n;
                  const label = placeLabel(power);
                  return (
                    <label className="place-value-smart__cell" key={power}>
                      <span className="place-value-smart__cell-label">{label}</span>
                      <input
                        type="text"
                        inputMode="numeric"
                        pattern="[0-9۰-۹٠-٩]"
                        dir="ltr"
                        maxLength={1}
                        value={digit ? toPersianNumber(digit) : ""}
                        onChange={(event) => handleDigitChange(power, event.target.value)}
                        onFocus={(event) => event.currentTarget.select()}
                        aria-label={`رقم ${label}`}
                        autoComplete="off"
                      />
                      {showDigitValues && <span className="place-value-smart__digit-value" dir="ltr">{digit ? formatPersianPlaceValueNumber(placeValue) : "—"}</span>}
                    </label>
                  );
                })}
              </div>
            </section>
          ))}
        </div>
      </div>

      <div className="place-value-smart__zoom" aria-label="بزرگ‌نمایی جدول">
        <span>بزرگ‌نمایی جدول</span>
        <button className="place-value-smart__icon-button" type="button" onClick={() => changeZoom(-0.1)} disabled={zoom <= 0.75} aria-label="کوچک‌نمایی جدول"><ZoomOut size={18} /></button>
        <input
          type="range"
          min="0.75"
          max="1.5"
          step="0.05"
          value={zoom}
          onChange={(event) => setZoom(Number(event.target.value))}
          aria-label="میزان بزرگ‌نمایی جدول"
        />
        <button className="place-value-smart__icon-button" type="button" onClick={() => changeZoom(0.1)} disabled={zoom >= 1.5} aria-label="بزرگ‌نمایی جدول"><ZoomIn size={18} /></button>
        <output dir="ltr">{toPersianNumber(Math.round(zoom * 100))}٪</output>
      </div>

      <div className="place-value-smart__actions" aria-label="ابزارهای آموزشی جدول">
        <button className={`place-value-smart__button ${showDigitValues ? "is-active" : ""}`} type="button" aria-pressed={showDigitValues} onClick={() => setShowDigitValues((shown) => !shown)}>
          {showDigitValues ? <EyeOff size={17} /> : <Eye size={17} />} {showDigitValues ? "پنهان کردن ارزش رقم‌ها" : "نمایش ارزش هر رقم"}
        </button>
        <button className={`place-value-smart__button ${showWords ? "is-active" : ""}`} type="button" aria-pressed={showWords} onClick={() => setShowWords((shown) => !shown)}>
          {showWords ? <EyeOff size={17} /> : <Eye size={17} />} {showWords ? "پنهان کردن عدد به حروف" : "نمایش عدد به حروف"}
        </button>
        <button className={`place-value-smart__button ${showExpanded ? "is-active" : ""}`} type="button" aria-pressed={showExpanded} onClick={() => setShowExpanded((shown) => !shown)}>
          {showExpanded ? <EyeOff size={17} /> : <Plus size={17} />} {showExpanded ? "بستن تجزیه" : "تجزیه عدد به ارزش مکانی"}
        </button>
        {teacherAnswer && (
          <>
            {hiddenTeacherAnswer ? (
              <button className="place-value-smart__button place-value-smart__button--answer" type="button" onClick={revealAnswer}><Eye size={17} /> نمایش پاسخ</button>
            ) : (
              <button className="place-value-smart__button place-value-smart__button--answer" type="button" onClick={hideAnswer}><EyeOff size={17} /> پنهان کردن پاسخ</button>
            )}
            {hiddenTeacherAnswer && <button className="place-value-smart__button place-value-smart__button--check" type="button" onClick={checkAnswer}><Check size={17} /> بررسی پاسخ دانش‌آموز</button>}
          </>
        )}
        <button className="place-value-smart__button place-value-smart__button--clear" type="button" onClick={clearTable}><Trash2 size={17} /> پاک کردن جدول</button>
      </div>

      {feedback && <p className={`place-value-smart__feedback ${feedback.startsWith("آفرین") ? "is-correct" : ""}`} role="status">{feedback}</p>}

      <section className="place-value-smart__results" aria-live="polite" aria-label="نتیجه عدد ساخته‌شده">
        <div className="place-value-smart__result-main">
          <span>عدد ساخته‌شده</span>
          <strong dir="ltr">{hiddenTeacherAnswer ? "پاسخ معلم پنهان است" : formattedNumber}</strong>
          {hiddenTeacherAnswer && <small>خانه‌ها را کامل کنید و سپس پاسخ را بررسی کنید.</small>}
        </div>
        {!hiddenTeacherAnswer && showWords && (
          <div className="place-value-smart__result-card">
            <span>عدد به حروف</span>
            <strong>{words}</strong>
          </div>
        )}
        {!hiddenTeacherAnswer && showExpanded && (
          <div className="place-value-smart__result-card place-value-smart__result-card--expanded">
            <span>تجزیهٔ عدد به ارزش مکانی</span>
            <strong dir="rtl">{expandedTerms.length ? expandedTerms.map((term) => term.value).join(" + ") : "۰"}</strong>
            {expandedTerms.length > 0 && <small>{expandedTerms.map((term) => term.text).join("، ")}</small>}
          </div>
        )}
      </section>
      <p className="place-value-smart__hint">برای نمونه، رقم ۵ در خانهٔ دهگان هزار ارزش ۵۰٬۰۰۰ دارد. صفرها جایگاه رقم‌های دیگر را نگه می‌دارند.</p>
    </section>
  );
}
