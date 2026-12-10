import { useTranslation } from 'react-i18next'
import type { MonthlySummary, Stats } from '../../engine/types'
import { GameStatusBar } from '../components/GameStatusBar'

type MonthlySummaryScreenProps = {
  summary: MonthlySummary
  onContinue: () => void
  onOpenProfile: () => void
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

export function MonthlySummaryScreen({
  summary,
  onContinue,
  onOpenProfile,
}: MonthlySummaryScreenProps) {
  const { t } = useTranslation()
  const bonds = Object.entries(summary.bonds)

  return (
    <main className="min-h-screen bg-ink px-5 pb-10 pt-24 text-white">
      <GameStatusBar onOpenProfile={onOpenProfile} />
      <div className="mx-auto w-full max-w-[390px]">
        <p className="text-xs uppercase tracking-[0.3em] text-blood">
          {t('summary.eyebrow')}
        </p>
        <h1 className="mt-3 font-display text-4xl">{t('summary.title')}</h1>
        <p className="mt-2 text-sm text-zinc-400">
          {t('summary.month', { value: summary.month })}
        </p>

        <section className="mt-8">
          <h2 className="font-display text-xl text-zinc-300">{t('summary.attributes')}</h2>
          <div className="mt-3 grid gap-2">
            {statKeys.map((key) => (
              <div className="flex items-center justify-between rounded bg-zinc-950 px-4 py-3" key={key}>
                <span className="text-sm text-zinc-300">{t(statLabelKeys[key])}</span>
                <strong className={summary.stats[key] && summary.stats[key] < 0 ? 'text-blood' : 'text-white'}>
                  {formatDelta(summary.stats[key] ?? 0)}
                </strong>
              </div>
            ))}
          </div>
        </section>

        <section className="mt-8">
          <h2 className="font-display text-xl text-zinc-300">{t('summary.bonds')}</h2>
          <div className="mt-3 grid gap-2">
            {bonds.length > 0 ? (
              bonds.map(([id, value]) => (
                <p className="rounded bg-zinc-950 px-4 py-3 text-sm text-zinc-300" key={id}>
                  {t(`npcs.${id}.name`, { defaultValue: id })}: {formatDelta(value)}
                </p>
              ))
            ) : (
              <p className="text-sm text-zinc-600">{t('summary.empty')}</p>
            )}
          </div>
        </section>

        <section className="mt-8 rounded border border-zinc-800 bg-zinc-950 p-4">
          <h2 className="font-display text-xl text-zinc-300">{t('summary.rank')}</h2>
          <p className="mt-2 text-blood">
            {summary.rankBefore} → {summary.rankAfter}
          </p>
        </section>

        <button
          className="mt-8 min-h-12 w-full rounded bg-blood px-4 py-3 font-display text-lg tracking-wide"
          onClick={onContinue}
          type="button"
        >
          {t('summary.continue')}
        </button>
      </div>
    </main>
  )
}

const formatDelta = (value: number): string => (value > 0 ? `+${value}` : String(value))
