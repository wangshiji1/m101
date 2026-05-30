import { useState, useEffect } from "react"
import { AlertTriangle, Map, ClipboardList, Plus } from "lucide-react"
import { useFaultStore } from "@/stores/useFaultStore"
import { useWorkOrderStore } from "@/stores/useWorkOrderStore"
import FaultStats from "@/components/fault/FaultStats"
import FaultTable from "@/components/fault/FaultTable"
import FaultDetail from "@/components/fault/FaultDetail"
import WorkOrderTable from "@/components/workorder/WorkOrderTable"
import type { Fault } from "@/types"

const STATUS_OPTIONS = [
  { value: "", label: "全部" },
  { value: "pending", label: "待处理" },
  { value: "processing", label: "处理中" },
  { value: "resolved", label: "已解决" },
  { value: "closed", label: "已关闭" },
]

const LEVEL_OPTIONS = [
  { value: "", label: "全部" },
  { value: "critical", label: "紧急" },
  { value: "warning", label: "警告" },
  { value: "info", label: "信息" },
]

const mockMapData = [
  { code: "L001", level: "critical" as const, x: 0, y: 0 },
  { code: "L003", level: "warning" as const, x: 1, y: 0 },
  { code: "L005", level: "critical" as const, x: 2, y: 0 },
  { code: "L008", level: "info" as const, x: 3, y: 0 },
  { code: "L012", level: "warning" as const, x: 0, y: 1 },
  { code: "L015", level: "critical" as const, x: 1, y: 1 },
  { code: "L018", level: "warning" as const, x: 2, y: 1 },
  { code: "L021", level: "info" as const, x: 3, y: 1 },
]

const levelColor = { critical: "bg-error", warning: "bg-warning", info: "bg-info" }
const levelPulse = { critical: "animate-pulse-glow", warning: "", info: "" }

