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
  // Planned for tomorrow: in the Yarın section, not in today's open list.
  await expect(page.getByRole('list', { name: 'Açık yapılacaklar' })).toBeHidden()

  // The clock passes midnight: the day rolls over and the item is due.
  await page.clock.fastForward('02:00:00')
  await page.reload()
  await expect(page.getByRole('list', { name: 'Açık yapılacaklar' }).getByText('Sabah koşusu')).toBeVisible()
  // Planned for that day, so it is not a carried-over item.
  await expect(page.getByText('Dünden')).toBeHidden()
})

test('plan tomorrow from the Today card: choice, "yarın" prefix, move, midnight', async ({ page }) => {
  const errors = trackErrors(page)
  await page.clock.install({ time: new Date('2026-03-10T14:00:00+01:00') })
  await openApp(page)
  const open = page.getByRole('list', { name: 'Açık yapılacaklar' })
  const tomorrow = page.getByRole('list', { name: 'Yarının yapılacakları' })
  const choice = page.getByRole('radiogroup', { name: 'Hangi gün için?' })

  // Choose Yarın: the placeholder changes and the item lands in the Yarın section, not in today's list.
  await expect(choice.getByRole('radio', { name: 'Bugün' })).toBeChecked()
  await choice.getByRole('radio', { name: 'Yarın' }).click()
  const input = page.getByRole('textbox', { name: 'Yarın ne yapacaksın?' })
  await expect(input).toHaveAttribute('placeholder', 'Yarın ne yapacaksın?')
  await input.fill('Rapor yaz')
  await input.press('Enter')
  await expect(page.getByRole('status').filter({ hasText: 'Yarına eklendi' })).toBeVisible()
  await expect(page.getByRole('button', { name: /^Yarın · 1$/ })).toHaveAttribute('aria-expanded', 'true')
  await expect(tomorrow.getByText('Rapor yaz')).toBeVisible()
  await expect(open).toBeHidden()
  // It stays on Yarın for the next item.
  await expect(choice.getByRole('radio', { name: 'Yarın' })).toBeChecked()

  // In Bugün mode, a "yarın" prefix still goes to tomorrow, without the prefix; "yarınki" does not.
  await choice.getByRole('radio', { name: 'Bugün' }).click()
  const today = page.getByRole('textbox', { name: 'Ne yapacaksın?', exact: true })
  await today.fill('yarın market')
  await today.press('Enter')
  await today.fill('Yarınki toplantıya hazırlan')
  await today.press('Enter')
  await expect(tomorrow.getByText('market', { exact: true })).toBeVisible()
  await expect(page.getByRole('button', { name: /^Yarın · 2$/ })).toBeVisible()
  await expect(open.getByText('Yarınki toplantıya hazırlan')).toBeVisible()
  await expect(open.getByText('market')).toBeHidden()

  // Tomorrow rows have no tick; "Bugüne al" brings one into today's list.
  await expect(tomorrow.getByRole('checkbox')).toHaveCount(0)
  await tomorrow.getByRole('button', { name: 'market' }).click()
  await page.getByRole('button', { name: 'Bugüne al' }).click()
  await expect(open.getByText('market', { exact: true })).toBeVisible()
  await expect(tomorrow.getByText('market', { exact: true })).toBeHidden()

  // "Yarına ertele" sends an open item back.
  await open.getByRole('button', { name: 'market' }).click()
  await page.getByRole('button', { name: 'Yarına ertele' }).click()
  await expect(open.getByText('market', { exact: true })).toBeHidden()
  await expect(tomorrow.getByText('market', { exact: true })).toBeVisible()

  // The same data shows on the Night planner.
  await openApp(page, '/night')
  await expect(page.getByRole('list', { name: 'Yarının yapılacakları' }).getByText('Rapor yaz')).toBeVisible()
  await openApp(page, '/')

  // The clock passes midnight: tomorrow's items are due and the Yarın section is gone.
  await page.clock.fastForward('11:00:00')
  await page.reload()
  await expect(open.getByText('Rapor yaz')).toBeVisible()
  await expect(open.getByText('market', { exact: true })).toBeVisible()
  await expect(page.getByRole('button', { name: /^Yarın · / })).toBeHidden()
  expect(errors).toEqual([])
})

test('the Yarın section starts collapsed when it has more than three items', async ({ page }) => {
  await page.clock.install({ time: new Date('2026-03-10T14:00:00+01:00') })
  await openApp(page)
  const input = page.getByRole('textbox', { name: 'Ne yapacaksın?' })
  for (const t of ['a', 'b', 'c', 'd']) {
    await input.fill(`yarın ${t}`)
    await input.press('Enter')
  }
  await expect(page.getByRole('button', { name: /^Yarın · 4$/ })).toBeVisible()
  await page.reload()
  const header = page.getByRole('button', { name: /^Yarın · 4$/ })
  await expect(header).toHaveAttribute('aria-expanded', 'false')
  await header.click()
  await expect(page.getByRole('list', { name: 'Yarının yapılacakları' }).getByRole('listitem')).toHaveCount(4)
})
