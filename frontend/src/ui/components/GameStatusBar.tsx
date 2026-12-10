import { useTranslation } from 'react-i18next'
import { useGameStore } from '../../store/gameStore'

type GameStatusBarProps = {
  onOpenProfile: () => void
}

export function GameStatusBar({ onOpenProfile }: GameStatusBarProps) {
  const { t } = useTranslation()
  const game = useGameStore((state) => state.game)
  if (!game) {
    return null
  }

  const { character } = game
  const energy = character.vitals.energy
  return (
    <header
      aria-label={t('events.game.status')}
      className="fixed inset-x-0 top-0 z-10 border-b border-zinc-800 bg-ink/95 px-3 py-3 backdrop-blur"
    >
      <div className="mx-auto flex max-w-[390px] items-center gap-2">
        <div className="grid min-w-0 flex-1 grid-cols-5 gap-2 text-center text-[11px]">
          <StatusItem label={t('events.game.month')} value={game.month} />
          <StatusItem label={t('events.game.rank')} value={game.character.rank} />
          <StatusItem
            label={t('events.game.health')}
            value={`${character.vitals.health}/${character.vitals.maximumHealth}`}
          />
          <StatusItem
            label={t('events.game.energy')}
            value={
              energy === undefined
                ? '—'
                : `${energy}/${character.vitals.maximumEnergy ?? '—'}`
            }
          />
          <StatusItem label={t('events.game.stress')} value={character.vitals.stress} />
        </div>
        <button
          aria-label={t('sheet.open')}
          className="min-h-12 min-w-12 rounded border border-zinc-700 text-lg text-blood focus:outline-none focus:ring-2 focus:ring-blood"
          onClick={onOpenProfile}
          type="button"
        >
          ☷
        </button>
      </div>
    </header>
  )
}

function StatusItem({ label, value }: { label: string; value: string | number }) {
  return (
    <div className="min-w-0">
      <p className="truncate uppercase tracking-wider text-zinc-500">{label}</p>
      <p className="mt-1 truncate font-display text-sm text-white">{value}</p>
    </div>
  )
}
