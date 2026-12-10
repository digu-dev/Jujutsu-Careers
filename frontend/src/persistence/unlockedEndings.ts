import { isEndingId, type EndingId } from '../engine/endings'

const storageKey = 'jujutsu-career.unlocked-endings'

export interface UnlockedEndingsStore {
  load: () => EndingId[]
  unlock: (endingId: EndingId) => EndingId[]
  clear: () => void
}

const parse = (value: string | null): EndingId[] => {
  if (!value) {
    return []
  }
  try {
    const parsed: unknown = JSON.parse(value)
    if (!Array.isArray(parsed)) {
      return []
    }
    return parsed.filter((item): item is EndingId => typeof item === 'string' && isEndingId(item))
  } catch {
    return []
  }
}

export const createUnlockedEndingsStore = (
  storage: Pick<Storage, 'getItem' | 'setItem' | 'removeItem'> | undefined =
    typeof window === 'undefined' ? undefined : window.localStorage,
): UnlockedEndingsStore => {
  let endings = parse(storage?.getItem(storageKey) ?? null)

  const persist = () => {
    storage?.setItem(storageKey, JSON.stringify(endings))
  }

  return {
    load: () => {
      endings = parse(storage?.getItem(storageKey) ?? null)
      return [...endings]
    },
    unlock: (endingId) => {
      endings = parse(storage?.getItem(storageKey) ?? null)
      if (!endings.includes(endingId)) {
        endings = [...endings, endingId]
        persist()
      }
      return [...endings]
    },
    clear: () => {
      endings = []
      storage?.removeItem(storageKey)
    },
  }
}

export const browserUnlockedEndings = createUnlockedEndingsStore()
