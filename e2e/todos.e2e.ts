import { expect, test } from '@playwright/test'
import { openApp, trackErrors } from './helpers'

test('add three to-dos with Enter, tick one, state survives a reload', async ({ page }) => {
  const errors = trackErrors(page)
  await openApp(page)
  const input = page.getByRole('textbox', { name: 'Ne yapacaksın?' })
  await input.click()
  for (const text of ['Süt al', 'Faturayı öde', 'ACP lab']) {
    await page.keyboard.type(text)
    await page.keyboard.press('Enter')
  }
  // Focus stays in the field so the next item can be typed straight away.
  await expect(input).toBeFocused()
  const open = page.getByRole('list', { name: 'Açık yapılacaklar' })
  await expect(open.getByRole('listitem')).toHaveCount(3)
  await expect(page.getByText('3 açık')).toBeVisible()

  await open.getByRole('checkbox', { name: 'Faturayı öde' }).click()
  const done = page.getByRole('list', { name: 'Tamamlananlar' })
  await expect(done.getByRole('checkbox', { name: 'Faturayı öde' })).toHaveAttribute('aria-checked', 'true')
  await expect(page.getByText('2 açık')).toBeVisible()
  await expect(page.getByText('1/3', { exact: true })).toBeVisible()

  await page.reload()
  await expect(open.getByRole('listitem')).toHaveCount(2)
  await expect(done.getByRole('checkbox', { name: 'Faturayı öde' })).toBeVisible()
  await expect(page.getByText('Bugün tamamlananlar')).toBeVisible()

  // Tapping again unticks.
  await done.getByRole('checkbox', { name: 'Faturayı öde' }).click()
  await expect(open.getByRole('listitem')).toHaveCount(3)
  expect(errors).toEqual([])
})

test('edit in place, delete with undo and clear done items', async ({ page }) => {
  await openApp(page)
  const input = page.getByRole('textbox', { name: 'Ne yapacaksın?' })
  await input.fill('Birinci')
  await input.press('Enter')
  await input.fill('İkinci')
  await page.getByRole('button', { name: 'Ekle', exact: true }).click()
  const open = page.getByRole('list', { name: 'Açık yapılacaklar' })
  await expect(open.getByRole('listitem')).toHaveCount(2)

  // Escape cancels, Enter saves.
  await open.getByRole('button', { name: 'Birinci' }).click()
  await page.getByRole('textbox', { name: 'Yapılacağı düzenle' }).fill('Silinecek değişiklik')
  await page.keyboard.press('Escape')
  await expect(open.getByText('Birinci')).toBeVisible()
  await open.getByRole('button', { name: 'Birinci' }).click()
  await page.getByRole('textbox', { name: 'Yapılacağı düzenle' }).fill('Birinci düzenlendi')
  await page.keyboard.press('Enter')
  await expect(open.getByText('Birinci düzenlendi')).toBeVisible()

  // Delete, then undo within the toast.
  await open.getByRole('listitem').filter({ hasText: 'İkinci' }).getByRole('button', { name: 'Sil' }).click()
  await expect(open.getByRole('listitem')).toHaveCount(1)
  await expect(page.getByRole('status').filter({ hasText: 'Silindi' })).toBeVisible()
  await page.getByRole('button', { name: 'Geri al' }).click()
  await expect(open.getByRole('listitem')).toHaveCount(2)
  await expect(open.getByText('İkinci')).toBeVisible()

  // Empty text deletes (with undo too).
  await open.getByRole('button', { name: 'İkinci' }).click()
  await page.getByRole('textbox', { name: 'Yapılacağı düzenle' }).fill('   ')
  await page.keyboard.press('Enter')
  await expect(open.getByRole('listitem')).toHaveCount(1)
  await page.getByRole('button', { name: 'Geri al' }).click()
  await expect(open.getByRole('listitem')).toHaveCount(2)

  // Tick both, clear, undo the clear.
  await open.getByRole('checkbox', { name: 'İkinci' }).click()
  await open.getByRole('checkbox', { name: 'Birinci düzenlendi' }).click()
  await expect(page.getByRole('list', { name: 'Tamamlananlar' }).getByRole('listitem')).toHaveCount(2)
  await page.getByRole('button', { name: 'Tamamlananları temizle' }).click()
  await expect(page.getByText('Bugün tamamlananlar')).toBeHidden()
  await page.getByRole('button', { name: 'Geri al' }).click()
  await expect(page.getByRole('list', { name: 'Tamamlananlar' }).getByRole('listitem')).toHaveCount(2)
})

test('a to-do planned at night shows on Today only when tomorrow comes', async ({ page }) => {
  await page.clock.install({ time: new Date('2026-03-10T23:00:00+01:00') })
  await openApp(page, '/night')
  await page.getByRole('textbox', { name: 'Yarın için ne yapacaksın?' }).fill('Sabah koşusu')
  await page.keyboard.press('Enter')
  const planned = page.getByRole('list', { name: 'Yarının yapılacakları' })
  await expect(planned.getByText('Sabah koşusu')).toBeVisible()

  await openApp(page, '/')
  await expect(page.getByRole('heading', { name: 'Yapılacaklar' })).toBeVisible()
  await expect(page.getByText('Sabah koşusu')).toBeHidden()

  // The clock passes midnight: the day rolls over and the item is due.
  await page.clock.fastForward('02:00:00')
  await page.reload()
  await expect(page.getByRole('list', { name: 'Açık yapılacaklar' }).getByText('Sabah koşusu')).toBeVisible()
  // Planned for that day, so it is not a carried-over item.
  await expect(page.getByText('Dünden')).toBeHidden()
})
