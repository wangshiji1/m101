import { create } from "zustand"
import { api } from "@/services/api"
import type { WorkOrder } from "@/types"

interface WorkOrderState {
  workOrders: WorkOrder[]
  loading: boolean
  fetchWorkOrders: (params?: { status?: string; priority?: string }) => Promise<void>
  createWorkOrder: (data: { faultId: string; priority?: string; assignee?: string }) => Promise<WorkOrder | null>
  batchCreateWorkOrders: (faultIds: string[], priority?: string, assignee?: string) => Promise<WorkOrder[]>
  updateWorkOrder: (id: string, data: Partial<WorkOrder>) => Promise<void>
}

export const useWorkOrderStore = create<WorkOrderState>((set, get) => ({
  workOrders: [],
  loading: false,

  fetchWorkOrders: async (params) => {
    set({ loading: true })
    try {
      const workOrders = await api.getWorkOrders(params)
      set({ workOrders })
    } finally {
      set({ loading: false })
    }
  },

  createWorkOrder: async (data) => {
    try {
      const wo = await api.createWorkOrder(data)
      set((state) => ({ workOrders: [wo, ...state.workOrders] }))
      return wo
    } catch {
      return null
    }
  },

  batchCreateWorkOrders: async (faultIds, priority, assignee) => {
    try {
      const wos = await api.batchCreateWorkOrders(faultIds, priority, assignee)
      set((state) => ({ workOrders: [...wos, ...state.workOrders] }))
      return wos
    } catch {
      return []
    }
  },

  updateWorkOrder: async (id, data) => {
    const updated = await api.updateWorkOrder(id, data)
    set((state) => ({
      workOrders: state.workOrders.map((wo) => (wo.id === id ? updated : wo)),
    }))
  },
}))
