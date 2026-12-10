import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

const scriptDirectory = fileURLToPath(new URL('.', import.meta.url))
const translationsDirectory = join(scriptDirectory, '..', 'src', 'i18n')
const areas = readdirSync(join(translationsDirectory, 'pt'))

const flattenKeys = (value, prefix = '') =>
  Object.entries(value).flatMap(([key, child]) => {
    const fullKey = prefix ? `${prefix}.${key}` : key
    return typeof child === 'object' && child !== null
      ? flattenKeys(child, fullKey)
      : [fullKey]
  })

const getKeys = (language, area) => {
  const path = join(translationsDirectory, language, area)
  const content = JSON.parse(readFileSync(path, 'utf8'))
  return new Set(flattenKeys(content))
}

const errors = []
const englishAreas = new Set(readdirSync(join(translationsDirectory, 'en')))

for (const area of areas) {
  if (!englishAreas.has(area)) {
    errors.push(`Arquivo ausente em en: ${area}`)
    continue
  }

  const portugueseKeys = getKeys('pt', area)
  const englishKeys = getKeys('en', area)

  for (const key of portugueseKeys) {
    if (!englishKeys.has(key)) {
      errors.push(`Chave ausente em en/${area}: ${key}`)
    }
  }

  for (const key of englishKeys) {
    if (!portugueseKeys.has(key)) {
      errors.push(`Chave ausente em pt/${area}: ${key}`)
    }
  }
}

if (errors.length > 0) {
  console.error(errors.join('\n'))
  process.exitCode = 1
} else {
  console.log('i18n: pt e en possuem as mesmas chaves.')
}
