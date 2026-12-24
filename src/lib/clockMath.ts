export type ClockTime = { hour: number; minute: number; second?: number };

export const normalizeTime = (total: number): ClockTime => {
  const minutes = ((Math.round(total) % 720) + 720) % 720;
  const rawHour = Math.floor(minutes / 60);
  return { hour: rawHour === 0 ? 12 : rawHour, minute: minutes % 60 };
};

const fa = (value: number) => String(value).replace(/[0-9]/g, (digit) => "۰۱۲۳۴۵۶۷۸۹"[Number(digit)]);

export function timeToLabel({ hour, minute, second }: ClockTime) {
  const base = `${fa(hour).padStart(2, "۰")}:${fa(minute).padStart(2, "۰")}`;
  return second === undefined ? base : `${base}:${fa(second).padStart(2, "۰")}`;
}

export function timeToReading({ hour, minute }: ClockTime) {
  if (minute === 0) return `ساعت ${fa(hour)} تمام است`;
  if (minute === 15) return `یک ربع از ساعت ${fa(hour)} گذشته است`;
  if (minute === 30) return `ساعت ${fa(hour)} و نیم است`;
  if (minute === 45) return `یک ربع به ساعت ${fa(hour === 12 ? 1 : hour + 1)} مانده است`;
  return `ساعت ${fa(hour)} و ${fa(minute)} دقیقه است`;
}

/** Accepts Persian, Arabic-Indic, or Latin digits in a digital-time answer. */
export function matchesClockAnswer(answer: string, target: ClockTime) {
  const normalized = answer
    .replace(/[۰-۹]/g, (digit) => String("۰۱۲۳۴۵۶۷۸۹".indexOf(digit)))
    .replace(/[٠-٩]/g, (digit) => String("٠١٢٣٤٥٦٧٨٩".indexOf(digit)))
    .replace(/[：﹕]/g, ":")
    .trim();
  const match = /^(\d{1,2})\s*:\s*(\d{1,2})$/.exec(normalized);
  if (!match) return false;
  const hour = Number(match[1]);
  const minute = Number(match[2]);
  return hour >= 1 && hour <= 12 && minute >= 0 && minute <= 59 && hour === target.hour && minute === target.minute;
}
