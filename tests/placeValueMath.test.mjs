import test from 'node:test';
import assert from 'node:assert/strict';
import {
  PLACE_VALUE_MAX_DIGITS,
  digitsFromPlaceValueInput,
  formatPersianPlaceValueNumber,
  normalizePlaceValueInput,
  persianPlaceValueNumberInWords,
  placeValueDigitsToBigInt,
} from '../src/lib/placeValueMath.ts';

test('normalizes ASCII, Persian, and Arabic-Indic digits and grouping separators', () => {
  assert.equal(normalizePlaceValueInput('123,456'), '123456');
  assert.equal(normalizePlaceValueInput('۱۲۳٬۴۵۶'), '123456');
  assert.equal(normalizePlaceValueInput('١٢٣،٤٥٦'), '123456');
  assert.equal(normalizePlaceValueInput(' ۱۲۳ ۴۵۶ '), '123456');
  assert.equal(normalizePlaceValueInput('000000000001'), '000000000001');
});

test('rejects empty, unsupported, overlong, and out-of-range input', () => {
  for (const input of ['', ' , ٬ ', '12.3', '-1', '1e3', '۱۲۳abc', '123\t456']) {
    assert.equal(normalizePlaceValueInput(input), null, `expected ${JSON.stringify(input)} to be rejected`);
  }
  assert.equal(normalizePlaceValueInput('1000000000000'), null);
  assert.equal(normalizePlaceValueInput('1234567890123'), null);
  assert.throws(() => digitsFromPlaceValueInput(''), RangeError);
});

test('maps entered digits into twelve least-significant-first positions', () => {
  assert.equal(PLACE_VALUE_MAX_DIGITS, 12);
  assert.deepEqual(digitsFromPlaceValueInput('۱۲۳۴'), ['4', '3', '2', '1', '', '', '', '', '', '', '', '']);
  assert.deepEqual(digitsFromPlaceValueInput('0'), ['0', '', '', '', '', '', '', '', '', '', '', '']);
});

test('forms exact integers from least-significant-first digit cells', () => {
  assert.equal(placeValueDigitsToBigInt(['3', '2', '1']), 123n);
  assert.equal(placeValueDigitsToBigInt(['9', '', '1']), 109n);
  assert.equal(placeValueDigitsToBigInt(Array(12).fill('')), 0n);
  assert.equal(placeValueDigitsToBigInt(['9', '9', '9', '9', '9', '9', '9', '9', '9', '9', '9', '9']), 999_999_999_999n);
  assert.throws(() => placeValueDigitsToBigInt(['1', '١']), TypeError);
  assert.throws(() => placeValueDigitsToBigInt(Array(13).fill('1')), RangeError);
});

test('formats thousands in three-digit groups using U+066C and Persian digits', () => {
  assert.equal(formatPersianPlaceValueNumber(0n), '۰');
  assert.equal(formatPersianPlaceValueNumber(1234567n), '۱٬۲۳۴٬۵۶۷');
  assert.equal(formatPersianPlaceValueNumber('۹۹۹٬۹۹۹٬۹۹۹٬۹۹۹'), '۹۹۹٬۹۹۹٬۹۹۹٬۹۹۹');
  assert.equal(formatPersianPlaceValueNumber(1000), '۱٬۰۰۰');
  assert.throws(() => formatPersianPlaceValueNumber(Number.MAX_SAFE_INTEGER), RangeError);
});

test('spells Persian cardinal values through billions', () => {
  const cases = [
    [0n, 'صفر'],
    [10n, 'ده'],
    [21n, 'بیست و یک'],
    [105n, 'صد و پنج'],
    [1000n, 'هزار'],
    [50000n, 'پنجاه هزار'],
    [1234567n, 'یک میلیون و دویست و سی و چهار هزار و پانصد و شصت و هفت'],
    [999999999999n, 'نهصد و نود و نه میلیارد و نهصد و نود و نه میلیون و نهصد و نود و نه هزار و نهصد و نود و نه'],
  ];
  for (const [value, expected] of cases) {
    assert.equal(persianPlaceValueNumberInWords(value), expected);
  }
  assert.throws(() => persianPlaceValueNumberInWords(-1n), RangeError);
  assert.throws(() => persianPlaceValueNumberInWords(1_000_000_000_000n), RangeError);
});
