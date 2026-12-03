import { expect, test } from '@playwright/test'
import { openApp, trackErrors } from './helpers'

test('timeline view shows blocks and a now marker, and a block opens the sheet', async ({ page }) => {
  const errors = trackErrors(page)
  await page.addInitScript(() => localStorage.setItem('routine.today.view', 'timeline'))
  await openApp(page)
  const list = page.getByRole('list', { name: 'Gün çizgisi' })
  await expect(list).toBeVisible()
  await expect(page.getByTestId('now-marker')).toBeVisible()
  const first = list.getByRole('button', { name: /bekliyor/ }).first()
  await expect(first).toHaveAccessibleName(/^.+, \d{2}:\d{2}, bekliyor/)
  const box = await first.boundingBox()
  expect(box!.height).toBeGreaterThanOrEqual(44)
  await list.getByRole('button', { name: /: tamamla$/ }).first().click()
  await expect(list.getByRole('button', { name: /tamamlandı/ })).toHaveCount(1)
  await first.click()
  await expect(page.getByRole('button', { name: 'Minimumu yaptım' })).toBeVisible()
  expect(errors).toEqual([])
})
