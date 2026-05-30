export interface Lamp {
  id: string
  name: string
  code: string
  areaId: string
  roadId: string
  groupId: string
  status: "online" | "offline" | "fault"
  switchState: boolean
  brightness: number
  current: number
  voltage: number
  envBrightness: number
  faultCode: string | null
  isLegacy: boolean
  lastHeartbeat: string
  createdAt: string
  updatedAt: string
}

export interface Area {
  id: string
  name: string
  roads: Road[]
}

export interface Road {
  id: string
  name: string
  areaId: string
  groups: LampGroup[]
}

export interface LampGroup {
  id: string
  name: string
  roadId: string
  lamps: Lamp[]
}

export interface ControlCommand {
  lampIds: string[]
  action: "on" | "off" | "dim"
  brightness?: number
  operatorId: string
}

export interface ControlLog {
  id: string
  lampId: string
  action: string
  brightness?: number
  operator: string
  result: "success" | "failed"
  timestamp: string
}

export interface Strategy {
  id: string
  name: string
  type: "light" | "time" | "schedule"
  enabled: boolean
  priority: number
  conditions: LightCondition | TimeCondition | ScheduleCondition
  actions: StrategyAction[]
  targetGroupIds: string[]
  lastTriggered: string | null
  createdAt: string
  updatedAt: string
}

export interface LightCondition {
  type: "light"
  brightnessThreshold: number
  operator: "gt" | "lt"
  filterWindow?: number
  durationThreshold?: number
  cooldown?: number
}

export interface TimeCondition {
  type: "time"
  startTime: string
  endTime: string
  weekdays: number[]
}

export interface TimeSegment {
  startTime: string
  endTime: string
  brightness: number
}

export interface ScheduleCondition {
  type: "schedule"
  weekdays: number[]
  segments: TimeSegment[]
}

export interface StrategyAction {
  action: "on" | "off" | "dim"
  brightness?: number
}

export interface StrategyLog {
  id: string
  strategyId: string
  triggerCondition: string
  result: string
  timestamp: string
}

export interface Fault {
  id: string
  lampId: string
  lampName: string
  type: string
  level: "critical" | "warning" | "info"
  faultCode: string
  description: string
  status: "pending" | "processing" | "resolved" | "closed"
  assignee: string | null
  createdAt: string
  resolvedAt: string | null
}

export interface FaultStats {
  total: number
  pending: number
  processing: number
  resolved: number
  closed: number
  critical: number
  warning: number
  info: number
}

export interface TimeSeriesPoint {
  timestamp: string
  value: number
}

export interface EnergyReport {
  areaId: string
  areaName: string
  totalKwh: number
  trend: TimeSeriesPoint[]
}

export interface OperationReport {
  totalOnHours: number
  avgBrightness: number
  strategyExecutionRate: number
  trends: TimeSeriesPoint[]
}

export interface DeviceHealth {
  totalLamps: number
  onlineRate: number
  mtbf: number
  faultRateTrend: TimeSeriesPoint[]
}

export interface DashboardOverview {
  totalLamps: number
  onlineRate: number
  faultCount: number
  todayEnergy: number
  recentFaults: Fault[]
  energyTrend: TimeSeriesPoint[]
  areaStatus: { areaId: string; areaName: string; online: number; offline: number; fault: number }[]
}

export interface PaginatedResponse<T> {
  items: T[]
  total: number
  page: number
  pageSize: number
  totalPages: number
}

export interface CommandResult {
  lampId: string
  success: boolean
  action: string
  brightness?: number
  retryCount: number
  errorMessage?: string
}

export interface FaultReport {
  totalFaults: number
  byType: { type: string; count: number }[]
  byLevel: { level: string; count: number }[]
  byArea: { areaName: string; count: number }[]
  dailyTrend: { date: string; critical: number; warning: number; info: number }[]
  avgResolutionHours: number
  resolutionByType: { type: string; avgHours: number }[]
}

export interface WorkOrder {
  id: string
  faultId: string
  lampId: string
  lampName: string
  faultCode: string
  faultDescription: string
  priority: "urgent" | "normal" | "low"
  assignee: string | null
  status: "created" | "assigned" | "in_progress" | "completed" | "cancelled"
  notes: string | null
  createdAt: string
  updatedAt: string
  completedAt: string | null
}

export type WSEvent =
  | { type: "lamp_status"; data: Partial<Lamp> & { id: string } }
  | { type: "fault_alert"; data: Fault }
  | { type: "strategy_triggered"; data: { strategyId: string; strategyName: string; lampIds: string[] } }
  | { type: "control_result"; data: ControlLog & { retryCount: number; errorMessage?: string } }