import { useState } from 'react'
import {
  defaults,
  fieldIds,
  validateSettings,
  type Settings,
  type Field,
} from './settings'
import { Modal, type Translate } from './ui'
export const names: Record<Field, [string, string]> = {
  date: ['Cheque date', 'تاريخ الشيك'],
  name: ['Beneficiary', 'اسم المستفيد'],
  words: ['Amount in words', 'المبلغ كتابةً'],
  dinars: ['Dinars', 'الدنانير'],
  fils: ['Fils', 'الفلس'],
}
function NumberField({
  label,
  value,
  change,
  step = 0.1,
}: {
  label: string
  value: number
  change: (n: number) => void
  step?: number
}) {
  return (
    <label>
      {label}
      <input
        type="number"
        value={Number.isFinite(value) ? value : ''}
        step={step}
        onChange={(e) => change(e.target.valueAsNumber)}
      />
    </label>
  )
}
export default function SettingsDialog({
  initial,
  t,
  onClose,
  onSave,
  onTest,
}: {
  initial: Settings
  t: Translate
  onClose: () => void
  onSave: (s: Settings) => void
  onTest: (s: Settings) => Promise<void>
}) {
  const [s, set] = useState(() => structuredClone(initial)),
    [error, setError] = useState(''),
    [busy, setBusy] = useState(false)
  const invalid = t(
    'Check dimensions, offsets and font adjustments.',
    'تحقق من الأبعاد والإزاحات وحجم الخط.',
  )
  const update = (key: keyof Settings, value: number | string) => {
    set({ ...s, [key]: value })
    setError('')
  }
  const controls = [
    ['x', t('Horizontal (mm)', 'أفقي (مم)')],
    ['y', t('Vertical (mm)', 'عمودي (مم)')],
    ['font', t('Font change (pt)', 'تعديل الخط (نقطة)')],
  ] as const
  return (
    <Modal
      title={t('Printer calibration', 'معايرة الطابعة')}
      closeLabel={t('Close', 'إغلاق')}
      onClose={onClose}
    >
      <p dir="ltr" className="model">
        Brother MFC-L2700DW
      </p>
      <div className="setting-grid">
        <label>
          {t('Paper mode', 'وضع الورق')}
          <select
            value={s.mode}
            onChange={(e) => update('mode', e.target.value)}
          >
            <option value="custom">{t('Custom cheque', 'مقاس الشيك')}</option>
            <option value="a5">{t('A5 compatibility', 'توافق A5')}</option>
          </select>
        </label>
        <label>
          {t('Rotation', 'الدوران')}
          <select
            value={s.rotation}
            onChange={(e) => update('rotation', Number(e.target.value))}
          >
            {[0, 90, 180, 270].map((v) => (
              <option key={v} value={v}>
                {v}°
              </option>
            ))}
          </select>
        </label>
        <NumberField
          label={t('Cheque width (mm)', 'عرض الشيك (مم)')}
          value={s.width}
          change={(v) => update('width', v)}
        />
        <NumberField
          label={t('Cheque height (mm)', 'ارتفاع الشيك (مم)')}
          value={s.height}
          change={(v) => update('height', v)}
        />
        {s.mode === 'a5' && (
          <>
            <p className="col-span-2">
              {t(
                'Confirm the printer feeds cheque stock in A5 mode with a plain-paper test first.',
                'اختبر التغذية أولاً بورقة عادية بمقاس الشيك عند اختيار A5.',
              )}
            </p>
            <NumberField
              label={t(
                'A5 horizontal placement (mm)',
                'الموضع الأفقي على A5 (مم)',
              )}
              value={s.a5X}
              change={(v) => update('a5X', v)}
            />
            <NumberField
              label={t(
                'A5 vertical placement (mm)',
                'الموضع العمودي على A5 (مم)',
              )}
              value={s.a5Y}
              change={(v) => update('a5Y', v)}
            />
          </>
        )}
        {controls.map(([key, label]) => (
          <NumberField
            key={key}
            label={label}
            value={s[key]}
            change={(v) => update(key, v)}
          />
        ))}
      </div>
      <details>
        <summary>
          {t('Individual field adjustments', 'ضبط الحقول بشكل منفصل')}
        </summary>
        {fieldIds.map((id) => (
          <fieldset key={id}>
            <legend>{t(...names[id])}</legend>
            <div className="setting-grid">
              {controls.map(([key, label]) => (
                <NumberField
                  key={key}
                  label={label}
                  value={s.fields[id][key]}
                  change={(v) =>
                    set({
                      ...s,
                      fields: {
                        ...s.fields,
                        [id]: { ...s.fields[id], [key]: v },
                      },
                    })
                  }
                />
              ))}
            </div>
          </fieldset>
        ))}
      </details>
      <div className="tools">
        <button
          onClick={() => {
            set(defaults())
            setError('')
          }}
        >
          {t('Restore defaults', 'استعادة الافتراضيات')}
        </button>
        <button
          onClick={async () => {
            if (!validateSettings(s)) return setError(invalid)
            const { downloadBlob } = await import('./pdf')
            downloadBlob(
              new Blob([JSON.stringify(s, null, 2)], {
                type: 'application/json',
              }),
              'ajib-calibration.json',
            )
          }}
        >
          {t('Export JSON', 'تصدير JSON')}
        </button>
        <label className="file-button">
          {t('Import JSON', 'استيراد JSON')}
          <input
            type="file"
            accept=".json,application/json"
            onChange={async (e) => {
              const file = e.target.files?.[0]
              e.target.value = ''
              if (!file) return
              try {
                const data: unknown = JSON.parse(await file.text())
                if (!validateSettings(data)) throw Error()
                set(data)
                setError('')
              } catch {
                setError(
                  t(
                    'Invalid calibration file. Your settings were preserved.',
                    'ملف المعايرة غير صالح. تم الاحتفاظ بإعداداتك.',
                  ),
                )
              }
            }}
          />
        </label>
      </div>
      {error && <p role="alert">{error}</p>}
      <div className="actions">
        <button
          disabled={busy}
          onClick={async () => {
            if (!validateSettings(s)) return setError(invalid)
            setBusy(true)
            try {
              await onTest(s)
              setError('')
            } catch {
              setError(
                t(
                  'Check field placement and retry the test PDF.',
                  'تحقق من مواضع الحقول وأعد محاولة تنزيل ملف الاختبار.',
                ),
              )
            } finally {
              setBusy(false)
            }
          }}
        >
          {t('Download test print', 'تنزيل طباعة اختبارية')}
        </button>
        <button
          className="primary"
          onClick={() => {
            if (!validateSettings(s)) return setError(invalid)
            onSave(s)
          }}
        >
          {t('Save settings', 'حفظ الإعدادات')}
        </button>
      </div>
    </Modal>
  )
}
