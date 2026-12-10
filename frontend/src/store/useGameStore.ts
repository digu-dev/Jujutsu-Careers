import { create } from 'zustand'

type GameState = {
  isStarted: boolean
  start: () => void
}

export const useGameStore = create<GameState>((set) => ({
  isStarted: false,
  start: () => set({ isStarted: true }),
}))
