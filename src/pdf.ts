import { jsPDF } from 'jspdf'
import { pageGeometry, type Run } from './layout'
import { inkTile, dotsPerMm } from './ink'
import type { Settings } from './settings'

export function createPdf(runs: Run[], settings: Settings, test = false): Blob {
  const page = pageGeometry(settings)
  const pdf = new jsPDF({
    unit: 'mm',
    format: [page.width, page.height],
    orientation: page.width > page.height ? 'landscape' : 'portrait',
    compress: true,
    precision: 6,
  })
  const [originX, originY] = page.point(0, 0)
  function paint(
    left: number,
    top: number,
    right: number,
    bottom: number,
    draw: (ctx: CanvasRenderingContext2D) => void,
  ) {
    const canvas = document.createElement('canvas')
    canvas.width = Math.ceil((right - left) * dotsPerMm)
    canvas.height = Math.ceil((bottom - top) * dotsPerMm)
    const ctx = canvas.getContext('2d')!
    ctx.scale(dotsPerMm, dotsPerMm)
    ctx.translate(originX - left, originY - top)
    ctx.rotate((settings.rotation * Math.PI) / 180)
    draw(ctx)
    pdf.addImage(
      canvas.toDataURL('image/png'),
      'PNG',
      left,
      top,
      canvas.width / dotsPerMm,
      canvas.height / dotsPerMm,
      undefined,
      'FAST',
    )
  }
  // Render each line as a small transparent tile. This retains browser bidi shaping
  // without encoding millions of empty pixels on each production cheque.
  for (const run of runs) {
    const tile = inkTile(run)
    const a = page.point(tile.x, tile.y),
      b = page.point(tile.x + tile.width, tile.y + tile.height)
    paint(
      Math.min(a[0], b[0]),
      Math.min(a[1], b[1]),
      Math.max(a[0], b[0]),
      Math.max(a[1], b[1]),
      (ctx) =>
        ctx.drawImage(tile.canvas, tile.x, tile.y, tile.width, tile.height),
    )
  }
  if (test) {
    function marker(
      left: number,
      top: number,
      right: number,
      bottom: number,
      draw: (ctx: CanvasRenderingContext2D) => void,
    ) {
      const a = page.point(left, top),
        b = page.point(right, bottom)
      paint(
        Math.min(a[0], b[0]),
        Math.min(a[1], b[1]),
        Math.max(a[0], b[0]),
        Math.max(a[1], b[1]),
        draw,
      )
    }
    marker(0, 0, 40, 10, (ctx) => {
      ctx.lineWidth = 0.22
      ctx.beginPath()
      ctx.moveTo(2, 8)
      ctx.lineTo(2, 2)
      ctx.lineTo(12, 2)
      ctx.stroke()
      ctx.fillStyle = 'black'
      ctx.font = 'bold 3px sans-serif'
      ctx.fillText('TEST PRINT', 5, 7)
    })
    marker(3, settings.height - 12, 57, settings.height - 3, (ctx) => {
      ctx.font = '2.5px sans-serif'
      ctx.fillText('50 mm', 25, settings.height - 7)
      ctx.lineWidth = 0.22
      ctx.beginPath()
      const rulerY = settings.height - 5
      ctx.moveTo(5, rulerY)
      ctx.lineTo(55, rulerY)
      for (let i = 0; i <= 50; i += 5) {
        ctx.moveTo(5 + i, rulerY)
        ctx.lineTo(5 + i, rulerY - (i % 10 ? 1 : 2))
      }
      ctx.stroke()
    })
  }
  return pdf.output('blob')
}
export function downloadBlob(blob: Blob, name: string) {
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = name
  link.click()
  setTimeout(() => URL.revokeObjectURL(url), 60000)
}
