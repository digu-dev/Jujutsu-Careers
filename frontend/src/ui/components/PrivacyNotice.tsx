import { useTranslation } from 'react-i18next'

type PrivacyNoticeProps = {
  onAccept: () => void
}

export const PRIVACY_NOTICE_STORAGE_KEY = 'jujutsu-career.privacy-notice-v1'

export function PrivacyNotice({ onAccept }: PrivacyNoticeProps) {
  const { t } = useTranslation()

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/80 p-4 sm:items-center">
      <section
        aria-describedby="privacy-description"
        aria-labelledby="privacy-title"
        aria-modal="true"
        className="w-full max-w-[390px] rounded border border-blood bg-zinc-950 p-5 text-white shadow-2xl"
        role="dialog"
      >
        <p className="text-xs uppercase tracking-[0.3em] text-blood">
          {t('ui.privacy.eyebrow')}
        </p>
        <h1 className="mt-3 font-display text-3xl" id="privacy-title">
          {t('ui.privacy.title')}
        </h1>
        <p className="mt-4 text-sm leading-6 text-zinc-300" id="privacy-description">
          {t('ui.privacy.description')}
        </p>
        <p className="mt-3 text-sm leading-6 text-zinc-300">
          {t('ui.privacy.storage')}
        </p>
        <button
          className="mt-6 min-h-12 w-full rounded bg-blood px-4 py-3 font-display text-lg"
          onClick={onAccept}
          type="button"
        >
          {t('ui.privacy.accept')}
        </button>
      </section>
    </div>
  )
}
