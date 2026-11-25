// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest'
import userEvent from '@testing-library/user-event'
import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, expect, it } from 'vitest'
import App from '../src/App'
afterEach(() => {
  cleanup()
  localStorage.clear()
})
it('starts in Arabic with a local date and printing disabled', () => {
  render(<App />)
  expect(document.documentElement.dir).toBe('rtl')
  expect(screen.getByLabelText('تاريخ الشيك')).toHaveValue(
    new Date().toLocaleDateString('sv-SE'),
  )
  expect(screen.getByRole('button', { name: 'طباعة الشيك' })).toBeDisabled()
})
it('keeps Arabic wording when the interface language changes and resets the draft', async () => {
  const user = userEvent.setup()
  render(<App />)
  await user.type(screen.getByLabelText('اسم المستفيد'), 'Example Company')
  await user.type(screen.getByLabelText('المبلغ (دينار)'), '100.005')
  await user.click(screen.getByRole('button', { name: 'English' }))
  expect(screen.getByLabelText('Amount in words')).toHaveValue(
    'مائة دينار أردني وخمسة فلوس فقط لا غير',
  )
  expect(screen.getByLabelText('Beneficiary')).toHaveValue('Example Company')
  await user.click(screen.getByRole('button', { name: 'Reset' }))
  expect(screen.getByLabelText('Beneficiary')).toHaveValue('')
  expect(screen.getByLabelText('Amount in words')).toHaveValue('')
  expect(localStorage.getItem('ajib.language')).toBe('en')
  expect(Object.keys(localStorage)).toEqual(['ajib.language'])
})
