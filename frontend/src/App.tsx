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

export function App() {
  const [screen, setScreen] = useState<
    'start' | 'settings' | 'endings' | 'creation' | 'game' | 'ending'
  >('start')
  const [unlockedEndings, setUnlockedEndings] = useState<EndingId[]>(
    () => browserUnlockedEndings.load(),
  )
  const [finishedGame, setFinishedGame] = useState<GameState | null>(null)
  const [conflict, setConflict] = useState<OpenConflict | null>(null)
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
        onDeleteAll={async () => {
          if (persistence.syncManager) {
            await persistence.syncManager.deleteAllData()
          } else {
            await persistence.localStore.clearAll()
          }
          browserUnlockedEndings.clear()
          setUnlockedEndings([])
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
          const seed = `creation:${result.name}:${result.origin.id}:${result.technique.id}`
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
          setScreen('game')
        }}
      />
    )
  }

  return (
    <StartScreen
      latestSave={latestSave?.envelope ?? null}
      onContinue={() => {
        if (latestSave) {
          void useGameStore
            .getState()
            .abrirJogo(latestSave.slot as 1 | 2 | 3)
            .then((result) => {
              if (result.action !== 'conflito' && result.action !== 'vazio') {
                const store = useGameStore.getState()
                if (store.monthlyEvents.length === 0) {
                  store.sortearMes()
                }
                setScreen('game')
              }
            })
            .catch((error: unknown) => {
              console.error('Unable to continue saved game', error)
            })
        }
      }}
      onEndings={() => setScreen('endings')}
      onNewGame={() => setScreen('creation')}
      onSettings={() => setScreen('settings')}
      syncStatus={status}
    />
  )
}
