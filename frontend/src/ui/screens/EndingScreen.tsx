import { useTranslation } from 'react-i18next'
import { ENDING_DEFINITIONS, type EndingId } from '../../engine/endings'
import type { GameState, Stats } from '../../engine/types'

type EndingScreenProps = {
  game: GameState
  endingId?: EndingId
  onReplay: () => void
  onGallery: () => void
}

const statKeys: readonly (keyof Stats)[] = [
  'cursedEnergy',
  'control',
  'physicalStrength',
  'intelligence',
  'charisma',
]

const statLabelKeys: Record<keyof Stats, string> = {
  cursedEnergy: 'creation.attributeCursedEnergy',
  control: 'creation.attributeControl',
  physicalStrength: 'creation.attributePhysicalStrength',
  intelligence: 'creation.attributeIntelligence',
  charisma: 'creation.attributeCharisma',
}

export function EndingScreen({
  game,
  endingId,
  onReplay,
  onGallery,
}: EndingScreenProps) {
  const { t } = useTranslation()
  const ending = ENDING_DEFINITIONS.find((item) => item.id === endingId)

  return (
    <main className="min-h-screen bg-ink px-5 py-8 text-white">
      <div className="mx-auto max-w-[390px]">
        <p className="text-xs uppercase tracking-[0.3em] text-blood">
          {t('ending.eyebrow')}
        </p>
        <h1 className="mt-3 font-display text-5xl text-blood">
          {ending ? t(ending.titleKey) : t('ending.unknownTitle')}
        </h1>
        <p className="mt-6 text-base leading-7 text-zinc-300">
          {ending ? t(ending.descriptionKey) : t('ending.unknownDescription')}
        </p>

        <section className="mt-8 rounded border border-zinc-800 bg-zinc-950 p-4">
          <h2 className="font-display text-xl text-zinc-300">{t('ending.statistics')}</h2>
          <div className="mt-4 grid grid-cols-2 gap-2 text-sm">
            <Stat label={t('ending.months')} value={game.month} />
            <Stat label={t('ending.rank')} value={game.character.rank} />
            <Stat label={t('ending.merit')} value={game.character.merit} />
            <Stat label={t('ending.reputation')} value={game.character.reputation} />
            {statKeys.map((key) => (
              <Stat
                key={key}
                label={t(statLabelKeys[key])}
                value={game.character.stats[key]}
              />
            ))}
          </div>
        </section>

        <div className="mt-8 grid gap-3">
          <button
            className="min-h-12 rounded bg-blood px-4 py-3 font-display text-lg"
            onClick={onReplay}
            type="button"
          >
            {t('ending.replay')}
          </button>
          <button
            className="min-h-12 rounded border border-zinc-700 px-4 py-3 text-zinc-200"
            onClick={onGallery}
            type="button"
          >
            {t('ending.gallery')}
          </button>
        </div>
      </div>
    </main>
  )
}

function Stat({ label, value }: { label: string; value: string | number }) {
  return (
    <p className="rounded bg-zinc-900 px-3 py-2">
      <span className="block text-xs text-zinc-500">{label}</span>
      <strong className="mt-1 block text-white">{value}</strong>
    </p>
  )
}
