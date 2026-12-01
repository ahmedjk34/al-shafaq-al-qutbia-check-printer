import { defaults } from '../src/settings'
import { expect, test } from '@playwright/test'
import { readFile } from 'node:fs/promises'
import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs'
test('exports an exact-size single cheque after wording review and preserves privacy', async ({
  page,
}) => {
  const external: string[] = []
  page.on('request', (req) => {
    if (
      req.url().startsWith('http') &&
      !req.url().startsWith('http://127.0.0.1:4173/')
    )
      external.push(req.url())
  })
  await page.goto('/')
  await page.getByRole('button', { name: 'English' }).click()
  await page.getByLabel('Cheque date').fill('2026-12-01')
  await page.getByLabel('Beneficiary').fill('شركة Example (JOD)')
  await page.getByLabel('Amount (JOD)').fill('100.005')
  await page
    .getByLabel('Amount in words')
    .fill('مئة دينار أردني وخمسة فلوس فقط لا غير')
  const download = page.getByRole('button', { name: 'Download PDF' })
  await expect(download).toBeDisabled()
  await page.getByLabel('I reviewed the edited wording').check()
  const pending = page.waitForEvent('download')
  const started = Date.now()
  await download.click()
  const path = await (await pending).path()
  test.info().annotations.push({
    type: 'PDF download latency',
    description: String(Date.now() - started) + ' ms',
  })
  const preview = await page.locator('.paper canvas').evaluate((el) => {
    const canvas = el as HTMLCanvasElement
    const ctx = canvas.getContext('2d')!
    const data = ctx.getImageData(0, 0, canvas.width, canvas.height).data
    const ink: number[] = []
    for (let y = 0; y < canvas.height; y += 2)
      for (let x = 0; x < canvas.width; x += 2) {
        if (data[(y * canvas.width + x) * 4 + 3] > 160)
          ink.push(x / canvas.width, y / canvas.height)
      }
    return ink
  })
  const pdf = await getDocument({
    data: new Uint8Array(await readFile(path!)),
    useSystemFonts: false,
  }).promise
  expect(pdf.numPages).toBe(1)
  const sheet = await pdf.getPage(1)
  expect((sheet.view[2] * 25.4) / 72).toBeCloseTo(80, 2)
  expect((sheet.view[3] * 25.4) / 72).toBeCloseTo(165, 2)
  const viewport = sheet.getViewport({ scale: 2 })
  const { canvas, context } = (
    pdf.canvasFactory as {
      create: (
        w: number,
        h: number,
      ) => { canvas: HTMLCanvasElement; context: CanvasRenderingContext2D }
    }
  ).create(Math.ceil(viewport.width), Math.ceil(viewport.height))
  await sheet.render({ canvasContext: context, canvas, viewport }).promise
  // Undo the 90° rotation and check painted pixels against the five physical fields.
  const pixels = context.getImageData(0, 0, canvas.width, canvas.height).data
  const counts = [0, 0, 0, 0, 0]
  const bounds = [
    [48, 90, 222, 114],
    [33, 152, 886, 183],
    [18, 196, 583, 271],
    [673, 231, 846, 272],
    [852, 231, 924, 272],
  ]
  let unexpected = 0
  for (let y = 0; y < canvas.height; y++)
    for (let x = 0; x < canvas.width; x++) {
      if (pixels[(y * canvas.width + x) * 4] > 160) continue
      const u = (y / viewport.height) * 950,
        v = (1 - x / viewport.width) * 476
      const index = bounds.findIndex(
        ([l, t, r, b]) => u >= l - 2 && u <= r + 2 && v >= t - 2 && v <= b + 2,
      )
      if (index < 0) unexpected++
      else counts[index]++
    }
  // Every sampled preview stroke should have PDF ink within one raster pixel.
  let matching = 0
  for (let i = 0; i < preview.length; i += 2) {
    const x = Math.floor((1 - preview[i + 1]) * viewport.width),
      y = Math.floor(preview[i] * viewport.height)
    let found = false
    for (let dy = -1; dy <= 1; dy++)
      for (let dx = -1; dx <= 1; dx++) {
        if (pixels[((y + dy) * canvas.width + x + dx) * 4] < 180) found = true
      }
    if (found) matching++
  }
  expect(preview.length).toBeGreaterThan(100)
  expect(matching / (preview.length / 2)).toBeGreaterThan(0.95)
  expect(unexpected).toBe(0)
  expect(counts.every((n) => n > 5)).toBe(true)
  if (test.info().project.name === 'chromium') {
    const raster = Buffer.from(
      canvas.toDataURL('image/png').split(',')[1],
      'base64',
    )
    expect(raster).toMatchSnapshot('mixed-beneficiary-and-fils.png', {
      maxDiffPixels: 250,
    })
  }
  await pdf.destroy()
  await page.getByLabel('Amount (JOD)').fill('1250.500')
  await expect(page.getByLabel('Amount in words')).toHaveValue(
    'ألف ومئتان وخمسون ديناراً أردنياً وخمسمائة فلس فقط لا غير',
  )
  await page.getByRole('button', { name: 'Print cheque', exact: true }).click()
  await page.getByRole('button', { name: 'Cancel' }).click()
  await expect(page.getByLabel('Beneficiary')).toHaveValue('شركة Example (JOD)')
  expect(external).toEqual([])
  const storage = await page.evaluate(() => JSON.stringify(localStorage))
  expect(storage).not.toContain('Example')
  await page.reload()
  await expect(page.getByLabel('Beneficiary')).toBeEmpty()
})

