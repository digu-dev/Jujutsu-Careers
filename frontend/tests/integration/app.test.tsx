import React from 'react'
import { cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import i18n, { LANGUAGE_STORAGE_KEY } from '../../src/i18n'
import { App } from '../../src/App'
import { PRIVACY_NOTICE_STORAGE_KEY } from '../../src/ui/components/PrivacyNotice'
import { ConflictScreen } from '../../src/ui/screens/ConflictScreen'
import { SettingsScreen } from '../../src/ui/screens/SettingsScreen'
import { StartScreen } from '../../src/ui/screens/StartScreen'
import { RevealText } from '../../src/ui/screens/GameScreen'
import {
  recordAnonymousMetric,
  TELEMETRY_STORAGE_KEY,
} from '../../src/persistence/telemetry'
import type { OpenConflict } from '../../src/persistence/syncManager'
import type { SaveEnvelope } from '../../src/persistence/localStore'

describe('app integration', () => {
  afterEach(() => {
    cleanup()
    vi.restoreAllMocks()
  })

  beforeEach(async () => {
    window.localStorage.clear()
    window.localStorage.setItem(PRIVACY_NOTICE_STORAGE_KEY, 'accepted')
    await i18n.changeLanguage('pt')
  })

  it('shows the privacy notice on the first opening', () => {
    window.localStorage.removeItem(PRIVACY_NOTICE_STORAGE_KEY)
    render(<App />)

    expect(screen.getByRole('dialog')).toBeInTheDocument()
    expect(screen.getByText(/projeto de fã, gratuito/)).toBeInTheDocument()
  })

  it('accepts the privacy notice and remembers the choice', async () => {
    const user = userEvent.setup()
    window.localStorage.removeItem(PRIVACY_NOTICE_STORAGE_KEY)
    render(<App />)

    await user.click(screen.getByRole('button', { name: 'Entendi e continuar' }))
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(window.localStorage.getItem(PRIVACY_NOTICE_STORAGE_KEY)).toBe('accepted')
  })

  it('records only anonymous aggregate metric counters locally', async () => {
    await recordAnonymousMetric('career_started')
    await recordAnonymousMetric('ending_reached')
    expect(window.localStorage.getItem(TELEMETRY_STORAGE_KEY)).toBe(
      JSON.stringify({ career_started: 1, ending_reached: 1 }),
    )
  })

  it('renders the translated career title', () => {
    render(<App />)
    expect(screen.getByRole('heading', { name: 'Jujutsu Career' })).toBeInTheDocument()
  })

  it('preserves spaces between animated event words', () => {
    const { container } = render(
      <RevealText as="p" className="" text="Patrulha sob a chuva" />,
    )

    expect(container.querySelector('p')).toHaveTextContent('Patrulha sob a chuva')
  })

  it('changes and persists the selected language', async () => {
    const user = userEvent.setup()
    render(<App />)

    await user.click(screen.getByRole('button', { name: 'Configurações' }))
    await user.selectOptions(
      screen.getByRole('combobox', { name: 'Idioma' }),
      'en',
    )

    await user.click(screen.getByRole('button', { name: 'Back' }))
    expect(screen.getByText('Survive the next month.')).toBeInTheDocument()
    expect(window.localStorage.getItem(LANGUAGE_STORAGE_KEY)).toBe('en')
  })

  it('renders conflict versions and resolves through the selected action', async () => {
    const user = userEvent.setup()
    const envelope = {
      revision: 1,
      updatedAt: '2026-12-09T12:00:00.000Z',
      closed: false,
      state: { month: 1, character: { rank: 4 } },
    } as SaveEnvelope
    const remote = {
      ...envelope,
      revision: 2,
      updatedAt: '2026-12-09T12:01:00.000Z',
      state: { month: 2, character: { rank: 3 } },
    } as SaveEnvelope
    const conflict = {
      slot: 1,
      local: envelope,
      remote,
      localVersion: {
        revision: 1,
        updatedAt: envelope.updatedAt,
        month: 1,
        rank: '4',
        closed: false,
      },
      remoteVersion: {
        revision: 2,
        updatedAt: remote.updatedAt,
        month: 2,
        rank: '3',
        closed: false,
      },
    } as OpenConflict
    const onChoose = vi.fn()

    render(<ConflictScreen conflict={conflict} onChoose={onChoose} />)

    expect(screen.getByText('Conflito de gravação')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Usar nuvem' }))
    expect(onChoose).toHaveBeenCalledWith('remote')
  })

  it('shows the latest save month and rank on the continue action', () => {
    const envelope = {
      revision: 2,
      updatedAt: '2026-12-09T12:00:00.000Z',
      closed: false,
      syncStatus: 'sincronizado',
      state: { month: 8, character: { rank: 2 } },
    } as SaveEnvelope

    render(
      <StartScreen
        latestSave={envelope}
        onContinue={vi.fn()}
        onEndings={vi.fn()}
        onNewGame={vi.fn()}
        onSettings={vi.fn()}
        syncStatus="sincronizado"
      />,
    )

    expect(
      screen.getByRole('button', { name: /Continuar.*mês 8.*grau 2/ }),
    ).toBeInTheDocument()
  })

  it('opens the unlocked endings screen and returns home', async () => {
    const user = userEvent.setup()
    render(<App />)

    await user.click(screen.getByRole('button', { name: 'Finais desbloqueados' }))
    expect(screen.getByRole('heading', { name: 'Finais desbloqueados' })).toBeInTheDocument()
    expect(screen.getAllByText('Final bloqueado')).toHaveLength(5)
    await user.click(screen.getByRole('button', { name: 'Voltar' }))
    expect(screen.getByRole('heading', { name: 'Jujutsu Career' })).toBeInTheDocument()
  })

  it('renders a final outcome with career statistics and replay action', async () => {
    const user = userEvent.setup()
    const { EndingScreen } = await import('../../src/ui/screens/EndingScreen')
    const game = {
      month: 12,
      character: {
        rank: 2,
        merit: 31,
        reputation: 24,
        stats: {
          cursedEnergy: 20,
          control: 20,
          physicalStrength: 20,
          intelligence: 20,
          charisma: 20,
        },
      },
    } as never
    const onReplay = vi.fn()

    render(
      <EndingScreen
        endingId="survivor"
        game={game}
        onGallery={vi.fn()}
        onReplay={onReplay}
      />,
    )

    expect(screen.getByRole('heading', { name: 'Sacrifício do voto' })).toBeInTheDocument()
    expect(screen.getByText('12')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Jogar de novo' }))
    expect(onReplay).toHaveBeenCalledOnce()
  })

  it('exports a slot and deletes all data from settings', async () => {
    const user = userEvent.setup()
    const onExport = vi.fn()
    const onDeleteAll = vi.fn()
    vi.spyOn(window, 'confirm').mockReturnValue(true)

    render(<SettingsScreen onExport={onExport} onDeleteAll={onDeleteAll} />)

    await user.click(screen.getByRole('button', { name: 'Exportar slot 1' }))
    await user.click(screen.getByRole('button', { name: 'Apagar todos os meus dados' }))

    expect(onExport).toHaveBeenCalledWith(1)
    expect(onDeleteAll).toHaveBeenCalledOnce()
  })

  it('completes all six creation steps and saves month one', async () => {
    const user = userEvent.setup()
    render(<App />)

    await user.click(screen.getByRole('button', { name: 'Novo jogo' }))
    await user.type(
      screen.getByRole('textbox', { name: 'Nome' }),
      'Akari',
    )
    await user.click(screen.getByRole('button', { name: 'Continuar' }))

    await user.click(screen.getByRole('button', { name: /Herdeiro de Clã Secundário/ }))
    await user.click(screen.getByRole('button', { name: 'Continuar' }))
    await user.click(screen.getByRole('button', { name: /Voto de Sangue/ }))
    await user.click(screen.getByRole('button', { name: 'Continuar' }))
    await user.click(screen.getByRole('button', { name: 'Continuar' }))
    await user.click(screen.getByRole('button', { name: 'Continuar' }))

    expect(screen.getByText('A morte é permanente. Esta carreira nunca poderá ser restaurada.')).toBeInTheDocument()
    await user.click(
      screen.getByRole('button', { name: 'Confirmar e iniciar mês 1' }),
    )

    expect(screen.getByText('Eventos')).toBeInTheDocument()
    await user.click(
      screen.getByRole('button', { name: 'Abrir ficha do personagem' }),
    )
    expect(
      screen.getByRole('heading', { name: 'Ficha do personagem' }),
    ).toBeInTheDocument()
    await user.click(
      screen.getByRole('button', { name: 'Fechar ficha do personagem' }),
    )
    const choice = screen.getAllByRole('button').find((button) => {
      const text = button.textContent?.trim() ?? ''
      const ariaLabel = button.getAttribute('aria-label') ?? ''
      return (
        text.length > 0 &&
        !ariaLabel.includes('Abrir ficha') &&
        !text.includes('Abrir ficha') &&
        text !== 'Continuar' &&
        text !== 'Sair'
      )
    })
    expect(choice).toBeDefined()
    await user.click(choice as HTMLElement)
    expect(await screen.findByText('Resultado')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Continuar' }))
    expect(screen.getByText('Eventos')).toBeInTheDocument()
  })

  it('preserves the creation draft when returning to an earlier step', async () => {
    const user = userEvent.setup()
    render(<App />)

    await user.click(screen.getByRole('button', { name: 'Novo jogo' }))
    await user.type(screen.getByRole('textbox', { name: 'Nome' }), 'Rei')
    await user.click(screen.getByRole('button', { name: 'Continuar' }))
    await user.click(screen.getByRole('button', { name: /Portador de Restrição Divina/ }))
    await user.click(screen.getByRole('button', { name: 'Continuar' }))
    await user.click(screen.getByRole('button', { name: 'Voltar' }))
    await user.click(screen.getByRole('button', { name: 'Voltar' }))

    expect(screen.getByRole('textbox', { name: 'Nome' })).toHaveValue('Rei')
  })
})
