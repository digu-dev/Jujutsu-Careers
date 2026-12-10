import { useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { createRng } from '../../engine/rng'
import {
  ATTRIBUTE_MAX,
  ATTRIBUTE_MIN,
  CREATION_POINTS,
} from '../../engine/config'
import {
  allocationTotal,
  buildCharacter,
  isValidAllocation,
  type AttributeAllocation,
} from '../../engine/creation'
import { creationNameKeys } from '../../content/creationNames'
import { origins } from '../../content/origins'
import { techniques } from '../../content/techniques'
import type { Origin, Stats, Technique } from '../../engine/types'

type CreationStep = 0 | 1 | 2 | 3 | 4 | 5

export type CreationResult = {
  name: string
  origin: Origin
  technique: Technique
  allocation: AttributeAllocation
  randomTechnique: boolean
}

type CreationFlowProps = {
  onCancel: () => void
  onConfirm: (result: CreationResult) => void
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

const initialAllocation: AttributeAllocation = {
  cursedEnergy: 4,
  control: 4,
  physicalStrength: 4,
  intelligence: 4,
  charisma: 4,
}

const cardClass = (selected: boolean): string =>
  selected
    ? 'border-blood bg-blood/10'
    : 'border-zinc-800 bg-zinc-950 hover:border-zinc-600'

const createCreationSeed = (): string => {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID()
  }

  const values = new Uint32Array(2)
  crypto.getRandomValues(values)
  return `${values[0]}-${values[1]}`
}

export function CreationFlow({ onCancel, onConfirm }: CreationFlowProps) {
  const { t } = useTranslation()
  const [step, setStep] = useState<CreationStep>(0)
  const [creationSeed] = useState(() => createCreationSeed())
  const [name, setName] = useState('')
  const [nameAttempt, setNameAttempt] = useState(0)
  const [usedNameKeys, setUsedNameKeys] = useState<string[]>([])
  const [originId, setOriginId] = useState<string | null>(null)
  const [techniqueId, setTechniqueId] = useState<string | null>(null)
  const [randomTechnique, setRandomTechnique] = useState(false)
  const [techniqueAttempt, setTechniqueAttempt] = useState(0)
  const [usedTechniqueIds, setUsedTechniqueIds] = useState<string[]>([])
  const [allocation, setAllocation] = useState(initialAllocation)

  const origin = origins.find((candidate) => candidate.id === originId) ?? null
  const technique =
    techniques.find((candidate) => candidate.id === techniqueId) ?? null
  const pointsRemaining = CREATION_POINTS - allocationTotal(allocation)
  const weakAttributes = statKeys.filter(
    (key) => ATTRIBUTE_MIN + allocation[key] === ATTRIBUTE_MIN,
  )
  const character = useMemo(
    () =>
      origin && technique && name.trim() && isValidAllocation(allocation)
        ? buildCharacter({
            id: 'preview-character',
            name: name.trim(),
            allocation,
            origin,
            technique,
            randomTechnique,
          })
        : null,
    [allocation, name, origin, randomTechnique, technique],
  )

  const next = () => {
    if (step === 0 && !name.trim()) {
      return
    }
    if (step === 1 && !origin) {
      return
    }
    if (step === 2 && !technique) {
      return
    }
    if (step === 3 && pointsRemaining !== 0) {
      return
    }
    setStep((current) => Math.min(5, current + 1) as CreationStep)
  }

  const previous = () => {
    if (step === 0) {
      onCancel()
      return
    }
    setStep((current) => Math.max(0, current - 1) as CreationStep)
  }

  const chooseRandomName = () => {
    const availableKeys = creationNameKeys.filter((key) => !usedNameKeys.includes(key))
    const key = createRng(`${creationSeed}:name:${nameAttempt}`).pick(
      availableKeys.length > 0 ? availableKeys : creationNameKeys,
    )
    setName(t(key))
    setUsedNameKeys((keys) =>
      keys.length + 1 >= creationNameKeys.length ? [] : [...keys, key],
    )
    setNameAttempt((attempt) => attempt + 1)
  }

  const chooseRandomTechnique = () => {
    const availableTechniques = techniques.filter(
      (candidate) => !usedTechniqueIds.includes(candidate.id),
    )
    const selected = createRng(`${creationSeed}:technique:${techniqueAttempt}`).pick(
      availableTechniques.length > 0 ? availableTechniques : techniques,
    )
    setTechniqueId(selected.id)
    setRandomTechnique(true)
    setUsedTechniqueIds((ids) =>
      ids.length + 1 >= techniques.length ? [] : [...ids, selected.id],
    )
    setTechniqueAttempt((attempt) => attempt + 1)
  }

  const changeAttribute = (key: keyof Stats, amount: number) => {
    setAllocation((current) => {
      const nextValue = current[key] + amount
      if (nextValue < 0 || nextValue > ATTRIBUTE_MAX - ATTRIBUTE_MIN) {
        return current
      }

      if (amount > 0 && pointsRemaining <= 0) {
        return current
      }
      return { ...current, [key]: nextValue }
    })
  }

  return (
    <main className="min-h-screen bg-ink px-5 py-6 text-white">
      <div className="mx-auto flex min-h-[calc(100vh-3rem)] w-full max-w-[390px] flex-col">
        <header className="flex items-center justify-between">
          <button
            className="min-h-12 px-2 text-sm text-zinc-400 underline"
            onClick={previous}
            type="button"
          >
            {t('creation.back')}
          </button>
          <span className="text-xs uppercase tracking-widest text-zinc-400">
            {t('creation.step', { current: step + 1, total: 6 })}
          </span>
        </header>

        <section className="mt-8 flex-1">
          <p className="text-xs uppercase tracking-[0.3em] text-[#F08A80]">
            {t('creation.screenTitle')}
          </p>
          {step === 0 && (
            <NameStep
              name={name}
              onChange={setName}
              onRandom={chooseRandomName}
            />
          )}
          {step === 1 && (
            <OriginStep
              selectedId={originId}
              onSelect={setOriginId}
            />
          )}
          {step === 2 && (
            <TechniqueStep
              selectedId={techniqueId}
              randomSelected={randomTechnique}
              onSelect={(id) => {
                setTechniqueId(id)
                setRandomTechnique(false)
              }}
              onRandom={chooseRandomTechnique}
            />
          )}
          {step === 3 && (
            <AttributeStep
              allocation={allocation}
              pointsRemaining={pointsRemaining}
              weakAttributes={weakAttributes}
              onChange={changeAttribute}
            />
          )}
          {step === 4 && character && origin && technique && (
            <SheetStep character={character} origin={origin} technique={technique} />
          )}
          {step === 5 && character && origin && technique && (
            <ConfirmationStep
              character={character}
              origin={origin}
              technique={technique}
              onConfirm={() =>
                onConfirm({
                  name: name.trim(),
                  origin,
                  technique,
                  allocation,
                  randomTechnique,
                })
              }
            />
          )}
        </section>

        {step < 5 && (
          <button
            className="mt-8 min-h-12 rounded bg-blood px-4 py-3 font-display text-lg tracking-wide disabled:cursor-not-allowed disabled:opacity-40"
            disabled={
              (step === 0 && !name.trim()) ||
              (step === 1 && !origin) ||
              (step === 2 && !technique) ||
              (step === 3 && pointsRemaining !== 0)
            }
            onClick={next}
            type="button"
          >
            {t('creation.next')}
          </button>
        )}
      </div>
    </main>
  )
}

function NameStep({
  name,
  onChange,
  onRandom,
}: {
  name: string
  onChange: (value: string) => void
  onRandom: () => void
}) {
  const { t } = useTranslation()
  return (
    <div>
      <h1 className="mt-3 font-display text-4xl text-white">{t('creation.nameLabel')}</h1>
      <div className="mt-8 flex gap-2">
        <input
          aria-label={t('creation.nameLabel')}
          className="min-h-12 min-w-0 flex-1 rounded border border-zinc-700 bg-zinc-950 px-4 text-white outline-none focus:border-blood"
          onChange={(event) => onChange(event.target.value)}
          placeholder={t('creation.namePlaceholder')}
          value={name}
        />
        <button
          aria-label={t('creation.randomName')}
          className="min-h-12 min-w-12 rounded border border-zinc-700 px-3 text-xl text-blood"
          onClick={onRandom}
          type="button"
        >
          ⚄
        </button>
      </div>
    </div>
  )
}

function OriginStep({
  selectedId,
  onSelect,
}: {
  selectedId: string | null
  onSelect: (id: string) => void
}) {
  const { t } = useTranslation()
  return (
    <div>
      <h1 className="mt-3 font-display text-4xl text-white">{t('creation.originTitle')}</h1>
      <div className="mt-6 grid gap-3">
        {origins.map((origin) => (
          <button
            className={`rounded border p-4 text-left ${cardClass(selectedId === origin.id)}`}
            key={origin.id}
            onClick={() => onSelect(origin.id)}
            type="button"
          >
            <strong className="font-display text-xl text-white">{t(origin.nameKey)}</strong>
            <p className="mt-2 text-sm text-zinc-400">{t(origin.descriptionKey)}</p>
            <p className="mt-3 text-xs text-zinc-300">
              {t('creation.originBonus')}: {formatBonuses(t, origin.startingStats)}
            </p>
            <p className="mt-1 text-xs text-[#F08A80]">
              {t('creation.originCost', { value: origin.cost })}
            </p>
          </button>
        ))}
      </div>
    </div>
  )
}

function TechniqueStep({
  selectedId,
  randomSelected,
  onSelect,
  onRandom,
}: {
  selectedId: string | null
  randomSelected: boolean
  onSelect: (id: string) => void
  onRandom: () => void
}) {
  const { t } = useTranslation()
  return (
    <div>
      <h1 className="mt-3 font-display text-4xl text-white">{t('creation.techniqueTitle')}</h1>
      <div className="mt-6 grid gap-3">
        {techniques.map((technique) => (
          <button
            className={`rounded border p-4 text-left ${cardClass(
              selectedId === technique.id && !randomSelected,
            )}`}
            key={technique.id}
            onClick={() => onSelect(technique.id)}
            type="button"
          >
            <strong className="font-display text-xl text-white">{t(technique.nameKey)}</strong>
            <p className="mt-2 text-sm text-zinc-400">{t(technique.descriptionKey)}</p>
            <p className="mt-3 text-xs text-zinc-300">
              {formatBonuses(t, technique.effects[0]?.stat ?? {})}
            </p>
          </button>
        ))}
        <button
          className={`min-h-12 rounded border p-4 text-left ${cardClass(randomSelected)}`}
          onClick={onRandom}
          type="button"
        >
          <strong className="font-display text-xl text-blood">{t('creation.techniqueRandom')}</strong>
          <p className="mt-2 text-sm text-zinc-400">{t('creation.techniqueRandomBonus')}</p>
        </button>
      </div>
    </div>
  )
}

function AttributeStep({
  allocation,
  pointsRemaining,
  weakAttributes,
  onChange,
}: {
  allocation: AttributeAllocation
  pointsRemaining: number
  weakAttributes: readonly (keyof Stats)[]
  onChange: (key: keyof Stats, amount: number) => void
}) {
  const { t } = useTranslation()
  return (
    <div>
      <h1 className="mt-3 font-display text-4xl text-white">{t('creation.attributeTitle')}</h1>
      <p className="mt-3 text-blood">{t('creation.pointsRemaining', { value: pointsRemaining })}</p>
      <div className="mt-6 grid gap-3">
        {statKeys.map((key) => {
          const label = t(statLabelKeys[key])
          const value = ATTRIBUTE_MIN + allocation[key]
          return (
            <div className="flex min-h-12 items-center justify-between rounded border border-zinc-800 bg-zinc-950 px-3" key={key}>
              <span className="text-sm text-zinc-200">{label}</span>
              <div className="flex items-center gap-3">
                <button
                  aria-label={t('creation.decrease', { attribute: label })}
                  className="min-h-12 min-w-12 text-xl text-zinc-400"
                  onClick={() => onChange(key, -1)}
                  type="button"
                >
                  −
                </button>
                <strong className="w-5 text-center text-white">{value}</strong>
                <button
                  aria-label={t('creation.increase', { attribute: label })}
                  className="min-h-12 min-w-12 text-xl text-blood"
                  onClick={() => onChange(key, 1)}
                  type="button"
                >
                  +
                </button>
              </div>
            </div>
          )
        })}
      </div>
      {weakAttributes.length > 0 && (
        <div className="mt-5 rounded border border-blood/60 bg-blood/10 p-3 text-sm text-red-200">
          {weakAttributes.map((key) => (
            <p key={key}>{t('creation.weakPoint', { attribute: t(statLabelKeys[key]) })}</p>
          ))}
        </div>
      )}
    </div>
  )
}

function SheetStep({
  character,
  origin,
  technique,
}: {
  character: CharacterPreview
  origin: Origin
  technique: Technique
}) {
  const { t } = useTranslation()
  return (
    <div>
      <h1 className="mt-3 font-display text-4xl text-white">{t('creation.sheetTitle')}</h1>
      <Summary character={character} origin={origin} technique={technique} />
      <div className="mt-5 rounded border border-blood bg-blood/10 p-4 text-sm text-red-100">
        {t('creation.permadeathWarning')}
      </div>
    </div>
  )
}

function ConfirmationStep({
  character,
  origin,
  technique,
  onConfirm,
}: {
  character: CharacterPreview
  origin: Origin
  technique: Technique
  onConfirm: () => void
}) {
  const { t } = useTranslation()
  return (
    <div>
      <h1 className="mt-3 font-display text-4xl text-white">{t('creation.confirmationTitle')}</h1>
      <Summary character={character} origin={origin} technique={technique} />
      <p className="mt-5 text-sm text-red-200">{t('creation.permadeathWarning')}</p>
      <button
        className="mt-6 min-h-12 w-full rounded border border-blood px-4 py-3 text-blood"
        onClick={onConfirm}
        type="button"
      >
        {t('creation.confirm')}
      </button>
    </div>
  )
}

type CharacterPreview = ReturnType<typeof buildCharacter>

function Summary({
  character,
  origin,
  technique,
}: {
  character: CharacterPreview
  origin: Origin
  technique: Technique
}) {
  const { t } = useTranslation()
  return (
    <div className="mt-6 grid gap-3 text-sm">
      <p><span className="text-zinc-500">{t('creation.summaryName')}: </span>{character.name}</p>
      <p><span className="text-zinc-500">{t('creation.summaryOrigin')}: </span>{t(origin.nameKey)}</p>
      <p><span className="text-zinc-500">{t('creation.summaryTechnique')}: </span>{t(technique.nameKey)}</p>
      <div>
        <p className="mb-2 text-zinc-500">{t('creation.summaryStats')}</p>
        <div className="grid grid-cols-2 gap-2">
          {statKeys.map((key) => (
            <span className="rounded bg-zinc-900 px-3 py-2" key={key}>
              {t(statLabelKeys[key])}: {character.stats[key]}
            </span>
          ))}
        </div>
      </div>
    </div>
  )
}

const formatBonuses = (
  t: ReturnType<typeof useTranslation>['t'],
  stats: Partial<Stats>,
): string =>
  statKeys
    .filter((key) => (stats[key] ?? 0) !== 0)
    .map((key) => `${t(statLabelKeys[key])} +${stats[key]}`)
    .join(' · ')
