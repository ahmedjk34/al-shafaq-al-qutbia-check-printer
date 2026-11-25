import { flushSync } from 'react-dom'
import { printCheque } from './print'
import { useEffect, useMemo, useRef, useState } from 'react'
import { amountWords, localToday, parseAmount, printedDate } from './domain'
import { browserMeasure, drawRuns, loadPrintFonts } from './ink'
import { layout, type Run, type Values } from './layout'
import {
  readSettings,
  settingsKey,
  type Settings,
  type Field,
} from './settings'
import SettingsDialog, { names } from './SettingsDialog'
import { Icon, Modal, type Translate } from './ui'

function Preview({
  runs,
  s,
  title,
}: {
  runs: Run[]
  s: Settings
  title: string
}) {
  const ref = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const canvas = ref.current!
    if (!runs.length && !canvas.dataset.drawn) return
    const ctx = canvas.getContext('2d')!
    ctx.setTransform(
      canvas.width / s.width,
      0,
      0,
      canvas.height / s.height,
      0,
      0,
    )
    ctx.clearRect(0, 0, s.width, s.height)
    drawRuns(ctx, runs)
    canvas.dataset.drawn = 'true'
  }, [runs, s])
  return (
    <div
      className="paper"
      role="img"
      aria-label={title}
      style={{ aspectRatio: s.width + '/' + s.height }}
    >
      <img src="/cheque-reference.webp" alt="" draggable="false" />
      <canvas
        ref={ref}
        width={1650}
        height={Math.round((1650 * s.height) / s.width)}
      />
    </div>
  )
}

