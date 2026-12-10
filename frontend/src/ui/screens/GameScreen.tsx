import { AnimatePresence, motion } from 'framer-motion'
import { Fragment, useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import {
  CHOICE_DEATH_RISK_WARNING_THRESHOLD,
  CHOICE_DIFFICULTY_EASY_MAX,
  CHOICE_DIFFICULTY_RISKY_MAX,
} from '../../engine/config'
import type { Choice, CombatEvent, GameState, Stats } from '../../engine/types'
import { useGameStore } from '../../store/gameStore'
import { CharacterSheet } from './CharacterSheet'
import { CombatScreen } from './CombatScreen'
import { MonthlySummaryScreen } from './MonthlySummaryScreen'
import { GameStatusBar } from '../components/GameStatusBar'

type GameScreenProps = {
  onExit: () => void
  onFinish: (game: GameState) => void
}

const statLabelKeys: Record<keyof Stats, string> = {
  cursedEnergy: 'creation.attributeCursedEnergy',
  control: 'creation.attributeControl',
  physicalStrength: 'creation.attributePhysicalStrength',
  intelligence: 'creation.attributeIntelligence',
  charisma: 'creation.attributeCharisma',
}

const difficultyKey = (difficulty: number): string => {
  if (difficulty <= CHOICE_DIFFICULTY_EASY_MAX) {
    return 'events.game.easy'
  }
  if (difficulty <= CHOICE_DIFFICULTY_RISKY_MAX) {
    return 'events.game.risky'
  }
  return 'events.game.dangerous'
}

export function GameScreen({ onExit, onFinish }: GameScreenProps) {
  const { t } = useTranslation()
  const game = useGameStore((state) => state.game)
  const monthlyEvents = useGameStore((state) => state.monthlyEvents)
  const currentEventIndex = useGameStore((state) => state.currentEventIndex)
  const choose = useGameStore((state) => state.escolher)
  const advance = useGameStore((state) => state.avancarEvento)
  const drawMonth = useGameStore((state) => state.sortearMes)
  const monthSummary = useGameStore((state) => state.monthSummary)
  const lastCheck = useGameStore((state) => state.lastCheck)
  const clearMonthSummary = useGameStore((state) => state.limparResumoMes)
  const [selectedChoice, setSelectedChoice] = useState<Choice | null>(null)
  const [profileOpen, setProfileOpen] = useState(false)

  const selectedEvent = monthlyEvents[currentEventIndex]?.event

  useEffect(() => {
    setSelectedChoice(null)
  }, [currentEventIndex, selectedEvent?.id])

  const advanceToNextEvent = () => {
    advance()
    const state = useGameStore.getState()
    if (
      state.game?.status === 'active' &&
      state.monthlyEvents.length === 0 &&
      !state.monthSummary
    ) {
      drawMonth()
    }
  }

  if (monthSummary && game) {
    return (
      <>
        <MonthlySummaryScreen
          onContinue={() => {
            clearMonthSummary()
            drawMonth()
          }}
          onOpenProfile={() => setProfileOpen(true)}
          summary={monthSummary}
        />
        {profileOpen && (
          <CharacterSheet game={game} onClose={() => setProfileOpen(false)} />
        )}
      </>
    )
  }

  if (!game || !selectedEvent) {
    return (
      <main className="min-h-screen bg-ink px-5 py-8 text-white">
        <div className="mx-auto max-w-[390px]">
          <p className="text-sm text-zinc-400">{t('events.game.noEvent')}</p>
          <button
            className="mt-6 min-h-12 rounded border border-blood px-4 py-3 text-blood"
            onClick={onExit}
            type="button"
          >
            {t('ui.home.back')}
          </button>
        </div>
      </main>
    )
  }

  const selectChoice = (choice: Choice) => {
    if (selectedChoice) {
      return
    }
    choose(choice.id)
    setSelectedChoice(choice)
  }

  if (selectedEvent.eventType === 'combat' && selectedEvent.enemy) {
    return (
      <>
        <CombatScreen
          event={selectedEvent as CombatEvent}
          onComplete={() => {
            const state = useGameStore.getState()
            if (state.game?.status !== 'active') {
              if (state.game) {
                onFinish(state.game)
              } else {
                onExit()
              }
              return
            }
            advanceToNextEvent()
          }}
          onOpenProfile={() => setProfileOpen(true)}
        />
        {profileOpen && (
          <CharacterSheet game={game} onClose={() => setProfileOpen(false)} />
        )}
      </>
    )
  }

  return (
    <main className="min-h-screen bg-ink px-5 pb-10 pt-24 text-white">
      <GameStatusBar onOpenProfile={() => setProfileOpen(true)} />
      <div className="mx-auto w-full max-w-[390px]">
        <AnimatePresence mode="wait">
          {!selectedChoice ? (
            <motion.section
              key={selectedEvent.id}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.18 }}
            >
              <p className="text-xs uppercase tracking-[0.3em] text-blood">
                {t('events.screenTitle')}
              </p>
              <RevealText
                as="h1"
                className="mt-3 font-display text-4xl leading-tight"
                text={t(selectedEvent.titleKey)}
              />
              <RevealText
                as="p"
                className="mt-5 text-base leading-7 text-zinc-300"
                text={t(selectedEvent.descriptionKey)}
              />
              <div className="mt-8 grid gap-3">
                {selectedEvent.choices.map((choice) => (
                  <ChoiceCard
                    choice={choice}
                    key={choice.id}
                    onSelect={() => selectChoice(choice)}
                  />
                ))}
              </div>
            </motion.section>
          ) : (
            <motion.section
              key={`${selectedEvent.id}:result`}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.18 }}
            >
              <p className="text-xs uppercase tracking-[0.3em] text-blood">
                {t('events.game.result')}
              </p>
              <h1 className="mt-3 font-display text-4xl leading-tight">
                {t(selectedEvent.titleKey)}
              </h1>
              <div className="mt-6 rounded border border-zinc-800 bg-zinc-950 p-5">
                {lastCheck && (
                  <p className="mb-3 text-sm text-zinc-300">
                    {t('events.game.d20Result', {
                      roll: lastCheck.roll,
                      modifier: lastCheck.modifier,
                      total: lastCheck.total,
                      difficulty: lastCheck.difficulty,
                    })}
                  </p>
                )}
                <p className="text-sm uppercase tracking-widest text-zinc-500">
                  {lastCheck && !lastCheck.success
                    ? t('events.game.checkFailed')
                    : t(selectedChoice.outcome.textKey)}
                </p>
              </div>
              <button
                className="mt-8 min-h-12 w-full rounded bg-blood px-4 py-3 font-display text-lg tracking-wide"
                onClick={() => {
                  if (game.status !== 'active') {
                    onFinish(game)
                    return
                  }
                  advanceToNextEvent()
                }}
                type="button"
              >
                {t('events.game.continue')}
              </button>
            </motion.section>
          )}
        </AnimatePresence>
      </div>
      {profileOpen && (
        <CharacterSheet game={game} onClose={() => setProfileOpen(false)} />
      )}
    </main>
  )
}

