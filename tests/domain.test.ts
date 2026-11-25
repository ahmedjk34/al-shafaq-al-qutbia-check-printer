import { expect, it } from 'vitest'
import {
  parseAmount,
  amountWords,
  printedDate,
  localToday,
} from '../src/domain'
it.each([
  ['0.001', 1],
  ['0.010', 10],
  ['0.100', 100],
  ['0.999', 999],
  ['100', 100000],
  ['100.5', 100500],
  ['100.005', 100005],
  ['١٬٢٥٠٫٥٠٠', 1250500],
  ['1,250.500', 1250500],
])('parses %s precisely', (input, value) =>
  expect(parseAmount(String(input))).toBe(value),
)
it.each(['0', '-1', '1.1234', '1,25', '12abc', '١2', '1e3', '1.2.3', ''])(
  'rejects %s',
  (input) => expect(parseAmount(input)).toBeNull(),
)
it.each([
  [1, 'فلس واحد'],
  [2, 'فلسان'],
  [3000, 'ثلاثة دنانير'],
  [1250500, 'ألف ومئتان وخمسون ديناراً أردنياً وخمسمائة فلس'],
  [2000000, 'ألفا دينار'],
  [1000000000, 'مليون دينار'],
])('writes %s fils', (value, words) =>
  expect(amountWords(Number(value))).toContain(words),
)
it('validates calendar dates', () => {
  expect(printedDate('2024-02-29')).toBe('29/02/2024')
  expect(printedDate('2026-02-29')).toBe('')
})
it.each([
  [1000, 'دينار أردني واحد'],
  [2000, 'ديناران أردنيان'],
  [10000, 'عشرة دنانير أردنية'],
  [11000, 'أحد عشر ديناراً أردنياً'],
  [21000, 'واحد وعشرون ديناراً أردنياً'],
  [100000, 'مائة دينار أردني'],
  [200000, 'مئتا دينار أردني'],
  [999000, 'تسعمائة وتسعة وتسعون ديناراً أردنياً'],
  [1000000, 'ألف دينار أردني'],
  [10000000, 'عشرة آلاف دينار أردني'],
  [100000000, 'مائة ألف دينار أردني'],
  [1250500, 'ألف ومئتان وخمسون ديناراً أردنياً وخمسمائة فلس'],
])('generates complete wording for %s', (fils, phrase) =>
  expect(amountWords(Number(fils))).toBe(phrase + ' فقط لا غير'),
)
it('preserves the magnitude of compound counts of thousands', () => {
  expect(amountWords(101000000)).toBe('مائة ألف وألف دينار أردني فقط لا غير')
  expect(amountWords(202000000)).toBe('مئتا ألف وألفا دينار أردني فقط لا غير')
})
it('uses the local calendar day on either side of midnight', () => {
  expect(localToday(new Date(2026, 10, 25, 23, 59))).toBe('2026-11-25')
  expect(localToday(new Date(2026, 10, 26, 0, 1))).toBe('2026-11-26')
  expect(printedDate('2031-01-01')).toBe('01/01/2031')
})
