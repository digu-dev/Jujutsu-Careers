import { useTranslation } from 'react-i18next'
import {
  changeLanguage,
  type Language,
  SUPPORTED_LANGUAGES,
} from '../../i18n'

export function LanguageSelector() {
  const { i18n, t } = useTranslation()
  const language = i18n.language.startsWith('en') ? 'en' : 'pt'

  const handleChange = (nextLanguage: string) => {
    if (SUPPORTED_LANGUAGES.includes(nextLanguage as Language)) {
      void changeLanguage(nextLanguage as Language)
    }
  }

  return (
    <label className="font-body text-sm text-zinc-300">
      <span className="sr-only">{t('ui.language.label')}</span>
      <select
        aria-label={t('ui.language.label')}
        className="rounded border border-zinc-700 bg-zinc-900 px-3 py-2 text-white"
        value={language}
        onChange={(event) => handleChange(event.target.value)}
      >
        <option value="pt">{t('ui.language.pt')}</option>
        <option value="en">{t('ui.language.en')}</option>
      </select>
    </label>
  )
}
