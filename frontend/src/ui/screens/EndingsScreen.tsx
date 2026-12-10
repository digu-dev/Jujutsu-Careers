import { useTranslation } from 'react-i18next'
import { ENDING_DEFINITIONS, type EndingId } from '../../engine/endings'

type EndingsScreenProps = {
  unlockedEndings?: readonly EndingId[]
  onBack: () => void
}

export function EndingsScreen({
  unlockedEndings = [],
  onBack,
}: EndingsScreenProps) {
  const { t } = useTranslation()

  return (
    <main className="min-h-screen bg-ink px-5 py-8 text-white">
      <div className="mx-auto max-w-[390px]">
        <h1 className="font-display text-4xl text-blood">{t('ui.home.endings')}</h1>
        <p className="mt-3 text-sm text-zinc-400">
          {t('endingsGallery.progress', {
            unlocked: unlockedEndings.length,
            total: ENDING_DEFINITIONS.length,
          })}
        </p>
        <ul className="mt-5 space-y-3">
          {ENDING_DEFINITIONS.map((ending) => {
            const unlocked = unlockedEndings.includes(ending.id)
            return (
              <li
                className={`rounded border p-4 ${
                  unlocked
                    ? 'border-blood/60 bg-blood/5 text-zinc-200'
                    : 'border-zinc-800 text-zinc-600'
                }`}
                key={ending.id}
              >
                <h2 className="font-display text-xl">
                  {unlocked ? t(ending.titleKey) : t('endingsGallery.lockedTitle')}
                </h2>
                <p className="mt-2 text-sm">
                  {unlocked ? t(ending.descriptionKey) : t('endingsGallery.lockedDescription')}
                </p>
              </li>
            )
          })}
        </ul>
        <button
          className="mt-8 min-h-12 w-full rounded border border-zinc-700 px-4 py-3 text-zinc-200"
          onClick={onBack}
          type="button"
        >
          {t('ui.home.back')}
        </button>
      </div>
    </main>
  )
}
