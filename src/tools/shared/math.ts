import { toPersianNumber } from "../../data/grades";

export const clamp = (value: number, min: number, max: number) =>
  Math.min(Math.max(value, min), max);

export const gcd = (a: number, b: number): number => {
  let x = Math.abs(a);
  let y = Math.abs(b);
  while (y) {
    [x, y] = [y, x % y];
  }
  return x || 1;
};

export const simplifyRatio = (a: number, b: number) => {
  const divisor = gcd(a, b);
  return [a / divisor, b / divisor] as const;
};

export const formatDecimal = (
  whole: number,
  tenths: number,
  hundredths: number,
) => toPersianNumber(`${whole}.${tenths}${hundredths}`).replace(".", "٫");

export const formatNumber = (value: number) =>
  toPersianNumber(new Intl.NumberFormat("en-US").format(value).replace(/,/g, "٬"));

const numberWords = [
  "صفر",
  "یک",
  "دو",
  "سه",
  "چهار",
  "پنج",
  "شش",
  "هفت",
  "هشت",
  "نه",
  "ده",
  "یازده",
  "دوازده",
  "سیزده",
  "چهارده",
  "پانزده",
  "شانزده",
  "هفده",
  "هجده",
  "نوزده",
  "بیست",
];

export const numberWord = (value: number) => numberWords[value] ?? toPersianNumber(value);

export const pluralUnit = (count: number, unit: string) => {
  if (count === 0) return `بدون ${unit}`;
  return `${toPersianNumber(count)} ${unit}`;
};

export const percentToFraction = (percent: number) => {
  const divisor = gcd(percent, 100);
  return [percent / divisor, 100 / divisor] as const;
};