test('calibration import, cancellation, test print and recovery', async ({
  page,
}) => {
  await page.goto('/')
  await page.getByRole('button', { name: 'English' }).click()
  const settings = page.getByRole('button', { name: 'Printer settings' })
  await settings.click()
  await page.getByLabel('Cheque width (mm)').fill('166')
  await page.keyboard.press('Escape')
  await expect(settings).toBeFocused()
  await settings.click()
  await expect(page.getByLabel('Cheque width (mm)')).toHaveValue('165')
  await page.getByLabel('Import JSON').setInputFiles({
    name: 'broken.json',
    mimeType: 'application/json',
    buffer: Buffer.from('{"version":42}'),
  })
  await expect(page.getByRole('alert')).toContainText(
    'Invalid calibration file',
  )
  await page.getByLabel('Paper mode').selectOption('a5')
  const pending = page.waitForEvent('download')
  await page.getByRole('button', { name: 'Export JSON' }).click()
  const file = await readFile((await (await pending).path())!)
  await page.getByRole('button', { name: 'Restore defaults' }).click()
  await page.getByLabel('Import JSON').setInputFiles({
    name: 'profile.json',
    mimeType: 'application/json',
    buffer: file,
  })
  await expect(page.getByLabel('Paper mode')).toHaveValue('a5')
  const testPdf = page.waitForEvent('download')
  await page.getByRole('button', { name: 'Download test print' }).click()
  const pdf = await getDocument({
    data: new Uint8Array(await readFile((await (await testPdf).path())!)),
  }).promise
  const sheet = await pdf.getPage(1)
  expect((sheet.view[2] * 25.4) / 72).toBeCloseTo(148, 2)
  expect((sheet.view[3] * 25.4) / 72).toBeCloseTo(210, 2)
  await pdf.destroy()
  await page.getByRole('button', { name: 'Save settings' }).click()
  await page.reload()
  await settings.click()
  await expect(page.getByLabel('Paper mode')).toHaveValue('a5')
  await page.keyboard.press('Escape')
  await page.evaluate(() => localStorage.setItem('ajib.calibration.v1', '{'))
  await page.reload()
  await settings.click()
  await expect(page.getByLabel('Paper mode')).toHaveValue('custom')
})

