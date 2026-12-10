import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { SAVE_SLOTS, type SaveSlot } from '../../persistence/localStore'
import { LanguageSelector } from '../components/LanguageSelector'

type SettingsScreenProps = {
  onExport: (slot: SaveSlot) => void | Promise<void>
  onImport: (slot: SaveSlot, json: string) => void | Promise<void>
  onDeleteAll: () => void | Promise<void>
  onBack?: () => void
}

const TEXT_SIZE_STORAGE_KEY = 'jujutsu-career.text-size'
const SOUND_STORAGE_KEY = 'jujutsu-career.sound'

export function SettingsScreen({
  onExport,
  onImport,
  onDeleteAll,
  onBack,
}: SettingsScreenProps) {
  const { t } = useTranslation()
  const [deleted, setDeleted] = useState(false)
  const [imported, setImported] = useState(false)
  const [importError, setImportError] = useState(false)
  const [textSize, setTextSize] = useState(() => {
    if (typeof window === 'undefined') {
      return 'medium'
    }
    return window.localStorage.getItem(TEXT_SIZE_STORAGE_KEY) ?? 'medium'
  })
  const [sound, setSound] = useState(() => {
    if (typeof window === 'undefined') {
      return true
    }
    return window.localStorage.getItem(SOUND_STORAGE_KEY) !== 'off'
  })

  const changeTextSize = (nextSize: string) => {
    setTextSize(nextSize)
    window.localStorage.setItem(TEXT_SIZE_STORAGE_KEY, nextSize)
    document.documentElement.dataset.textSize = nextSize
  }

  const changeSound = (enabled: boolean) => {
    setSound(enabled)
    window.localStorage.setItem(SOUND_STORAGE_KEY, enabled ? 'on' : 'off')
  }

  const deleteAll = async () => {
    if (!window.confirm(t('ui.settings.deleteConfirm'))) {
      return
    }
    await onDeleteAll()
    setDeleted(true)
  }

  return (
    <main aria-labelledby="settings-title" className="min-h-screen bg-ink px-5 py-8 text-white">
      <section className="mx-auto max-w-[390px] rounded border border-zinc-800 bg-zinc-950 p-5">
      <h1 id="settings-title" className="font-display text-3xl text-white">
        {t('ui.settings.title')}
      </h1>
      <div className="mt-5 grid gap-4">
        <LanguageSelector />
        <label className="grid gap-2 text-sm text-zinc-300">
          <span>{t('ui.settings.textSize')}</span>
          <select
            aria-label={t('ui.settings.textSize')}
            className="min-h-12 rounded border border-zinc-700 bg-zinc-900 px-3 text-white"
            onChange={(event) => changeTextSize(event.target.value)}
            value={textSize}
          >
            <option value="small">{t('ui.settings.textSmall')}</option>
            <option value="medium">{t('ui.settings.textMedium')}</option>
            <option value="large">{t('ui.settings.textLarge')}</option>
          </select>
        </label>
        <label className="flex min-h-12 items-center justify-between rounded border border-zinc-800 px-3 text-sm text-zinc-300">
          <span>{t('ui.settings.sound')}</span>
          <input
            aria-label={t('ui.settings.sound')}
            checked={sound}
            className="h-5 w-5 accent-blood"
            onChange={(event) => changeSound(event.target.checked)}
            type="checkbox"
          />
        </label>
      </div>
      <div className="mt-5 flex flex-col gap-3">
        {SAVE_SLOTS.map((slot) => (
          <div className="grid gap-2 sm:grid-cols-2" key={slot}>
            <button
              className="min-h-12 rounded border border-zinc-700 px-4 py-3 text-left text-zinc-200"
              onClick={() => void onExport(slot)}
              type="button"
            >
              {t('ui.settings.exportSlot', { value: slot })}
            </button>
            <label className="flex min-h-12 cursor-pointer items-center rounded border border-zinc-700 px-4 py-3 text-left text-zinc-200 focus-within:ring-2 focus-within:ring-blood">
              <span>{t('ui.settings.importSlot', { value: slot })}</span>
              <input
                accept="application/json,.json"
                className="sr-only"
                onChange={(event) => {
                  const file = event.target.files?.[0]
                  event.target.value = ''
                  if (!file) {
                    return
                  }
                  void file
                    .text()
                    .then((json) => onImport(slot, json))
                    .then(() => {
                      setImportError(false)
                      setImported(true)
                    })
                    .catch(() => {
                      setImported(false)
                      setImportError(true)
                    })
                }}
                type="file"
              />
            </label>
          </div>
        ))}
        <button
          className="rounded border border-blood px-4 py-3 text-left text-[#F08A80]"
          onClick={() => void deleteAll()}
          type="button"
        >
          {t('ui.settings.deleteAll')}
        </button>
      </div>
      {imported && <p className="mt-4 text-sm text-zinc-300" role="status">{t('ui.settings.importSuccess')}</p>}
      {importError && <p className="mt-4 text-sm text-blood" role="alert">{t('ui.settings.importError')}</p>}
      {deleted && <p className="mt-4 text-sm text-zinc-400">{t('ui.settings.deleteDone')}</p>}
      {onBack && (
        <button
          className="mt-5 min-h-12 w-full rounded border border-zinc-700 px-4 py-3 text-zinc-200"
          onClick={onBack}
          type="button"
        >
          {t('ui.home.back')}
        </button>
      )}
      </section>
    </main>
  )
}
