import { useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { createRng } from '../../engine/rng'
import { resolveCombat, type CombatResult } from '../../engine/combat'
import type { CombatEvent, CombatPosture } from '../../engine/types'
import { useGameStore } from '../../store/gameStore'
import { GameStatusBar } from '../components/GameStatusBar'

type CombatScreenProps = {
  event: CombatEvent
  onComplete: () => void
  onOpenProfile: () => void
}

const postures: readonly CombatPosture[] = [
  'attack',
  'defend',
  'technique',
  'observe',
  'flee',
]

const postureKeys: Record<CombatPosture, string> = {
  attack: 'events.combat.postures.attack',
  defend: 'events.combat.postures.defend',
  technique: 'events.combat.postures.technique',
  observe: 'events.combat.postures.observe',
  flee: 'events.combat.postures.flee',
}

export function CombatScreen({
  event,
  onComplete,
  onOpenProfile,
}: CombatScreenProps) {
  const { t } = useTranslation()
  const game = useGameStore((state) => state.game)
  const resolve = useGameStore((state) => state.resolverCombate)
  const seed = `${game?.seed ?? 'combat'}:${event.id}:${game?.month ?? 1}`
  const rounds = useMemo(() => createRng(seed).int(3, 5), [seed])
  const [selectedPostures, setSelectedPostures] = useState<CombatPosture[]>([])
  const [log, setLog] = useState<string[]>([])
  const [result, setResult] = useState<CombatResult | null>(null)

  if (!game || !event.enemy) {
    return null
  }

  const choosePosture = (posture: CombatPosture) => {
    if (result || selectedPostures.length >= rounds) {
      return
    }

    const nextPostures = [...selectedPostures, posture]
    setSelectedPostures(nextPostures)
    setLog((current) => [
      ...current,
      t('events.combat.log.round', {
        round: nextPostures.length,
        posture: t(postureKeys[posture]),
      }),
    ])

    if (nextPostures.length === rounds) {
      const combatResult = resolveCombat(
        game.character,
        event.enemy,
        createRng(seed),
        nextPostures,
      )
      resolve(combatResult)
      setResult(combatResult)
      setLog((current) => [
        ...current,
        ...combatResult.roundRolls.map((roll) =>
          t('events.combat.log.d20', {
            round: roll.round,
            playerRoll: roll.playerRoll,
            enemyRoll: roll.enemyRoll,
            result: roll.success
              ? t('events.combat.log.success')
              : t('events.combat.log.failure'),
          }),
        ),
      ])
    }
  }

  const enemyHealth = result?.remainingEnemyHealth ?? event.enemy.maximumHealth

  return (
    <main className="min-h-screen bg-ink px-5 pb-10 pt-24 text-white">
      <GameStatusBar onOpenProfile={onOpenProfile} />
      <div className="mx-auto w-full max-w-[390px]">
        <p className="text-xs uppercase tracking-[0.3em] text-blood">
          {t('events.combat.eyebrow')}
        </p>
        <h1 className="mt-3 font-display text-4xl">{t(event.titleKey)}</h1>

        <section className="mt-6 rounded border border-blood/60 bg-zinc-950 p-4">
          <h2 className="font-display text-2xl">{t(event.enemy.nameKey)}</h2>
          <p className="mt-2 text-sm text-zinc-400">
            {t('events.combat.enemyRank', { rank: event.enemy.rank })}
          </p>
          <div className="mt-4 flex items-center justify-between text-sm">
            <span className="text-zinc-400">{t('events.combat.enemyHealth')}</span>
            <strong className="text-blood">
              {enemyHealth}/{event.enemy.maximumHealth}
            </strong>
          </div>
        </section>

        <section className="mt-6">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-xl">{t('events.combat.round', { current: Math.min(selectedPostures.length + 1, rounds), total: rounds })}</h2>
            <span className="text-xs uppercase tracking-widest text-zinc-500">
              {t('events.combat.choosePosture')}
            </span>
          </div>
          <div className="mt-3 grid grid-cols-2 gap-3">
            {postures.map((posture) => (
              <button
                className="min-h-12 rounded border border-zinc-800 bg-zinc-950 px-3 py-3 text-left font-display text-lg transition hover:border-blood disabled:opacity-40"
                disabled={Boolean(result)}
                key={posture}
                onClick={() => choosePosture(posture)}
                type="button"
              >
                {t(postureKeys[posture])}
              </button>
            ))}
          </div>
        </section>

        <section className="mt-6 rounded border border-zinc-800 bg-zinc-950 p-4">
          <h2 className="font-display text-xl text-zinc-300">{t('events.combat.log.title')}</h2>
          <div className="mt-3 grid gap-2 text-sm text-zinc-400">
            {log.length > 0 ? log.map((entry, index) => <p key={`${entry}-${index}`}>{entry}</p>) : <p>{t('events.combat.log.empty')}</p>}
          </div>
        </section>

        {result && (
          <section className="mt-6 rounded border border-blood bg-blood/10 p-4">
            <h2 className="font-display text-2xl text-blood">
              {t(`events.combat.outcomes.${result.outcome}`)}
            </h2>
            <p className="mt-2 text-sm text-zinc-300">
              {              t('events.combat.result', {
                playerWins: result.playerWins,
                enemyWins: result.enemyWins,
              })}
            </p>
            <button
              className="mt-6 min-h-12 w-full rounded bg-blood px-4 py-3 font-display text-lg"
              onClick={onComplete}
              type="button"
            >
              {t('events.combat.continue')}
            </button>
          </section>
        )}
      </div>
    </main>
  )
}