test('language and mobile layout preserve data, overflow blocks issuance', async ({
  page,
}) => {
  await page.setViewportSize({ width: 375, height: 812 })
  await page.goto('/')
  await page.getByLabel('اسم المستفيد').fill('مثال')
  await page.getByLabel('المبلغ (دينار)').fill('١٠٠٫٠٠٥')
  await page.getByRole('button', { name: 'English' }).click()
  await expect(page.getByLabel('Beneficiary')).toHaveValue('مثال')
  const print = page.getByRole('button', { name: 'Print cheque', exact: true })
  await expect(print).toBeEnabled()
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= window.innerWidth,
    ),
  ).toBe(true)
  await page.getByLabel('Beneficiary').fill('Example '.repeat(100))
  await expect(print).toBeDisabled()
  await expect(
    page.getByText('Text exceeds the writable area.', { exact: false }),
  ).toBeVisible()
  await page.getByRole('button', { name: 'Reset', exact: true }).click()
  await expect(page.getByLabel('Beneficiary')).toBeEmpty()
  await expect(print).toBeDisabled()
})

test('reports PDF generation failure and preserves the draft', async ({
  page,
}) => {
  await page.route('**/assets/pdf-*.js', (route) => route.abort())
  await page.goto('/')
  await page.getByRole('button', { name: 'English' }).click()
  await page.getByLabel('Beneficiary').fill('Example Co.')
  await page.getByLabel('Amount (JOD)').fill('0.001')
  await page.getByRole('button', { name: 'Download PDF' }).click()
  await expect(page.getByRole('status')).toContainText(
    'Could not prepare the PDF',
  )
  await expect(page.getByLabel('Amount (JOD)')).toHaveValue('0.001')
})

test('requests native printing with only the calibrated ink and keeps the draft', async ({
  page,
  browserName,
}) => {
  await page.goto('/')
  const profile = { ...defaults(), mode: 'a5', a5Y: -22.5 }
  await page.evaluate(
    (settings) =>
      localStorage.setItem('ajib.calibration.v1', JSON.stringify(settings)),
    profile,
  )
  await page.reload()
  await page.getByRole('button', { name: 'English' }).click()
  await page.getByLabel('Beneficiary').fill('Example Company')
  await page.getByLabel('Amount (JOD)').fill('1,234,567.890')
  await page.evaluate(() => {
    window.print = () => {
      document.body.dataset.printCalls = String(
        Number(document.body.dataset.printCalls || 0) + 1,
      )
    }
  })
  await page.getByRole('button', { name: 'Print cheque', exact: true }).click()
  await page.getByRole('button', { name: 'Open print dialog' }).click()
  await expect(page.locator('body')).toHaveAttribute('data-print-calls', '1')
  await page.emulateMedia({ media: 'print' })
  await expect(page.locator('#root')).toBeHidden()
  await expect(page.locator('#cheque-print-sheet')).toBeVisible()
  if (browserName === 'chromium') {
    const bytes = await page.pdf({ preferCSSPageSize: true })
    const pdf = await getDocument({ data: new Uint8Array(bytes) }).promise
    expect(pdf.numPages).toBe(1)
    const sheet = await pdf.getPage(1)
    expect(Math.abs((sheet.view[2] * 25.4) / 72 - 148)).toBeLessThan(0.5)
    expect(Math.abs((sheet.view[3] * 25.4) / 72 - 210)).toBeLessThan(0.5)
    expect((await sheet.getTextContent()).items).toHaveLength(0)
    await pdf.destroy()
  }
  await page.evaluate(() => window.dispatchEvent(new Event('afterprint')))
  await page.emulateMedia({ media: 'screen' })
  await expect(page.locator('#cheque-print-sheet')).toHaveCount(0)
  await expect(page.getByLabel('Amount (JOD)')).toHaveValue('1,234,567.890')
})
