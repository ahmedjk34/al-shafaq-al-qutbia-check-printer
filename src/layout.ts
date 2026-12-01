import { fieldIds, type Field, type Settings } from './settings'
// Usable writing rectangles traced on the upright 950 × 476 reference.
// Keeping the source measurements here makes the field map auditable.
type Box = [left: number, top: number, right: number, bottom: number]
const regions: Record<Field, Box[]> = {
  date: [[48, 90, 222, 114]],
  name: [[33, 152, 886, 183]],
  words: [
    [106, 196, 583, 228],
    [18, 239, 583, 271],
  ],
  dinars: [[673, 231, 846, 272]],
  fils: [[852, 231, 924, 272]],
}
export type Values = Record<Field, string>
export type Run = {
  id: Field
  text: string
  x: number
  y: number
  size: number
  direction: 'rtl' | 'ltr'
}
export type Measure = (
  text: string,
  size: number,
  dir: Run['direction'],
) => { width: number; left: number; right: number; up: number; down: number }
export function pageGeometry(s: Settings) {
  const quarter = s.rotation % 180 === 90
  const w = quarter ? s.height : s.width,
    h = quarter ? s.width : s.height
  const width = s.mode === 'a5' ? 148 : w,
    height = s.mode === 'a5' ? 210 : h
  const ox = s.mode === 'a5' ? (148 - w) / 2 + s.a5X : 0,
    oy = s.mode === 'a5' ? (210 - h) / 2 + s.a5Y : 0
  function point(x: number, y: number) {
    switch (s.rotation) {
      case 90:
        return [ox + s.height - y, oy + x]
      case 180:
        return [ox + s.width - x, oy + s.height - y]
      case 270:
        return [ox + y, oy + s.width - x]
      default:
        return [ox + x, oy + y]
    }
  }
  return { width, height, point }
}
function linesFor(
  text: string,
  widths: number[],
  width: (s: string) => number,
) {
  if (width(text) <= widths[0]) return [text]
  if (widths.length === 1) return []
  const words = text.split(/\s+/u)
  let end = 0
  while (
    end < words.length &&
    width(words.slice(0, end + 1).join(' ')) <= widths[0]
  )
    end++
  if (!end || width(words.slice(end).join(' ')) > widths[1]) return []
  return [words.slice(0, end).join(' '), words.slice(end).join(' ')]
}
export function layout(values: Values, s: Settings, measure: Measure) {
  const runs: Run[] = [],
    errors: Field[] = []
  const page = pageGeometry(s)
  // Convert driver/page axis corrections back into natural cheque coordinates.
  const [dx, dy] = {
    0: [s.x, s.y],
    90: [s.y, -s.x],
    180: [-s.x, -s.y],
    270: [-s.y, s.x],
  }[s.rotation]
  for (const id of fieldIds) {
    const value = values[id].trim()
    if (!value) continue
    const text = id === 'dinars' ? `#${value}#` : value
    const boxes = regions[id].map(([l, t, r, b]) => [
      (l * s.width) / 950,
      (t * s.height) / 476,
      (r * s.width) / 950,
      (b * s.height) / 476,
    ])
    const a = s.fields[id]
    const dir: Run['direction'] =
      id === 'words' ||
      (id === 'name' && /^[^\p{L}]*\p{Script=Arabic}/u.test(text))
        ? 'rtl'
        : 'ltr'
    let fitted = false
    for (
      let size = Math.max(2.4, 3.8 + ((a.font + s.font) * 25.4) / 72);
      size >= 2.399;
      size = Math.max(2.4, size - 0.1)
    ) {
      const lines = linesFor(
        text,
        boxes.map((b) => b[2] - b[0]),
        (str) => measure(str, size, dir).width,
      )
      const candidates: Run[] = []
      for (const [index, line] of lines.entries()) {
        const [l, t, r, b] = boxes[index]
        const m = measure(line, size, dir)
        const center = id === 'dinars' || id === 'fils' || id === 'date'
        const inset = Math.min(2, Math.max(0, (r - l - m.width) / 2))
        const x =
          (center
            ? (l + r - m.width) / 2
            : dir === 'rtl'
              ? r - m.width - inset
              : l + inset) +
          a.x +
          dx
        const y = (t + b + m.up - m.down) / 2 + a.y + dy
        const left = x - m.left,
          right = x + m.right,
          top = y - m.up,
          bottom = y + m.down
        // The whitelist of measured writable rectangles excludes all protected stock.
        const corners = [page.point(left, top), page.point(right, bottom)]
        if (
          left < l - 0.015 ||
          right > r + 0.015 ||
          top < t ||
          bottom > b ||
          corners.some(
            ([px, py]) =>
              px < 0 || py < 0 || px > page.width || py > page.height,
          )
        )
          break
        candidates.push({ id, text: line, x, y, size, direction: dir })
      }
      if (lines.length && candidates.length === lines.length) {
        runs.push(...candidates)
        fitted = true
        break
      }
      if (size <= 2.4) break
    }
    if (!fitted) errors.push(id)
  }
  return { runs, errors }
}
