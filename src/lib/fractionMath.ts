export type FractionOperation = "add" | "subtract" | "multiply" | "divide";
export type FractionResult = { numerator: number; denominator: number };

const toLatinDigits = (value: string) => value
  .replace(/[۰-۹]/g, (digit) => String("۰۱۲۳۴۵۶۷۸۹".indexOf(digit)))
  .replace(/[٠-٩]/g, (digit) => String("٠١٢٣٤٥٦٧٨٩".indexOf(digit)));

/** Accept a typed non-negative integer in Latin, Persian, or Arabic-Indic digits. */
export function parseFractionInteger(value: string, max = 999): number | null {
  const normalized = toLatinDigits(value.trim());
  if (!/^\d{1,3}$/.test(normalized)) return null;
  const parsed = Number(normalized);
  return Number.isSafeInteger(parsed) && parsed <= max ? parsed : null;
}

function gcd(a: number, b: number): number {
  let left = Math.abs(a), right = Math.abs(b);
  while (right !== 0) [left, right] = [right, left % right];
  return left || 1;
}

/** Compute and reduce a pair of proper/improper fractions; null means invalid input. */
export function calculateFraction(
  leftNumerator: number,
  leftDenominator: number,
  rightNumerator: number,
  rightDenominator: number,
  operation: FractionOperation,
): FractionResult | null {
  const inputs = [leftNumerator, leftDenominator, rightNumerator, rightDenominator];
  if (!inputs.every(Number.isSafeInteger) || leftNumerator < 0 || rightNumerator < 0 || leftDenominator <= 0 || rightDenominator <= 0) return null;

  let numerator: number;
  let denominator: number;
  if (operation === "add" || operation === "subtract") {
    numerator = operation === "add"
      ? leftNumerator * rightDenominator + rightNumerator * leftDenominator
      : leftNumerator * rightDenominator - rightNumerator * leftDenominator;
    denominator = leftDenominator * rightDenominator;
  } else if (operation === "multiply") {
    numerator = leftNumerator * rightNumerator;
    denominator = leftDenominator * rightDenominator;
  } else {
    if (rightNumerator === 0) return null;
    numerator = leftNumerator * rightDenominator;
    denominator = leftDenominator * rightNumerator;
  }

  if (!Number.isSafeInteger(numerator) || !Number.isSafeInteger(denominator) || denominator === 0) return null;
  if (denominator < 0) { numerator = -numerator; denominator = -denominator; }
  const divisor = gcd(numerator, denominator);
  return { numerator: numerator / divisor, denominator: denominator / divisor };
}
