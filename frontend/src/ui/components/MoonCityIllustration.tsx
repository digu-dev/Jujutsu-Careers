import { useTranslation } from 'react-i18next'

export function MoonCityIllustration() {
  const { t } = useTranslation()

  return (
    <svg
      aria-label={t('ui.home.illustration')}
      className="h-auto w-full"
      role="img"
      viewBox="0 0 390 220"
    >
      <title>{t('ui.home.illustration')}</title>
      <rect fill="#191919" height="220" width="390" />
      <circle cx="286" cy="68" fill="#d9cdb5" r="42" />
      <circle cx="303" cy="57" fill="#191919" r="42" />
      <path d="M0 164L44 142L80 159L121 128L164 157L209 137L248 164L300 126L347 153L390 134V220H0Z" fill="#0b0b0b" />
      <path d="M0 183H390V220H0Z" fill="#070707" />
      <path d="M22 179V146H52V179H63V132H88V179H103V155H126V179H141V119H170V179H186V143H215V179H232V128H260V179H274V151H305V179H321V137H348V179H366V158H390V220H0V179Z" fill="#101010" />
      <path d="M153 119H160V145H153ZM238 128H245V151H238ZM331 137H338V161H331Z" fill="#c8453b" />
    </svg>
  )
}
