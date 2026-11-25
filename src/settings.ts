export const fieldIds = ['date', 'name', 'words', 'dinars', 'fils'] as const
export type Field = (typeof fieldIds)[number]
export type Adjustment = { x: number; y: number; font: number }
export type Settings = Adjustment & {
  version: 1
  width: number
  height: number
  rotation: 0 | 90 | 180 | 270
  mode: 'custom' | 'a5'
  a5X: number
  a5Y: number
  fields: Record<Field, Adjustment>
}
export function defaults(): Settings {
  const fields = Object.fromEntries(
    fieldIds.map((id) => [id, { x: 0, y: 0, font: 0 }]),
  ) as Settings['fields']
  return {
    version: 1,
    width: 165,
    height: 80,
    x: 0,
    y: 0,
    font: 0,
    rotation: 90,
    mode: 'custom',
    a5X: 0,
    a5Y: 0,
    fields,
  }
}
const record = (v: unknown): v is Record<string, unknown> =>
  typeof v === 'object' && v !== null && !Array.isArray(v)
const bounded = (v: unknown, min: number, max: number) =>
  typeof v === 'number' && Number.isFinite(v) && v >= min && v <= max
function adjustment(v: Record<string, unknown>) {
  return (
    bounded(v.x, -50, 50) && bounded(v.y, -50, 50) && bounded(v.font, -4, 4)
  )
}
export function validateSettings(v: unknown): v is Settings {
  if (!record(v) || Object.keys(v).some((k) => !Object.hasOwn(defaults(), k)))
    return false
  const fields = v.fields
  return (
    v.version === 1 &&
    bounded(v.width, 145, 185) &&
    bounded(v.height, 70, 90) &&
    (v.mode === 'custom' || v.mode === 'a5') &&
    [0, 90, 180, 270].some((r) => r === v.rotation) &&
    bounded(v.a5X, -150, 150) &&
    bounded(v.a5Y, -210, 210) &&
    adjustment(v) &&
    record(fields) &&
    Object.keys(fields).length === fieldIds.length &&
    fieldIds.every((id) => {
      const a = fields[id]
      return record(a) && Object.keys(a).length === 3 && adjustment(a)
    })
  )
}
export const settingsKey = 'ajib.calibration.v1'
export function readSettings(): Settings {
  try {
    const s: unknown = JSON.parse(localStorage.getItem(settingsKey) || 'null')
    if (validateSettings(s)) return s
  } catch {
    /* Use the measured defaults. */
  }
  return defaults()
}