export default function FaultPage() {
  const { faults, faultStats, loading, fetchFaults, updateFaultStatus, fetchFaultStats } = useFaultStore()
  const { workOrders, fetchWorkOrders, createWorkOrder, batchCreateWorkOrders, updateWorkOrder } = useWorkOrderStore()
  const [statusFilter, setStatusFilter] = useState("")
  const [levelFilter, setLevelFilter] = useState("")
  const [detailFault, setDetailFault] = useState<Fault | null>(null)
  const [detailOpen, setDetailOpen] = useState(false)
  const [mapOpen, setMapOpen] = useState(false)
  const [woTabOpen, setWoTabOpen] = useState(false)
  const [selectedFaultIds, setSelectedFaultIds] = useState<Set<string>>(new Set())

  useEffect(() => {
    fetchFaults({ status: statusFilter, level: levelFilter })
    fetchFaultStats()
  }, [statusFilter, levelFilter, fetchFaults, fetchFaultStats])

  useEffect(() => {
    if (woTabOpen) fetchWorkOrders()
  }, [woTabOpen, fetchWorkOrders])

  const handleAssign = (id: string) => {
    setDetailFault(faults.find((f) => f.id === id) ?? null)
    setDetailOpen(true)
  }

  const handleViewDetail = (fault: Fault) => {
    setDetailFault(fault)
    setDetailOpen(true)
  }

  const handleUpdate = (id: string, data: Partial<Fault>) => {
    updateFaultStatus(id, data)
    setDetailOpen(false)
    setDetailFault(null)
  }

  const handleCreateWorkOrder = async (faultId: string) => {
    const result = await createWorkOrder({ faultId })
    if (result) fetchFaults({ status: statusFilter, level: levelFilter })
  }

  const handleBatchCreateWorkOrders = async () => {
    if (selectedFaultIds.size === 0) return
    const results = await batchCreateWorkOrders(Array.from(selectedFaultIds))
    if (results.length > 0) {
      setSelectedFaultIds(new Set())
      fetchFaults({ status: statusFilter, level: levelFilter })
    }
  }

  const toggleFaultSelection = (faultId: string) => {
    setSelectedFaultIds((prev) => {
      const next = new Set(prev)
      if (next.has(faultId)) next.delete(faultId)
      else next.add(faultId)
      return next
    })
  }

  const pendingFaults = faults.filter((f) => f.status === "pending")

  return (
    <div className="p-6 animate-fade-in-up">
      <div className="mb-6 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <AlertTriangle className="h-6 w-6 text-warning" />
          <h1 className="font-display text-2xl font-bold text-slate-100">故障中心</h1>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => setMapOpen(!mapOpen)}
            className="flex items-center gap-2 px-4 py-2 rounded-lg bg-surfaceLight text-slate-300 text-sm hover:bg-slate-600 transition-colors"
          >
            <Map className="h-4 w-4" /> {mapOpen ? "关闭地图" : "故障地图"}
          </button>
          <button
            onClick={() => setWoTabOpen(!woTabOpen)}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm transition-colors ${
              woTabOpen ? "bg-primary text-background" : "bg-surfaceLight text-slate-300 hover:bg-slate-600"
            }`}
          >
            <ClipboardList className="h-4 w-4" /> {woTabOpen ? "关闭工单" : "巡检工单"}
          </button>
        </div>
      </div>

      <div className="mb-4">
        <FaultStats stats={faultStats} />
      </div>

      {mapOpen && (
        <div
          className="rounded-xl border border-primary/10 p-4 mb-4"
          style={{ backgroundColor: "rgba(15, 23, 42, 0.8)" }}
        >
          <h3 className="text-sm font-medium text-slate-300 mb-3">故障位置分布</h3>
          <div className="grid grid-cols-4 gap-3">
            {mockMapData.map((item) => (
              <div
                key={item.code}
                className={`relative flex flex-col items-center justify-center rounded-lg border border-primary/10 py-4 ${levelPulse[item.level]}`}
                style={{ backgroundColor: "rgba(15, 23, 42, 0.6)" }}
              >
                <div className={`w-3 h-3 rounded-full ${levelColor[item.level]} mb-2`} />
                <span className="text-xs text-slate-300 font-mono">{item.code}</span>
              </div>
            ))}
          </div>
          <div className="flex gap-4 mt-3">
            {(["critical", "warning", "info"] as const).map((lv) => (
              <div key={lv} className="flex items-center gap-1 text-xs text-slate-400">
                <div className={`w-2 h-2 rounded-full ${levelColor[lv]}`} />
                {lv === "critical" ? "紧急" : lv === "warning" ? "警告" : "信息"}
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="flex gap-3 mb-4 flex-wrap items-center">
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="rounded-lg bg-surfaceLight border border-primary/10 px-3 py-2 text-slate-200 text-sm focus:outline-none focus:border-primary"
        >
          {STATUS_OPTIONS.map((o) => (
            <option key={o.value} value={o.value}>状态: {o.label}</option>
          ))}
        </select>
        <select
          value={levelFilter}
          onChange={(e) => setLevelFilter(e.target.value)}
          className="rounded-lg bg-surfaceLight border border-primary/10 px-3 py-2 text-slate-200 text-sm focus:outline-none focus:border-primary"
        >
          {LEVEL_OPTIONS.map((o) => (
            <option key={o.value} value={o.value}>等级: {o.label}</option>
          ))}
        </select>
        {pendingFaults.length > 0 && (
          <button
            onClick={handleBatchCreateWorkOrders}
            disabled={selectedFaultIds.size === 0}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
              selectedFaultIds.size > 0 ? "bg-primary text-background hover:bg-primary/90" : "bg-surfaceLight text-slate-500 cursor-not-allowed"
            }`}
          >
            <Plus className="h-4 w-4" /> 批量生成工单 ({selectedFaultIds.size > 0 ? selectedFaultIds.size : `${pendingFaults.length}条待处理`})
          </button>
        )}
      </div>

      {woTabOpen && (
        <div
          className="rounded-xl border border-primary/10 p-4 mb-4"
          style={{ backgroundColor: "rgba(15, 23, 42, 0.8)" }}
        >
          <h3 className="text-sm font-medium text-slate-300 mb-3 flex items-center gap-2">
            <ClipboardList className="h-4 w-4 text-primary" />
            巡检工单 ({workOrders.length})
          </h3>
          <WorkOrderTable
            workOrders={workOrders}
            onUpdate={(id, data) => updateWorkOrder(id, data).then(() => fetchWorkOrders())}
          />
        </div>
      )}

      <div
        className="rounded-xl border border-primary/10 p-4"
        style={{ backgroundColor: "rgba(15, 23, 42, 0.8)" }}
      >
        {loading ? (
          <div className="py-10 text-center text-slate-500">加载中...</div>
        ) : (
          <FaultTable
            faults={faults}
            onAssign={handleAssign}
            onViewDetail={handleViewDetail}
            selectedIds={selectedFaultIds}
            onToggleSelect={toggleFaultSelection}
            onCreateWorkOrder={handleCreateWorkOrder}
          />
        )}
      </div>

      <FaultDetail
        fault={detailFault}
        open={detailOpen}
        onUpdate={handleUpdate}
        onClose={() => { setDetailOpen(false); setDetailFault(null) }}
      />
    </div>
  )
}
