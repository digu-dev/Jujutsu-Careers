import { useTranslation } from 'react-i18next'
import { allEvents } from '../../content/events'
import { techniques } from '../../content/techniques'
import type { GameState, Stats } from '../../engine/types'

type CharacterSheetProps = {
  game: GameState
  onClose: () => void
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

export function CharacterSheet({ game, onClose }: CharacterSheetProps) {
  const { t } = useTranslation()
  const character = game.character
  const technique = techniques.find((item) => item.id === character.techniqueId)
  const history = game.history.slice().reverse()
  const flags = Object.entries(character.flags)
  const bonds = Object.entries(character.npcRelations)

  return (
    <aside
      aria-modal="true"
      className="fixed inset-0 z-30 overflow-y-auto bg-ink px-5 py-6 text-white"
      role="dialog"
    >
      <div className="mx-auto max-w-[390px]">
        <div className="flex items-center justify-between">
          <h1 className="font-display text-4xl text-blood">{t('sheet.title')}</h1>
          <button
            aria-label={t('sheet.close')}
            className="min-h-12 min-w-12 rounded border border-zinc-700 text-xl text-zinc-300"
            onClick={onClose}
            type="button"
          >
            ×
          </button>
        </div>

        <section className="mt-7">
          <h2 className="font-display text-xl">{character.name}</h2>
          <p className="mt-1 text-sm text-zinc-400">
            {t('sheet.rank')}: {character.rank}
          </p>
        </section>

        <section className="mt-7">
          <h2 className="font-display text-xl text-zinc-300">{t('sheet.attributes')}</h2>
          <div className="mt-3 grid grid-cols-2 gap-2">
            {statKeys.map((key) => (
              <p className="rounded bg-zinc-950 px-3 py-2 text-sm" key={key}>
                {t(statLabelKeys[key])}: {character.stats[key]}
              </p>
            ))}
          </div>
        </section>

        <section className="mt-7 rounded border border-zinc-800 bg-zinc-950 p-4">
          <h2 className="font-display text-xl text-zinc-300">{t('sheet.technique')}</h2>
          <p className="mt-2 text-blood">
            {technique ? t(technique.nameKey) : t('sheet.unknown')}
          </p>
          {technique && (
            <p className="mt-2 text-sm text-zinc-400">{t(technique.descriptionKey)}</p>
          )}
        </section>

        <SheetList
          title={t('sheet.bonds')}
          empty={t('sheet.empty')}
          items={bonds.map(([id, value]) => `${t(`npcs.${id}.name`, { defaultValue: id })}: ${value}`)}
        />
        <SheetList
          title={t('sheet.history')}
          empty={t('sheet.empty')}
          items={history.map((eventId) =>
            (() => {
              const event = allEvents.find((candidate) => candidate.id === eventId)
              return event
                ? t(event.titleKey)
                : t(`events.${eventId}.title`, { defaultValue: eventId })
            })(),
          )}
        />
        <SheetList
          title={t('sheet.flags')}
          empty={t('sheet.empty')}
          items={flags.map(([key, value]) => `${key}: ${value ? t('sheet.active') : t('sheet.inactive')}`)}
        />
      </div>
    </aside>
  )
}

function SheetList({
  title,
  empty,
  items,
}: {
  title: string
  empty: string
  items: string[]
}) {
  return (
    <section className="mt-7">
      <h2 className="font-display text-xl text-zinc-300">{title}</h2>
      {items.length > 0 ? (
        <ul className="mt-3 grid gap-2 text-sm text-zinc-400">
          {items.map((item, index) => (
            <li className="rounded bg-zinc-950 px-3 py-2" key={`${item}-${index}`}>
              {item}
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-3 text-sm text-zinc-600">{empty}</p>
      )}
    </section>
  )
}
