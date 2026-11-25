import { dotsPerMm, drawRuns } from './ink'
import { pageGeometry, type Run } from './layout'
import type { Settings } from './settings'

let clearPreviousSheet: (() => void) | undefined

export function printCheque(runs: Run[], settings: Settings) {
  clearPreviousSheet?.()
  const page = pageGeometry(settings)
  const sheet = document.createElement('canvas')
  sheet.id = 'cheque-print-sheet'
  sheet.style.display = 'none'
  sheet.width = Math.ceil(page.width * dotsPerMm)
  sheet.height = Math.ceil(page.height * dotsPerMm)
  const ctx = sheet.getContext('2d')!
  ctx.scale(sheet.width / page.width, sheet.height / page.height)
  const [x, y] = page.point(0, 0)
  ctx.translate(x, y)
  ctx.rotate((settings.rotation * Math.PI) / 180)
  drawRuns(ctx, runs)

  const style = document.createElement('style')
  style.media = 'print'
  style.textContent = `
    @page { size: ${page.width}mm ${page.height}mm; margin: 0 }
    html, body { margin: 0; padding: 0; background: white }
    body > :not(#cheque-print-sheet) { display: none !important }
    #cheque-print-sheet { display: block !important; position: absolute; top: 0; left: 0;
      width: ${page.width}mm; height: ${page.height}mm; max-width: none; }
  `
  document.head.append(style)
  document.body.append(sheet)
  function cleanup() {
    sheet.remove()
    style.remove()
    window.removeEventListener('afterprint', cleanup)
    clearPreviousSheet = undefined
  }
  clearPreviousSheet = cleanup
  window.addEventListener('afterprint', cleanup)
  try {
    window.print()
  } catch (error) {
    cleanup()
    throw error
  }
}
