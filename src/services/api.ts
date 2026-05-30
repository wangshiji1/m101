import type {
  Area,
  Lamp,
  ControlCommand,
  ControlLog,
  Strategy,
  StrategyLog,
  Fault,
  FaultStats,
  FaultReport,
  EnergyReport,
  OperationReport,
  DeviceHealth,
  DashboardOverview,
  PaginatedResponse,
  CommandResult,
  WorkOrder,
} from "@/types"

const BASE_URL = "/api"

async function request<T>(url: string, options?: RequestInit): Promise<T> {
  const res = await fetch(`${BASE_URL}${url}`, {
    headers: {
      "Content-Type": "application/json",
      ...options?.headers,
    },
    ...options,
  })
  if (!res.ok) {
    throw new Error(`API Error: ${res.status} ${res.statusText}`)
  }
  const json = await res.json()
  if (json && json.success && json.data !== undefined) {
    return json.data as T
  }
  return json as T
}

export const api = {
  getAreas: () => request<Area[]>("/areas"),

  getLamps: (params?: { areaId?: string; roadId?: string; groupId?: string; status?: string; page?: number; pageSize?: number }) => {
    const query = new URLSearchParams()
    if (params?.areaId) query.set("areaId", params.areaId)
    if (params?.roadId) query.set("roadId", params.roadId)
    if (params?.groupId) query.set("groupId", params.groupId)
    if (params?.status) query.set("status", params.status)
    if (params?.page !== undefined) query.set("page", String(params.page))
    if (params?.pageSize !== undefined) query.set("pageSize", String(params.pageSize))
    const qs = query.toString()
    return request<PaginatedResponse<Lamp>>(`/lamps${qs ? `?${qs}` : ""}`)
  },

  getLampDetail: (id: string) => request<Lamp>(`/lamps/${id}`),

  sendControl: (command: ControlCommand) =>
    request<{ data: CommandResult[]; summary: { total: number; success: number; failed: number; legacyRetried: number } }>("/control", {
      method: "POST",
      body: JSON.stringify(command),
    }),

  getControlLogs: (params?: { lampId?: string; startTime?: string; endTime?: string }) => {
    const query = new URLSearchParams()
    if (params?.lampId) query.set("lampId", params.lampId)
    if (params?.startTime) query.set("startTime", params.startTime)
    if (params?.endTime) query.set("endTime", params.endTime)
    const qs = query.toString()
    return request<ControlLog[]>(`/control/logs${qs ? `?${qs}` : ""}`)
  },

  getStrategies: (params?: { type?: string; enabled?: string }) => {
    const query = new URLSearchParams()
    if (params?.type) query.set("type", params.type)
    if (params?.enabled) query.set("enabled", params.enabled)
    const qs = query.toString()
    return request<Strategy[]>(`/strategies${qs ? `?${qs}` : ""}`)
  },

  createStrategy: (data: Omit<Strategy, "id" | "lastTriggered" | "createdAt" | "updatedAt">) =>
    request<Strategy>("/strategies", {
      method: "POST",
      body: JSON.stringify(data),
    }),

  updateStrategy: (id: string, data: Partial<Strategy>) =>
    request<Strategy>(`/strategies/${id}`, {
      method: "PUT",
      body: JSON.stringify(data),
    }),

  toggleStrategy: (id: string) =>
    request<Strategy>(`/strategies/${id}/toggle`, {
      method: "PATCH",
    }),

  deleteStrategy: (id: string) =>
    request<void>(`/strategies/${id}`, {
      method: "DELETE",
    }),

  getStrategyLogs: (strategyId: string) =>
    request<StrategyLog[]>(`/strategies/${strategyId}/logs`),

  getFaults: (params?: { status?: string; level?: string; areaId?: string }) => {
    const query = new URLSearchParams()
    if (params?.status) query.set("status", params.status)
    if (params?.level) query.set("level", params.level)
    if (params?.areaId) query.set("areaId", params.areaId)
    const qs = query.toString()
    return request<Fault[]>(`/faults${qs ? `?${qs}` : ""}`)
  },

  updateFault: (id: string, data: Partial<Fault>) =>
    request<Fault>(`/faults/${id}`, {
      method: "PATCH",
      body: JSON.stringify(data),
    }),

  getFaultStats: () => request<FaultStats>("/faults/stats"),

  getEnergyReport: (params: { areaId?: string; startDate?: string; endDate?: string; granularity?: string }) => {
    const query = new URLSearchParams()
    if (params.areaId) query.set("areaId", params.areaId)
    if (params.startDate) query.set("startDate", params.startDate)
    if (params.endDate) query.set("endDate", params.endDate)
    if (params.granularity) query.set("granularity", params.granularity)
    const qs = query.toString()
    return request<EnergyReport[]>(`/reports/energy${qs ? `?${qs}` : ""}`)
  },

  getOperationReport: (params: { areaId?: string; startDate?: string; endDate?: string }) => {
    const query = new URLSearchParams()
    if (params.areaId) query.set("areaId", params.areaId)
    if (params.startDate) query.set("startDate", params.startDate)
    if (params.endDate) query.set("endDate", params.endDate)
    const qs = query.toString()
    return request<OperationReport>(`/reports/operation${qs ? `?${qs}` : ""}`)
  },

  getDeviceHealth: (params?: { areaId?: string }) => {
    const query = new URLSearchParams()
    if (params?.areaId) query.set("areaId", params.areaId)
    const qs = query.toString()
    return request<DeviceHealth>(`/reports/health${qs ? `?${qs}` : ""}`)
  },

  getDashboardOverview: () => request<DashboardOverview>("/dashboard/overview"),

  getFaultReport: (params?: { startDate?: string; endDate?: string }) => {
    const query = new URLSearchParams()
    if (params?.startDate) query.set("startDate", params.startDate)
    if (params?.endDate) query.set("endDate", params.endDate)
    const qs = query.toString()
    return request<FaultReport>(`/reports/fault${qs ? `?${qs}` : ""}`)
  },

  getWorkOrders: (params?: { status?: string; priority?: string }) => {
    const query = new URLSearchParams()
    if (params?.status) query.set("status", params.status)
    if (params?.priority) query.set("priority", params.priority)
    const qs = query.toString()
    return request<WorkOrder[]>(`/workorders${qs ? `?${qs}` : ""}`)
  },

  createWorkOrder: (data: { faultId: string; priority?: string; assignee?: string }) =>
    request<WorkOrder>("/workorders", {
      method: "POST",
      body: JSON.stringify(data),
    }),

  updateWorkOrder: (id: string, data: Partial<WorkOrder>) =>
    request<WorkOrder>(`/workorders/${id}`, {
      method: "PATCH",
      body: JSON.stringify(data),
    }),

  batchCreateWorkOrders: (faultIds: string[], priority?: string, assignee?: string) =>
    request<WorkOrder[]>("/workorders/batch", {
      method: "POST",
      body: JSON.stringify({ faultIds, priority, assignee }),
    }),
}
