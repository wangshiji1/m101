import { create } from "zustand"
import { api } from "@/services/api"
import type { Lamp, Area, PaginatedResponse } from "@/types"

interface LampState {
  lamps: Lamp[]
  selectedLamp: Lamp | null
  areas: Area[]
  loading: boolean
  pagination: { page: number; pageSize: number; total: number; totalPages: number }
  fetchLamps: (params?: { areaId?: string; roadId?: string; groupId?: string; status?: string; page?: number; pageSize?: number }) => Promise<PaginatedResponse<Lamp>>
  fetchAreas: () => Promise<void>
  selectLamp: (lamp: Lamp | null) => void
  updateLampStatus: (id: string, updates: Partial<Lamp>) => void
  appendLamps: (newLamps: Lamp[]) => void
  clearLamps: () => void
}

export const useLampStore = create<LampState>((set) => ({
  lamps: [],
  selectedLamp: null,
  areas: [],
  loading: false,
  pagination: { page: 0, pageSize: 20, total: 0, totalPages: 1 },

  fetchLamps: async (params) => {
    set({ loading: true })
    try {
      const result = await api.getLamps(params)
      set({
        lamps: result.items,
        pagination: {
          page: result.page,
          pageSize: result.pageSize,
          total: result.total,
          totalPages: result.totalPages,
        },
      })
      return result
    } finally {
      set({ loading: false })
    }
  },

  fetchAreas: async () => {
    try {
      const areas = await api.getAreas()
      set({ areas })
    } catch {
      // ignore
    }
  },

  selectLamp: (lamp) => set({ selectedLamp: lamp }),

  updateLampStatus: (id, updates) =>
    set((state) => ({
      lamps: state.lamps.map((l) => (l.id === id ? { ...l, ...updates } : l)),
      selectedLamp:
        state.selectedLamp?.id === id
          ? { ...state.selectedLamp, ...updates }
          : state.selectedLamp,
    })),

  appendLamps: (newLamps) =>
    set((state) => ({
      lamps: [...state.lamps, ...newLamps],
    })),

  clearLamps: () => set({ lamps: [] }),
}))

