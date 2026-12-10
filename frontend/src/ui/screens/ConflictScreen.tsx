import { useTranslation } from 'react-i18next'
import type { OpenConflict, OpenVersion } from '../../persistence/syncManager'

type ConflictScreenProps = {
  conflict: OpenConflict
  onChoose: (choice: 'local' | 'remote') => void | Promise<void>
}

const VersionCard = ({
  label,
  version,
}: {
  label: string
  version: OpenVersion
}) => {
  const { t } = useTranslation()

  return (
    <article className="rounded border border-zinc-700 bg-zinc-900 p-4 text-left">
      <h2 className="font-display text-xl text-white">{label}</h2>
      <p className="mt-3 text-sm text-zinc-300">{t('ui.conflict.month', { value: version.month })}</p>
      <p className="text-sm text-zinc-300">{t('ui.conflict.rank', { value: version.rank })}</p>
      <p className="text-sm text-zinc-300">{t('ui.conflict.revision', { value: version.revision })}</p>
      <p className="text-sm text-zinc-300">
        {t('ui.conflict.date', {
          value: new Date(version.updatedAt).toLocaleString(),
        })}
      </p>
      <p className="mt-2 text-xs uppercase tracking-wide text-zinc-500">
        {version.closed ? t('ui.conflict.closed') : t('ui.conflict.active')}
      </p>
    </article>
  )
}

export function ConflictScreen({ conflict, onChoose }: ConflictScreenProps) {
  const { t } = useTranslation()

  return (
    <main className="min-h-screen bg-ink px-6 py-10 text-white">
      <div className="mx-auto max-w-2xl">
        <h1 className="font-display text-4xl text-blood">{t('ui.conflict.title')}</h1>
        <p className="mt-3 text-zinc-300">{t('ui.conflict.description')}</p>
        <div className="mt-8 grid gap-4 sm:grid-cols-2">
          <VersionCard label={t('ui.conflict.local')} version={conflict.localVersion} />
          <VersionCard label={t('ui.conflict.remote')} version={conflict.remoteVersion} />
        </div>
        <div className="mt-8 flex flex-col gap-3 sm:flex-row">
          <button
            className="rounded bg-blood px-4 py-3 font-semibold text-white"
            onClick={() => void onChoose('local')}
            type="button"
          >
            {t('ui.conflict.useLocal')}
          </button>
          <button
            className="rounded border border-zinc-600 px-4 py-3 font-semibold text-white"
            onClick={() => void onChoose('remote')}
            type="button"
          >
            {t('ui.conflict.useRemote')}
          </button>
        </div>
      </div>
    </main>
  )
}
