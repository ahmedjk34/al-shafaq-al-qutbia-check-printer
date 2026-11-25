// Normalize one numeral family per amount so a mixed token cannot be misread.
export function parseAmount(raw: string): number | null {
  const input = raw.trim()
  const families = [/[0-9]/, /[٠-٩]/, /[۰-۹]/].filter((pattern) =>
    pattern.test(input),
  )
  if (families.length !== 1) return null
  const normalized = input
    .replace(/[٠-٩۰-۹]/g, (digit) => String(digit.charCodeAt(0) % 16))
    .replace(/٬/g, ',')
    .replace(/٫/g, '.')
  if (!/^(?:\d+|\d{1,3}(?:,\d{3})+)(?:\.\d{1,3})?$/.test(normalized))
    return null
  const [whole, fraction = ''] = normalized.replaceAll(',', '').split('.')
  const fils = Number(whole + fraction.padEnd(3, '0'))
  return fils > 0 && fils < 1_000_000_000_000 ? fils : null
}

const units = [
  '',
  'واحد',
  'اثنان',
  'ثلاثة',
  'أربعة',
  'خمسة',
  'ستة',
  'سبعة',
  'ثمانية',
  'تسعة',
]
const tens = [
  '',
  'عشرة',
  'عشرون',
  'ثلاثون',
  'أربعون',
  'خمسون',
  'ستون',
  'سبعون',
  'ثمانون',
  'تسعون',
]
const hundreds = [
  '',
  'مائة',
  'مئتان',
  'ثلاثمائة',
  'أربعمائة',
  'خمسمائة',
  'ستمائة',
  'سبعمائة',
  'ثمانمائة',
  'تسعمائة',
]
const join = (...parts: string[]) => parts.filter(Boolean).join(' و')

function small(n: number): string {
  if (n < 10) return units[n]
  if (n < 20)
    return ['عشرة', 'أحد عشر', 'اثنا عشر'][n - 10] ?? units[n - 10] + ' عشر'
  if (n < 100) return join(units[n % 10], tens[Math.floor(n / 10)])
  return join(hundreds[Math.floor(n / 100)], small(n % 100))
}

type Nouns = [single: string, dual: string, plural: string, accusative: string]
function counted(n: number, nouns: Nouns): string {
  const [single, dual, plural, accusative] = nouns
  if (n === 1) return single
  if (n === 2) return dual
  if (n % 100 === 0) return (n === 200 ? 'مئتا' : small(n)) + ' ' + single
  if (n > 100 && n % 100 <= 2)
    return join(small(n - (n % 100)), counted(n % 100, nouns))
  return small(n) + ' ' + (n % 100 <= 10 ? plural : accusative)
}

function currencyWords(n: number, isDinar: boolean): string {
  const nouns: Nouns = isDinar
    ? ['دينار أردني', 'ديناران أردنيان', 'دنانير أردنية', 'ديناراً أردنياً']
    : ['فلس', 'فلسان', 'فلوس', 'فلساً']
  const groups: string[] = []
  for (const [scale, labels] of [
    [1_000_000, ['مليون', 'مليونان', 'ملايين', 'مليوناً']],
    [1000, ['ألف', 'ألفان', 'آلاف', 'ألفاً']],
  ] as [number, Nouns][]) {
    const count = Math.floor(n / scale)
    if (count > 100 && count % 100 > 0 && count % 100 <= 10) {
      groups.push(
        counted(count - (count % 100), labels),
        counted(count % 100, labels),
      )
    } else if (count) groups.push(counted(count, labels))
    n %= scale
  }
  if (n) groups.push(n === 1 ? nouns[0] + ' واحد' : counted(n, nouns))
  else {
    const last = groups.pop()!
    groups.push(last.replace(/ان$/, 'ا').replace(/اً$/, '') + ' ' + nouns[0])
  }
  return join(...groups)
}

export function amountWords(total: number): string {
  if (!Number.isSafeInteger(total) || total <= 0 || total >= 1_000_000_000_000)
    return ''
  const dinars = Math.floor(total / 1000),
    fils = total % 1000
  return (
    join(
      dinars ? currencyWords(dinars, true) : '',
      fils ? currencyWords(fils, false) : '',
    ) + ' فقط لا غير'
  )
}

export function localToday(date = new Date()) {
  return [
    date.getFullYear(),
    String(date.getMonth() + 1).padStart(2, '0'),
    String(date.getDate()).padStart(2, '0'),
  ].join('-')
}
export function printedDate(value: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return ''
  const date = new Date(value + 'T12:00:00')
  return localToday(date) === value ? value.split('-').reverse().join('/') : ''
}
