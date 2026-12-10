import { motion } from 'framer-motion'
import { useTranslation } from 'react-i18next'
import type { SaveEnvelope } from '../../persistence/localStore'
import { MoonCityIllustration } from '../components/MoonCityIllustration'
import { SyncStatusIcon } from '../components/SyncStatusIcon'

type StartScreenProps = {
  latestSave: SaveEnvelope | null
  syncStatus: SaveEnvelope['syncStatus']
  onNewGame: () => void
  onContinue: () => void
  onEndings: () => void
  onSettings: () => void
}

export function StartScreen({
  latestSave,
  syncStatus,
  onNewGame,
  onContinue,
  onEndings,
  onSettings,
}: StartScreenProps) {
  const { t } = useTranslation()
  const rank = latestSave ? String(latestSave.state.character.rank) : null
  const feedbackUrl =
    import.meta.env.VITE_FEEDBACK_URL ??
    'https://github.com/digu-dev/jujutsu-career/issues/new'

  return (
    <motion.main
      aria-labelledby="app-title"
      className="min-h-screen bg-ink px-5 pb-10 pt-5 text-white"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
    >
      <div className="mx-auto flex w-full max-w-[390px] flex-col">
        <div className="mb-5 flex justify-end">
          <SyncStatusIcon status={syncStatus} />
        </div>
        <div className="overflow-hidden rounded border border-zinc-800 bg-zinc-950 shadow-2xl shadow-black/30">
          <MoonCityIllustration />
          <div className="px-5 pb-6 pt-7 text-center">
            <h1
              id="app-title"
              className="font-display text-5xl font-semibold tracking-wide text-blood"
            >
              {t('ui.app.title')}
            </h1>
            <p className="mt-3 font-body text-sm text-zinc-400">
              {t('ui.app.subtitle')}
            </p>
          </div>
        </div>
        <nav aria-label={t('ui.app.title')} className="mt-6 grid gap-3">
          <button
            className="min-h-12 rounded bg-blood px-4 py-3 font-display text-lg tracking-wide text-white transition hover:bg-red-700 focus:outline-none focus:ring-2 focus:ring-blood"
            onClick={onNewGame}
            type="button"
          >
            {t('ui.home.newGame')}
          </button>
          <button
            className="min-h-12 rounded border border-zinc-700 bg-zinc-900 px-4 py-3 text-left text-white transition hover:border-zinc-500 disabled:cursor-not-allowed disabled:opacity-45 focus:outline-none focus:ring-2 focus:ring-blood"
            disabled={!latestSave}
            onClick={onContinue}
            type="button"
          >
            <span className="block font-display text-lg tracking-wide">
              {t('ui.home.continue')}
            </span>
            <span className="block text-xs text-zinc-400">
              {latestSave && rank
                ? t('ui.home.continueWithSave', {
                    month: latestSave.state.month,
                    rank,
                  })
                : t('ui.home.noSave')}
            </span>
          </button>
          <button
            className="min-h-12 rounded border border-zinc-800 px-4 py-3 text-left text-zinc-300 transition hover:border-zinc-600 focus:outline-none focus:ring-2 focus:ring-blood"
            onClick={onEndings}
            type="button"
          >
            {t('ui.home.endings')}
          </button>
          <button
            className="min-h-12 rounded border border-zinc-800 px-4 py-3 text-left text-zinc-300 transition hover:border-zinc-600 focus:outline-none focus:ring-2 focus:ring-blood"
            onClick={onSettings}
            type="button"
          >
            {t('ui.home.settings')}
          </button>
        </nav>
        <a
          className="mt-5 self-center text-xs text-zinc-500 underline-offset-4 hover:text-zinc-300 hover:underline"
          href={feedbackUrl}
          rel="noreferrer"
          target="_blank"
        >
          {t('ui.feedback')}
        </a>
      </div>
    </motion.main>
  )
}
