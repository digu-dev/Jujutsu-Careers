import { useEffect, useState } from 'react'
import { buildCharacter } from './engine/creation'
import { isEndingId, type EndingId } from './engine/endings'
import type { GameState } from './engine/types'
import { getBrowserPersistence } from './persistence/browserPersistence'
import {
  browserUnlockedEndings,
} from './persistence/unlockedEndings'
import { useGameStore } from './store/gameStore'
import type { OpenConflict } from './persistence/syncManager'
import { ConflictScreen } from './ui/screens/ConflictScreen'
import { CreationFlow } from './ui/screens/CreationFlow'
import { EndingsScreen } from './ui/screens/EndingsScreen'
import { EndingScreen } from './ui/screens/EndingScreen'
import { GameScreen } from './ui/screens/GameScreen'
import { SettingsScreen } from './ui/screens/SettingsScreen'
import { StartScreen } from './ui/screens/StartScreen'
import {
  PrivacyNotice,
  PRIVACY_NOTICE_STORAGE_KEY,
} from './ui/components/PrivacyNotice'
import { recordAnonymousMetric } from './persistence/telemetry'

export function App() {
  const [screen, setScreen] = useState<
    'start' | 'settings' | 'endings' | 'creation' | 'game' | 'ending'
  >('start')
  const [unlockedEndings, setUnlockedEndings] = useState<EndingId[]>(
    () => browserUnlockedEndings.load(),
  )
  const [finishedGame, setFinishedGame] = useState<GameState | null>(null)
  const [conflict, setConflict] = useState<OpenConflict | null>(null)
  const [privacyAccepted, setPrivacyAccepted] = useState(
    () => window.localStorage.getItem(PRIVACY_NOTICE_STORAGE_KEY) === 'accepted',
  )
  const [, refreshSaves] = useState(0)
  const persistence = getBrowserPersistence()
  const saves = [1, 2, 3]
    .map((slot) => ({ slot, envelope: persistence.localStore.load(slot as 1 | 2 | 3) }))
    .filter(
      (save): save is { slot: number; envelope: NonNullable<typeof save.envelope> } =>
        save.envelope !== null,
    )
    .sort(
      (left, right) =>
        new Date(right.envelope.updatedAt).getTime() -
        new Date(left.envelope.updatedAt).getTime(),
    )
  const latestSave = saves[0] ?? null
  const status = latestSave?.envelope.syncStatus ?? 'sincronizado'

  useEffect(() => {
    if (!persistence.syncManager) {
      return
    }
    void persistence.syncManager
      .openSlot(1)
      .then((result) => {
        if (result.action === 'conflito') {
          setConflict(result.conflict)
        }
      })
      .catch((error: unknown) => {
        console.error('Unable to open remote save', error)
      })
  }, [persistence])

  if (conflict && persistence.syncManager) {
    return (
      <ConflictScreen
        conflict={conflict}
        onChoose={async (choice) => {
          await persistence.syncManager?.resolveConflict(1, choice)
          setConflict(null)
        }}
      />
    )
  }

  if (screen === 'settings') {
    return (
      <SettingsScreen
        onBack={() => setScreen('start')}
        onImport={(slot, json) => {
          persistence.localStore.importJson(slot, json)
          refreshSaves((value) => value + 1)
        }}
        onDeleteAll={async () => {
          if (persistence.syncManager) {
            await persistence.syncManager.deleteAllData()
          } else {
            await persistence.localStore.clearAll()
          }
          browserUnlockedEndings.clear()
          setUnlockedEndings([])
          refreshSaves((value) => value + 1)
        }}
        onExport={(slot) => {
          const json = persistence.localStore.exportJson(slot)
          const blob = new Blob([json], { type: 'application/json' })
          const url = URL.createObjectURL(blob)
          const link = document.createElement('a')
          link.href = url
          link.download = `jujutsu-career-slot-${slot}.json`
          link.click()
          URL.revokeObjectURL(url)
        }}
      />
    )
  }

  if (screen === 'endings') {
    return (
      <EndingsScreen
        onBack={() => setScreen('start')}
        unlockedEndings={unlockedEndings}
      />
    )
  }

  if (screen === 'ending' && finishedGame) {
    return (
      <EndingScreen
        endingId={
          finishedGame.endingId && isEndingId(finishedGame.endingId)
            ? finishedGame.endingId
            : undefined
        }
        game={finishedGame}
        onGallery={() => setScreen('endings')}
        onReplay={() => {
          setFinishedGame(null)
          setScreen('creation')
        }}
      />
    )
  }

  if (screen === 'game') {
    return (
      <GameScreen
        onExit={() => setScreen('start')}
        onFinish={(game) => {
          if (game.endingId && isEndingId(game.endingId)) {
            setUnlockedEndings(browserUnlockedEndings.unlock(game.endingId))
          }
          void recordAnonymousMetric('ending_reached')
          setFinishedGame(game)
          setScreen('ending')
        }}
      />
    )
  }

  if (screen === 'creation') {
    return (
      <CreationFlow
        onCancel={() => setScreen('start')}
        onConfirm={(result) => {
          const slot =
            ([1, 2, 3] as const).find(
              (candidate) => persistence.localStore.load(candidate) === null,
            ) ?? 1
          const seed = createCareerSeed()
          const character = buildCharacter({
            id: `character-${seed}`,
            name: result.name,
            allocation: result.allocation,
            origin: result.origin,
            technique: result.technique,
            randomTechnique: result.randomTechnique,
          })
          const store = useGameStore.getState()
          store.novoJogo({ slot, seed, character })
          store.sortearMes()
          store.salvarAtual()
          void recordAnonymousMetric('career_started')
          setScreen('game')
        }}
      />
    )
  }

  const startScreen = (
    <StartScreen
      latestSave={latestSave?.envelope ?? null}
      onContinue={() => {
        if (latestSave) {
          const continueLocal = () => {
            const store = useGameStore.getState()
            if (!store.carregar(latestSave.slot as 1 | 2 | 3)) {
              return false
            }
            const loadedStore = useGameStore.getState()
            if (loadedStore.game && loadedStore.game.status !== 'active') {
              setFinishedGame(loadedStore.game)
              setScreen('ending')
              return true
            }
            if (loadedStore.monthlyEvents.length === 0) {
              loadedStore.sortearMes()
            }
            setScreen('game')
            return true
          }
          if (continueLocal()) {
            return
          }
          void useGameStore
            .getState()
            .abrirJogo(latestSave.slot as 1 | 2 | 3)
            .then((result) => {
              if (result.action === 'conflito') {
                return
              }
              if (result.action === 'vazio') {
                continueLocal()
                return
              }
              const store = useGameStore.getState()
              if (store.game && store.game.status !== 'active') {
                setFinishedGame(store.game)
                setScreen('ending')
                return
              }
              if (store.monthlyEvents.length === 0) {
                store.sortearMes()
              }
              setScreen('game')
            })
            .catch((error: unknown) => {
              console.error('Unable to continue saved game remotely', error)
              continueLocal()
            })
        }
      }}
      onEndings={() => setScreen('endings')}
      onNewGame={() => setScreen('creation')}
      onSettings={() => setScreen('settings')}
      syncStatus={status}
    />
  )

  return (
    <>
      {startScreen}
      {!privacyAccepted && (
        <PrivacyNotice
          onAccept={() => {
            window.localStorage.setItem(PRIVACY_NOTICE_STORAGE_KEY, 'accepted')
            setPrivacyAccepted(true)
          }}
        />
      )}
    </>
  )
}

const createCareerSeed = (): string => {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `career:${crypto.randomUUID()}`
  }

  const values = new Uint32Array(2)
  crypto.getRandomValues(values)
  return `career:${values[0]}-${values[1]}`
}