export default function App() {
  const [lang, setLang] = useState<'ar' | 'en'>(() => {
    try {
      return localStorage.getItem('ajib.language') === 'en' ? 'en' : 'ar'
    } catch {
      return 'ar'
    }
  })
  const t: Translate = (en, ar) => (lang === 'ar' ? ar : en)
  const [s, setSettings] = useState(readSettings)
  const [name, setName] = useState(''),
    [date, setDate] = useState(localToday),
    [amount, setAmount] = useState('')
  const [override, setOverride] = useState<string | null>(null),
    [reviewed, review] = useState(false)
  const [touched, touch] = useState<Record<string, boolean>>({})
  const [dialog, setDialog] = useState<'settings' | 'print' | null>(null),
    [busy, setBusy] = useState(false),
    [notice, notify] = useState('')
  const [fontState, fontStatus] = useState<'loading' | 'ready' | 'failed'>(
    'loading',
  )
  useEffect(() => {
    document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr'
    document.documentElement.lang = lang
  }, [lang])
  useEffect(() => {
    let active = true
    loadPrintFonts().then(
      () => active && fontStatus('ready'),
      () => active && fontStatus('failed'),
    )
    return () => {
      active = false
    }
  }, [])
  const measure = useMemo(
    () => (fontState === 'ready' ? browserMeasure() : null),
    [fontState],
  )
  const total = parseAmount(amount),
    generated = total === null ? '' : amountWords(total),
    words = override ?? generated
  const values: Values = {
    date: printedDate(date),
    name: name.trim(),
    words: words.trim(),
    dinars: total === null ? '' : String(Math.floor(total / 1000)),
    fils: total === null ? '' : String(total % 1000).padStart(3, '0'),
  }
  const result = measure ? layout(values, s, measure) : { runs: [], errors: [] }
  const valid = !!(
    measure &&
    values.date &&
    values.name &&
    total &&
    values.words &&
    !result.errors.length &&
    (override === null || reviewed)
  )
  const fitError = t(
    'Text exceeds the writable area. Shorten it or check calibration.',
    'النص يتجاوز مساحة الكتابة. اختصره أو تحقق من المعايرة.',
  )
  function issue(id: Field) {
    if (
      result.errors.includes(id) ||
      (id === 'dinars' && result.errors.includes('fils'))
    )
      return fitError
    if (id === 'dinars' && amount && total === null)
      return t(
        'Enter a positive JOD amount with up to three decimal places and consistent digits.',
        'أدخل مبلغاً موجباً بالدينار حتى ثلاث منازل عشرية وبأرقام متجانسة.',
      )
    if (touched[id] && !values[id])
      return t('Enter a valid value.', 'أدخل قيمة صالحة.')
    return ''
  }
  function attrs(id: Field) {
    return {
      id,
      'aria-invalid': !!issue(id),
      'aria-describedby': issue(id) ? id + '-error' : undefined,
      onBlur: () => touch((v) => ({ ...v, [id]: true })),
    }
  }
  function error(id: Field) {
    return issue(id) ? (
      <small className="error" id={id + '-error'}>
        {issue(id)}
      </small>
    ) : null
  }
  function reset() {
    setName('')
    setDate(localToday())
    setAmount('')
    setOverride(null)
    review(false)
    touch({})
    notify('')
  }
  function changeLang() {
    const next = lang === 'ar' ? 'en' : 'ar'
    setLang(next)
    try {
      localStorage.setItem('ajib.language', next)
    } catch {
      notify(
        t('Language preference could not be saved.', 'تعذر حفظ تفضيل اللغة.'),
      )
    }
  }
  function requestPrint() {
    if (!valid || busy) return
    flushSync(() => setDialog(null))
    notify('')
    try {
      printCheque(result.runs, s)
    } catch {
      notify(
        t(
          'Could not open the print dialog. Use Download PDF or retry.',
          'تعذر فتح نافذة الطباعة. نزّل ملف PDF أو أعد المحاولة.',
        ),
      )
    }
  }
  async function downloadCheque() {
    if (!valid || busy) return
    setBusy(true)
    notify('')
    try {
      const { createPdf, downloadBlob } = await import('./pdf')
      downloadBlob(createPdf(result.runs, s), 'cheque.pdf')
    } catch {
      setDialog(null)
      notify(
        t(
          'Could not prepare the PDF. Retry or reload the page.',
          'تعذر إنشاء ملف PDF. أعد المحاولة أو أعد تحميل الصفحة.',
        ),
      )
    } finally {
      setBusy(false)
    }
  }
  return (
    <>
      <header>
        <div className="bar">
          <div className="brand">
            <span className="brand-mark">
              <Icon name="cheque" />
            </span>
            <span>{t('Cheque printer', 'طباعة الشيكات')}</span>
          </div>
          <div className="header-actions">
            <button onClick={changeLang}>
              <Icon name="globe" />
              {lang === 'ar' ? 'English' : 'العربية'}
            </button>
            <button onClick={() => setDialog('settings')}>
              <Icon name="sliders" />
              {t('Printer settings', 'إعدادات الطابعة')}
            </button>
          </div>
        </div>
      </header>
      <main className="workspace">
        <div className="page-heading">
          <div>
            <div className="bank" dir="ltr">
              AJIB <span>/</span> JOD
            </div>
            <h1>{t('Prepare a cheque', 'إعداد شيك')}</h1>
          </div>
          <span className="printer">
            <Icon name="print" />
            <bdi>Brother MFC-L2700DW</bdi>
          </span>
        </div>
        <div className="columns">
          <section className="form-panel">
            <div className="section-head">
              <h2>{t('Cheque details', 'بيانات الشيك')}</h2>
              <button className="quiet" onClick={reset}>
                <Icon name="reset" />
                {t('Reset', 'مسح')}
              </button>
            </div>
            <div className="form-body">
              <label htmlFor="name">{t(...names.name)}</label>
              <input
                {...attrs('name')}
                autoComplete="off"
                dir="auto"
                value={name}
                placeholder={t('Enter beneficiary name', 'أدخل اسم المستفيد')}
                onChange={(e) => setName(e.target.value)}
              />
              {error('name')}
              <div className="pair">
                <div>
                  <label htmlFor="date">{t(...names.date)}</label>
                  <input
                    {...attrs('date')}
                    type="date"
                    value={date}
                    onChange={(e) => setDate(e.target.value)}
                  />
                  {error('date')}
                </div>
                <div>
                  <label htmlFor="dinars">
                    {t('Amount (JOD)', 'المبلغ (دينار)')}
                  </label>
                  <input
                    {...attrs('dinars')}
                    inputMode="decimal"
                    autoComplete="off"
                    dir="ltr"
                    placeholder="0.000"
                    value={amount}
                    onChange={(e) => {
                      if (parseAmount(e.target.value) !== total) {
                        setOverride(null)
                        review(false)
                      }
                      setAmount(e.target.value)
                    }}
                  />
                  {error('dinars')}
                </div>
              </div>
              <label htmlFor="words">{t(...names.words)}</label>
              <textarea
                {...attrs('words')}
                dir="rtl"
                rows={3}
                value={words}
                placeholder={t(
                  'Generated from the amount',
                  'يُكتب تلقائياً من المبلغ',
                )}
                onChange={(e) => {
                  setOverride(e.target.value)
                  review(false)
                }}
              />
              {error('words')}
              {override !== null && (
                <div className="override">
                  <div>
                    {t('Manually edited', 'نص معدّل يدوياً')}{' '}
                    <button
                      className="quiet"
                      onClick={() => {
                        setOverride(null)
                        review(false)
                      }}
                    >
                      {t('Restore generated wording', 'استعادة النص التلقائي')}
                    </button>
                  </div>
                  <label>
                    <input
                      type="checkbox"
                      checked={reviewed}
                      onChange={(e) => review(e.target.checked)}
                    />
                    {t('I reviewed the edited wording', 'راجعت النص المعدّل')}
                  </label>
                </div>
              )}
            </div>
          </section>
          <section className="preview-panel">
            <div className="section-head">
              <h2>{t('Cheque preview', 'معاينة الشيك')}</h2>
              <Icon name="eye" />
            </div>
            <div className="stage">
              <Preview
                runs={result.runs}
                s={s}
                title={t(
                  'Preview on redacted cheque guides',
                  'معاينة على نموذج شيك منقّح',
                )}
              />
              <span dir="ltr">
                {s.width} × {s.height} mm
              </span>
            </div>
            <div className="output">
              <p>
                {t(
                  'Only the entered details will print on the original cheque.',
                  'تُطبع البيانات المدخلة فقط على الشيك الأصلي.',
                )}
              </p>
              <div className="actions">
                <button
                  className="primary"
                  disabled={!valid || busy}
                  onClick={() => setDialog('print')}
                >
                  <Icon name="print" />
                  {t('Print cheque', 'طباعة الشيك')}
                </button>
                <button disabled={!valid || busy} onClick={downloadCheque}>
                  <Icon name="download" />
                  {t('Download PDF', 'تنزيل PDF')}
                </button>
              </div>
            </div>
          </section>
        </div>
        {fontState === 'failed' && (
          <p role="alert">
            {t(
              'Print fonts could not load. Reload the page to retry.',
              'تعذر تحميل خطوط الطباعة. أعد تحميل الصفحة.',
            )}
          </p>
        )}
        {notice && <p role="status">{notice}</p>}
      </main>
      {dialog === 'settings' && (
        <SettingsDialog
          initial={s}
          t={t}
          onClose={() => setDialog(null)}
          onSave={(next) => {
            setSettings(next)
            setDialog(null)
            try {
              localStorage.setItem(settingsKey, JSON.stringify(next))
              notify('')
            } catch {
              notify(
                t(
                  'Calibration applies for this session. Browser storage is unavailable.',
                  'تُطبق المعايرة لهذه الجلسة فقط لتعذر التخزين.',
                ),
              )
            }
          }}
          onTest={async (next) => {
            if (!measure) throw Error()
            const sample = layout(
              {
                name: 'شركة Example',
                date: '01/12/2026',
                words: amountWords(100005),
                dinars: '100',
                fils: '005',
              },
              next,
              measure,
            )
            if (sample.errors.length) throw Error()
            const { createPdf, downloadBlob } = await import('./pdf')
            downloadBlob(
              createPdf(sample.runs, next, true),
              'ajib-test-print.pdf',
            )
          }}
        />
      )}
      {dialog === 'print' && (
        <Modal
          title={t('Review printer settings', 'مراجعة إعدادات الطباعة')}
          closeLabel={t('Close', 'إغلاق')}
          onClose={() => setDialog(null)}
        >
          <p>
            {t(
              'Choose these settings in the print dialog.',
              'اختر الإعدادات التالية في نافذة الطباعة.',
            )}
          </p>
          <ul>
            <li>Brother MFC-L2700DW · {t('Manual feed', 'تغذية يدوية')}</li>
            <li>
              {s.mode === 'a5' ? (
                'A5'
              ) : (
                <bdi>
                  {s.rotation % 180 ? s.height : s.width} ×{' '}
                  {s.rotation % 180 ? s.width : s.height} mm
                </bdi>
              )}
            </li>
            <li>
              {t(
                'Actual size (100%), fit to page off',
                'الحجم الفعلي (100٪)، دون تحجيم',
              )}
            </li>
            <li>
              {t(
                'One copy, one-sided, headers and footers off',
                'نسخة واحدة، وجه واحد، دون رؤوس أو تذييلات',
              )}
            </li>
          </ul>
          <div className="actions">
            <button className="primary" disabled={busy} onClick={requestPrint}>
              {t('Open print dialog', 'فتح نافذة الطباعة')}
            </button>
            <button onClick={() => setDialog(null)}>
              {t('Cancel', 'إلغاء')}
            </button>
          </div>
        </Modal>
      )}
    </>
  )
}
