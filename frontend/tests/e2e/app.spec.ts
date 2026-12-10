import { expect, test } from '@playwright/test'

test('shows the career title', async ({ page }) => {
  await page.goto('/')
  await expect(page.getByRole('heading', { name: 'Jujutsu Career' })).toBeVisible()
})

test('shows locked endings without spoilers', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('button', { name: 'Finais desbloqueados' }).click()
  await expect(page.getByText('Final bloqueado').first()).toBeVisible()
  await expect(page.getByText('Continue jogando para descobrir este desfecho.').first()).toBeVisible()
})

test('completes character creation on a mobile viewport', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/')
  await page.getByRole('button', { name: 'Novo jogo' }).click()
  await page.getByRole('textbox', { name: 'Nome' }).fill('Yuki')
  await page.getByRole('button', { name: 'Continuar' }).click()
  await page.getByRole('button', { name: /Sobrevivente do Véu/ }).click()
  await page.getByRole('button', { name: 'Continuar' }).click()
  await page.getByRole('button', { name: /Escrita de Sangue/ }).click()
  await page.getByRole('button', { name: 'Continuar' }).click()
  await page.getByRole('button', { name: 'Continuar' }).click()
  await page.getByRole('button', { name: 'Continuar' }).click()
  await page.getByRole('button', { name: 'Confirmar e iniciar mês 1' }).click()
  await expect(page.getByText('Eventos')).toBeVisible()
  const choice = page.locator('main button').nth(1)
  await choice.click()
  await expect(page.getByText('Resultado')).toBeVisible()
  await page.getByRole('button', { name: 'Continuar' }).click()
  await expect(page.getByText('Eventos')).toBeVisible()
})
