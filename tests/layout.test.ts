import { it, expect } from 'vitest'
import { defaults, validateSettings } from '../src/settings'
import { layout, pageGeometry, type Measure } from '../src/layout'
const measure: Measure = (text, size) => ({
  width: text.length * size * 0.5,
  left: 0,
  right: text.length * size * 0.5,
  up: size * 0.72,
  down: size * 0.17,
})
const values = {
  date: '01/12/2026',
  name: 'Example',
  words: 'ألف ومائة دينار أردني',
  dinars: '100',
  fils: '005',
}
it('places each numeric cell under its physical heading', () => {
  const result = layout(values, defaults(), measure)
  expect(result.errors).toEqual([])
  expect(result.runs.find((r) => r.id === 'dinars')!.x).toBeLessThan(
    result.runs.find((r) => r.id === 'fils')!.x,
  )
})
it.each([0, 90, 180, 270] as const)(
  'keeps the page bounds for rotation %s',
  (rotation) => {
    const s = { ...defaults(), rotation }
    const page = pageGeometry(s)
    expect(page.width).toBe(rotation % 180 ? 80 : 165)
    expect(layout(values, s, measure).errors).toEqual([])
  },
)
it('blocks overflow and shifts into protected areas', () => {
  const s = defaults()
  expect(
    layout({ ...values, name: 'x'.repeat(500) }, s, measure).errors,
  ).toContain('name')
  s.fields.words.y = 35
  expect(layout(values, s, measure).errors).toContain('words')
})
it('rejects partial, non-finite and unknown imported settings', () => {
  const s = defaults()
  expect(validateSettings(s)).toBe(true)
  expect(validateSettings({ ...s, fields: {} })).toBe(false)
  expect(validateSettings({ ...s, x: Infinity })).toBe(false)
  expect(validateSettings({ ...s, beneficiary: 'sample' })).toBe(false)
})
it('wraps words onto a second independently positioned line and refuses a third', () => {
  const text = Array(12).fill('مثالي').join(' ')
  const fine = layout({ ...values, words: text }, defaults(), measure)
  expect(fine.errors).toEqual([])
  const lines = fine.runs.filter((r) => r.id === 'words')
  expect(lines.length).toBe(2)
  expect(lines[0].y).toBeLessThan(lines[1].y)
  expect(lines.map((r) => r.text).join(' ')).toBe(text)
  expect(
    layout({ ...values, words: text.repeat(10) }, defaults(), measure).errors,
  ).toContain('words')
})
it('maps page-axis offsets after rotation and detects off-page A5 placement', () => {
  const s = defaults()
  const center = (settings: typeof s) => {
    const run = layout(values, settings, measure).runs.find(
      (r) => r.id === 'dinars',
    )!
    return pageGeometry(settings).point(run.x, run.y)
  }
  const [x, y] = center(s)
  s.x = 0.5
  s.y = 0.1
  expect(center(s)[0]).toBeCloseTo(x + 0.5)
  expect(center(s)[1]).toBeCloseTo(y + 0.1)
  s.mode = 'a5'
  s.a5X = 145
  expect(layout(values, s, measure).errors).toContain('dinars')
})

it.each(['37954', '0', '999999999'])(
  'fits #%s# in the dinar cell with the saved A5 placement',
  (dinars) => {
    const settings = { ...defaults(), mode: 'a5' as const, a5Y: -22.5 }
    const { runs, errors } = layout({ ...values, dinars }, settings, measure)
    expect(errors).toEqual([])
    const run = runs.find((r) => r.id === 'dinars')!
    expect(run.text).toBe(`#${dinars}#`)
    expect(runs.find((r) => r.id === 'fils')?.text).toBe('005')
    const center = run.x + measure(run.text, run.size, run.direction).width / 2
    expect(pageGeometry(settings).point(center, run.y)[1]).toBeCloseTo(
      (((673 + 846) / 2) * 165) / 950,
    )
  },
)
