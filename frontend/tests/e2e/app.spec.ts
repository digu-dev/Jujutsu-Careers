import { expect, test, type Page } from '@playwright/test'

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    if (!window.localStorage.getItem('jujutsu-career.test-show-privacy')) {
      window.localStorage.setItem('jujutsu-career.privacy-notice-v1', 'accepted')
    }
  })
})

const createCharacter = async (page: Page): Promise<void> => {
  await page.getByRole('button', { name: /Novo jogo|New game/ }).click()
  await page.getByRole('textbox', { name: /Nome|Name/ }).fill('Yuki')
  await page.getByRole('button', { name: /Continuar|Continue/ }).click()
  await page.getByRole('button', { name: /Herdeiro de Clã Secundário|Minor Clan Heir/ }).click()
  await page.getByRole('button', { name: /Continuar|Continue/ }).click()
  await page.getByRole('button', { name: /Voto de Sangue|Blood Vow/ }).click()
  await page.getByRole('button', { name: /Continuar|Continue/ }).click()
  await page.getByRole('button', { name: /Continuar|Continue/ }).click()
  await page.getByRole('button', { name: /Continuar|Continue/ }).click()
  await page.getByRole('button', { name: /Confirmar e iniciar mês 1|Confirm and start month 1/ }).click()
}

const resolveVisibleEvent = async (page: Page): Promise<void> => {
  const combatPosture = page.getByRole('button', { name: /Atacar|Attack/ }).first()
  if (await combatPosture.isVisible().catch(() => false)) {
    const preferredPosture = page.getByRole('button', { name: /Observar|Observe/ }).first()
    while (await combatPosture.isEnabled().catch(() => false)) {
      if (await preferredPosture.isVisible().catch(() => false)) {
        await preferredPosture.click()
      } else {
        await combatPosture.click()
      }
      if (await page.getByRole('button', { name: /Continuar|Continue/ }).last().isVisible().catch(() => false)) {
        break
      }
    }
    await page.getByRole('button', { name: /Continuar|Continue/ }).last().click()
    return
  }

  const choice = page.locator('main button').filter({ hasNotText: /☷/ }).nth(1)
  await choice.click()
  await page.getByRole('button', { name: /Continuar|Continue/ }).last().click()
}

const activeSave = (overrides: Record<string, unknown> = {}) => ({
  version: 1,
  revision: 1,
  deviceId: 'playwright',
  updatedAt: '2026-12-10T00:00:00.000Z',
  syncStatus: 'pendente',
  closed: false,
  state: {
    seed: 'rank-up-a',
    month: 1,
    eventIndex: 0,
    status: 'active',
    history: [],
    schedule: [],
    eventHistory: [],
    character: {
      id: 'playwright-character',
      name: 'Playwright',
      stats: {
        cursedEnergy: 30,
        control: 30,
        physicalStrength: 30,
        intelligence: 30,
        charisma: 30,
      },
      vitals: {
        health: 100,
        maximumHealth: 100,
        energy: 100,
        maximumEnergy: 100,
        fatigue: 0,
        stress: 0,
        isDead: false,
      },
      rank: 4,
      techniqueId: 'blood-script',
      originId: 'clan-heir',
      decisionProfile: {
        aggressive: 0,
        cautious: 0,
        social: 0,
        ambitious: 0,
        dark: 0,
        ethical: 0,
      },
      npcRelations: {},
      merit: 10,
      reputation: 0,
      flags: {},
      traumas: [],
      schedule: [],
    },
    ...overrides,
  },
})

test('shows the career title', async ({ page }) => {
  await page.goto('/')
  await expect(page.getByRole('heading', { name: 'Jujutsu Career' })).toBeVisible()
})

test('shows and remembers the first-opening privacy notice', async ({ page }) => {
  await page.goto('/')
  await page.evaluate(() => window.localStorage.setItem('jujutsu-career.test-show-privacy', '1'))
  await page.evaluate(() => window.localStorage.removeItem('jujutsu-career.privacy-notice-v1'))
  await page.reload()
  await expect(page.getByRole('dialog')).toBeVisible()
  await expect(page.getByText(/projeto de fã|free fan project/)).toBeVisible()
  await page.getByRole('button', { name: /Entendi e continuar|I understand and continue/ }).click()
  await expect(page.getByRole('dialog')).not.toBeVisible()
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
  await createCharacter(page)
  await expect(page.getByText('Eventos')).toBeVisible()
  await resolveVisibleEvent(page)
  await expect(page.getByText('Eventos')).toBeVisible()
})

test('allows editing attributes without crashing creation', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('button', { name: /Novo jogo|New game/ }).click()
  await page.getByRole('textbox', { name: /Nome|Name/ }).fill('Yuki')
  await page.getByRole('button', { name: /Continuar|Continue/ }).click()
  await page.getByRole('button', { name: /Herdeiro de Clã Secundário|Minor Clan Heir/ }).click()
  await page.getByRole('button', { name: /Continuar|Continue/ }).click()
  await page.getByRole('button', { name: /Voto de Sangue|Blood Vow/ }).click()
  await page.getByRole('button', { name: /Continuar|Continue/ }).click()

  await page.getByRole('button', { name: /Diminuir Energia Amaldiçoada|Decrease Cursed Energy/ }).click()
  await expect(page.getByRole('heading', { name: /Distribua 20 pontos|Distribute 20 points/ })).toBeVisible()
  await page.getByRole('button', { name: /Aumentar Energia Amaldiçoada|Increase Cursed Energy/ }).click()
  await page.getByRole('button', { name: /Continuar|Continue/ }).click()
})

