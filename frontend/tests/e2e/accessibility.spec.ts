import { expect, test, type Page } from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    window.localStorage.setItem('jujutsu-career.privacy-notice-v1', 'accepted')
  })
})

const expectAccessible = async (page: Page): Promise<void> => {
  const results = await new AxeBuilder({ page }).analyze()
  expect(results.violations).toEqual([])
}

test.describe('accessibility', () => {
  test('home has no axe violations and exposes keyboard focus', async ({ page }) => {
    await page.goto('/')
    await expectAccessible(page)
    await page.keyboard.press('Tab')
    await expect(page.locator(':focus')).toBeVisible()
  })

  test('settings and creation flow have no axe violations', async ({ page }) => {
    await page.goto('/')
    await page.getByRole('button', { name: /Configurações|Settings/ }).click()
    await expectAccessible(page)
    await page.getByRole('button', { name: /Voltar|Back/ }).click()
    await page.getByRole('button', { name: /Novo jogo|New game/ }).click()
    await expectAccessible(page)
  })

  test('gallery has no axe violations', async ({ page }) => {
    await page.goto('/')
    await page.getByRole('button', { name: /Finais desbloqueados|Unlocked endings/ }).click()
    await expectAccessible(page)
  })
})
