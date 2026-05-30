import { create } from "zustand"
import { api } from "@/services/api"
import type { Strategy, StrategyLog } from "@/types"

interface StrategyState {
  strategies: Strategy[]
  strategyLogs: StrategyLog[]
  loading: boolean
  fetchStrategies: (params?: { type?: string; enabled?: string }) => Promise<void>
  createStrategy: (data: Omit<Strategy, "id" | "lastTriggered" | "createdAt" | "updatedAt">) => Promise<void>
  toggleStrategy: (id: string) => Promise<void>
  deleteStrategy: (id: string) => Promise<void>
  fetchStrategyLogs: (strategyId: string) => Promise<void>
}

export const useStrategyStore = create<StrategyState>((set) => ({
  strategies: [],
  strategyLogs: [],
  loading: false,

  fetchStrategies: async (params) => {
    set({ loading: true })
    try {
      const strategies = await api.getStrategies(params)
      set({ strategies })
    } finally {
      set({ loading: false })
    }
  },

  createStrategy: async (data) => {
    const strategy = await api.createStrategy(data)
    set((state) => ({ strategies: [...state.strategies, strategy] }))
  },

  toggleStrategy: async (id) => {
    const updated = await api.toggleStrategy(id)
    set((state) => ({
      strategies: state.strategies.map((s) => (s.id === id ? updated : s)),
    }))
  },

  deleteStrategy: async (id) => {
    await api.deleteStrategy(id)
    set((state) => ({
      strategies: state.strategies.filter((s) => s.id !== id),
    }))
  },

  fetchStrategyLogs: async (strategyId) => {
    try {
      const strategyLogs = await api.getStrategyLogs(strategyId)
      set({ strategyLogs })
    } catch {
      // ignore
    }
  },
}))
