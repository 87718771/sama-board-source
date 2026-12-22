export const PLACE_VALUE_MAX_DIGITS = 12;

const PLACE_VALUE_MAX = 999_999_999_999n;
const PERSIAN_DIGITS = "۰۱۲۳۴۵۶۷۸۹";
const SMALL_NUMBERS = [
  "", "یک", "دو", "سه", "چهار", "پنج", "شش", "هفت", "هشت", "نه",
  "ده", "یازده", "دوازده", "سیزده", "چهارده", "پانزده", "شانزده", "هفده", "هجده", "نوزده",
];
const TENS = ["", "", "بیست", "سی", "چهل", "پنجاه", "شصت", "هفتاد", "هشتاد", "نود"];
const HUNDREDS = ["", "صد", "دویست", "سیصد", "چهارصد", "پانصد", "ششصد", "هفتصد", "هشتصد", "نهصد"];
const GROUP_NAMES = ["", "هزار", "میلیون", "میلیارد"];

/** Convert the supported Persian and Arabic-Indic decimal digits to ASCII. */
function toAsciiDigit(character: string): string | null {
  const code = character.codePointAt(0)!;
  if (code >= 0x30 && code <= 0x39) return character;
  if (code >= 0x06f0 && code <= 0x06f9) return String(code - 0x06f0);
  if (code >= 0x0660 && code <= 0x0669) return String(code - 0x0660);
  return null;
}

/** Accept supported localized digits and grouping separators, returning ASCII digits. */
export function normalizePlaceValueInput(input: string): string | null {
  if (typeof input !== "string") return null;

  let normalized = "";
  for (const character of input) {
    if (character === "," || character === "\u060c" || character === "\u066c" || character === " ") continue;
    const digit = toAsciiDigit(character);
    if (digit === null) return null;
    normalized += digit;
  }

  if (normalized.length === 0 || normalized.length > PLACE_VALUE_MAX_DIGITS) return null;
  if (BigInt(normalized) > PLACE_VALUE_MAX) return null;
  return normalized;
}

/** Return the entered digits in least-significant-first table order. */
export function digitsFromPlaceValueInput(input: string): string[] {
  const normalized = normalizePlaceValueInput(input);
  if (normalized === null) throw new RangeError("Invalid place-value number");
  const reversed = [...normalized].reverse();
  return Array.from({ length: PLACE_VALUE_MAX_DIGITS }, (_, index) => reversed[index] ?? "");
}

/** Combine least-significant-first digit cells into an exact integer. */
export function placeValueDigitsToBigInt(digits: readonly string[]): bigint {
  if (digits.length > PLACE_VALUE_MAX_DIGITS) throw new RangeError("Too many place-value digits");

  let value = 0n;
  for (let index = digits.length - 1; index >= 0; index -= 1) {
    const digit = digits[index];
    if (digit === "") {
      value *= 10n;
    } else if (/^[0-9]$/.test(digit)) {
      value = value * 10n + BigInt(digit);
    } else {
      throw new TypeError("Each place-value cell must be empty or contain one ASCII digit");
    }
  }
  return value;
}

function toPlaceValueBigInt(value: bigint | number | string): bigint {
  let result: bigint;
  if (typeof value === "bigint") {
    result = value;
  } else if (typeof value === "number") {
    if (!Number.isSafeInteger(value)) throw new RangeError("Number must be a safe integer");
    result = BigInt(value);
  } else {
    const normalized = normalizePlaceValueInput(value);
    if (normalized === null) throw new RangeError("Invalid place-value number");
    result = BigInt(normalized);
  }

  if (result < 0n || result > PLACE_VALUE_MAX) throw new RangeError("Number is outside the place-value range");
  return result;
}

function persianDigits(value: string): string {
  return value.replace(/[0-9]/g, (digit) => PERSIAN_DIGITS[Number(digit)]);
}

/** Format a supported value with Persian digits and U+066C thousands separators. */
export function formatPersianPlaceValueNumber(value: bigint | number | string): string {
  const ascii = toPlaceValueBigInt(value).toString();
  const grouped = ascii.replace(/\B(?=(\d{3})+(?!\d))/g, "\u066c");
  return persianDigits(grouped);
}

function underOneThousandToWords(value: number): string {
  const parts: string[] = [];
  const hundreds = Math.floor(value / 100);
  const remainder = value % 100;
  if (hundreds > 0) parts.push(HUNDREDS[hundreds]);
  if (remainder >= 20) {
    parts.push(TENS[Math.floor(remainder / 10)]);
    if (remainder % 10 > 0) parts.push(SMALL_NUMBERS[remainder % 10]);
  } else if (remainder > 0) {
    parts.push(SMALL_NUMBERS[remainder]);
  }
  return parts.join(" و ");
}

/** Spell a supported non-negative value as a Persian cardinal number. */
export function persianPlaceValueNumberInWords(value: bigint | number | string): string {
  let remaining = toPlaceValueBigInt(value);
  if (remaining === 0n) return "صفر";

  const groups: string[] = [];
  for (let groupIndex = 3; groupIndex >= 0; groupIndex -= 1) {
    const groupValue = Number(remaining / (1000n ** BigInt(groupIndex)) % 1000n);
    if (groupValue === 0) continue;
    const groupWords = underOneThousandToWords(groupValue);
    if (groupIndex === 1 && groupValue === 1 && remaining < 1_000_000n) {
      groups.push(GROUP_NAMES[groupIndex]);
    } else {
      groups.push(groupIndex === 0 ? groupWords : `${groupWords} ${GROUP_NAMES[groupIndex]}`);
    }
  }
  return groups.join(" و ");
}