test('random creation names change without repeating immediately', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('button', { name: /Novo jogo|New game/ }).click()
  const nameInput = page.getByRole('textbox', { name: /Nome|Name/ })
  const randomNameButton = page.getByRole('button', { name: /Nome aleatório|Random name/ })

  await randomNameButton.click()
  const firstName = await nameInput.inputValue()
  await randomNameButton.click()

  await expect(nameInput).not.toHaveValue(firstName)
})

test('enters combat and resolves all posture rounds', async ({ page }) => {
  const events = Array.from({ length: 5 }, () => ({
    eventId: 'C01',
    month: 1,
  }))
  await page.addInitScript((save) => {
    window.localStorage.setItem('jujutsu-career.save.1', JSON.stringify(save))
  }, activeSave({ history: events.map((event) => event.eventId), eventHistory: events }))
  await page.goto('/')
  await page.getByRole('button', { name: /Continuar|Continue/ }).click()
  await expect(page.getByRole('button', { name: /Atacar|Attack/ })).toBeVisible()
  await expect(page.getByRole('button', { name: /Observar|Observe/ })).toBeVisible()
  await resolveVisibleEvent(page)
})

test('plays a month, shows summary, and exposes the character sheet on desktop', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 })
  await page.goto('/')
  await createCharacter(page)

  for (let index = 0; index < 5; index += 1) {
    await resolveVisibleEvent(page)
  }

  await expect(page.getByText(/Resumo do mês|Monthly summary/)).toBeVisible()
  await page.getByRole('button', { name: /Abrir ficha do personagem|Open character sheet/ }).click()
  await expect(page.getByRole('dialog')).toBeVisible()
})

test('reopens a saved event after reloading the page', async ({ page }) => {
  await page.goto('/')
  await createCharacter(page)
  const eventTitle = await page.locator('main h1').first().textContent()
  await page.reload()
  const continueButton = page.getByRole('button', { name: /Continuar|Continue/ }).first()
  await expect(continueButton).toBeEnabled()
  await continueButton.click()
  await expect(page.getByText(/Eventos|Events/)).toBeVisible({ timeout: 10000 })
  await expect(page.locator('main h1').first()).toHaveText(eventTitle ?? '')
})

test('promotes a character at the monthly summary', async ({ page }) => {
  await page.addInitScript((save) => {
    window.localStorage.setItem('jujutsu-career.save.1', JSON.stringify(save))
  }, activeSave())
  await page.goto('/')
  await page.getByRole('button', { name: /Continuar|Continue/ }).click()
  for (let index = 0; index < 5; index += 1) {
    await resolveVisibleEvent(page)
  }
  await expect(page.getByText(/Resumo do mês|Monthly summary/)).toBeVisible()
  await expect(page.getByText(/4 → 3|4 → 3/)).toBeVisible()
})

test('shows the ending after a permanent death', async ({ page }) => {
  const save = activeSave({
    status: 'dead',
    endingId: 'death-in-service',
    character: {
      ...activeSave().state.character,
      vitals: {
        ...activeSave().state.character.vitals,
        health: 0,
        isDead: true,
      },
    },
  })
  await page.addInitScript((value) => {
    window.localStorage.setItem('jujutsu-career.save.1', JSON.stringify(value))
  }, save)
  await page.goto('/')
  await page.getByRole('button', { name: /Continuar|Continue/ }).click()
  await expect(page.getByText(/Fim da carreira|Career ended/)).toBeVisible()
  await expect(page.getByRole('button', { name: /Jogar de novo|Play again/ })).toBeVisible()
})

test('changes language, text size, exports and imports a save', async ({ page }, testInfo) => {
  await page.goto('/')
  await createCharacter(page)
  await page.reload()
  await page.getByRole('button', { name: /Configurações|Settings/ }).click()
  await page.getByRole('combobox', { name: /Tamanho do texto|Text size/ }).selectOption('large')
  await expect(page.locator('html')).toHaveAttribute('data-text-size', 'large')
  await page.getByRole('combobox', { name: /Idioma|Language/ }).selectOption('en')
  await expect(page.getByRole('heading', { name: 'Settings' })).toBeVisible()
  const download = page.waitForEvent('download')
  await page.getByRole('button', { name: /Export slot 1/ }).click()
  const downloaded = await download
  const savePath = testInfo.outputPath('imported-save.json')
  await downloaded.saveAs(savePath)
  await page.getByRole('button', { name: /Back/ }).click()
  await page.getByRole('button', { name: /Settings/ }).click()
  const input = page.locator('input[type="file"]').first()
  await input.setInputFiles(savePath)
  await expect(page.getByRole('status')).toHaveText('Save imported')
})
