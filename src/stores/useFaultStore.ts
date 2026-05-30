import { create } from "zustand"
import { api } from "@/services/api"
import type { Fault, FaultStats } from "@/types"

interface FaultState {
  faults: Fault[]
  faultStats: FaultStats
  loading: boolean
  fetchFaults: (params?: { status?: string; level?: string; areaId?: string }) => Promise<void>
  updateFaultStatus: (id: string, data: Partial<Fault>) => Promise<void>
  fetchFaultStats: () => Promise<void>
}

export const useFaultStore = create<FaultState>((set) => ({
  faults: [],
  faultStats: {
    total: 0,
    pending: 0,
    processing: 0,
    resolved: 0,
    closed: 0,
    critical: 0,
    warning: 0,
    info: 0,
  },
  loading: false,

  fetchFaults: async (params) => {
    set({ loading: true })
    try {
      const faults = await api.getFaults(params)
      set({ faults })
    } finally {
      set({ loading: false })
    }
  },

  updateFaultStatus: async (id, data) => {
    const updated = await api.updateFault(id, data)
    set((state) => ({
      faults: state.faults.map((f) => (f.id === id ? updated : f)),
    }))
  },

  fetchFaultStats: async () => {
    try {
      const faultStats = await api.getFaultStats()
      set({ faultStats })
    } catch {
      // ignore
    }
  },
}))