function ChoiceCard({
  choice,
  onSelect,
}: {
  choice: Choice
  onSelect: () => void
}) {
  const { t } = useTranslation()
  const test = choice.test
  return (
    <button
      className="min-h-12 rounded border border-zinc-800 bg-zinc-950 p-5 text-left transition hover:border-blood focus:outline-none focus:ring-2 focus:ring-blood"
      onClick={onSelect}
      type="button"
    >
      <span className="block font-display text-xl text-white">{t(choice.labelKey)}</span>
      {test && (
        <span className="mt-3 block text-xs text-zinc-400">
          {t('events.game.difficulty', { value: t(difficultyKey(test.difficulty)) })}
          <span className="ml-2 text-zinc-600">
            {t(statLabelKeys[test.attribute])}
          </span>
        </span>
      )}
      {test && test.deathRisk > CHOICE_DEATH_RISK_WARNING_THRESHOLD && (
        <span className="mt-3 block text-xs font-medium uppercase tracking-wide text-blood">
          {t('events.game.deathWarning')}
        </span>
      )}
    </button>
  )
}

export function RevealText({
  text,
  className,
  as,
}: {
  text: string
  className: string
  as: 'h1' | 'p'
}) {
  const Component = motion[as]
  const words = text.split(' ')

  return (
    <Component
      className={className}
      initial="hidden"
      animate="visible"
      variants={{
        hidden: {},
        visible: { transition: { staggerChildren: 0.025 } },
      }}
      aria-label={text}
    >
      {words.map((word, index) => (
        <Fragment key={`${word}-${index}`}>
          <motion.span
            className="inline-block"
            variants={{
              hidden: { opacity: 0, y: 4 },
              visible: { opacity: 1, y: 0 },
            }}
            transition={{ duration: 0.12 }}
          >
            {word}
          </motion.span>
          {index < words.length - 1 ? ' ' : null}
        </Fragment>
      ))}
    </Component>
  )
}
