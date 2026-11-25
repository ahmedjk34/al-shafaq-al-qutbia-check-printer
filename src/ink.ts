import type { Measure, Run } from './layout'
export const printFont = '"Cheque Arabic", "Cheque Latin", sans-serif'
export async function loadPrintFonts() {
  await Promise.all([
    document.fonts.load('16px "Cheque Arabic"', 'شيك'),
    document.fonts.load('16px "Cheque Latin"', 'Cheque'),
  ])
}
function style(
  context: CanvasRenderingContext2D,
  size: number,
  dir: Run['direction'],
) {
  context.font = size + 'px ' + printFont
  context.textAlign = 'left'
  context.textBaseline = 'alphabetic'
  context.direction = dir
}
export function browserMeasure(): Measure {
  const ctx = document.createElement('canvas').getContext('2d')!
  // Measure at high resolution to avoid rounding sub-millimetre glyph widths.
  return (text, size, dir) => {
    style(ctx, size * 100, dir)
    const m = ctx.measureText(text)
    return {
      width: m.width / 100,
      left: m.actualBoundingBoxLeft / 100,
      right: m.actualBoundingBoxRight / 100,
      up: m.actualBoundingBoxAscent / 100,
      down: m.actualBoundingBoxDescent / 100,
    }
  }
}
export const dotsPerMm = 600 / 25.4
type InkTile = {
  canvas: HTMLCanvasElement
  x: number
  y: number
  width: number
  height: number
}
const tiles = new WeakMap<Run, InkTile>()
// Shape once on an upright pixel grid. Rotating the font context itself can
// change hinting and inter-glyph spacing in Firefox.
export function inkTile(run: Run): InkTile {
  const cached = tiles.get(run)
  if (cached) return cached
  const m = browserMeasure()(run.text, run.size, run.direction)
  const pad = 0.35
  const canvas = document.createElement('canvas')
  canvas.width = Math.ceil((m.left + m.right + 2 * pad) * dotsPerMm)
  canvas.height = Math.ceil((m.up + m.down + 2 * pad) * dotsPerMm)
  const ctx = canvas.getContext('2d')!
  ctx.scale(dotsPerMm, dotsPerMm)
  ctx.translate(m.left + pad, m.up + pad)
  ctx.scale(0.01, 0.01)
  style(ctx, run.size * 100, run.direction)
  ctx.fillText(run.text, 0, 0)
  const tile = {
    canvas,
    x: run.x - m.left - pad,
    y: run.y - m.up - pad,
    width: canvas.width / dotsPerMm,
    height: canvas.height / dotsPerMm,
  }
  tiles.set(run, tile)
  return tile
}
export function drawRuns(ctx: CanvasRenderingContext2D, runs: Run[]) {
  for (const run of runs) {
    const tile = inkTile(run)
    ctx.drawImage(tile.canvas, tile.x, tile.y, tile.width, tile.height)
  }
}
