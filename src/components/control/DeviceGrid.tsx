import { useState, useMemo } from "react"
import { Lightbulb, Wifi, WifiOff, AlertTriangle, ChevronLeft, ChevronRight } from "lucide-react"
import type { Lamp } from "@/types"

interface DeviceGridProps {
  lamps: Lamp[]
  selectedIds: string[]
  onToggleSelect: (id: string) => void
  totalItems?: number
}

const statusConfig = {
  online: { label: "在线", color: "text-primary", icon: Wifi, bg: "bg-primary/10" },
  offline: { label: "离线", color: "text-slate-400", icon: WifiOff, bg: "bg-slate-500/10" },
  fault: { label: "故障", color: "text-error", icon: AlertTriangle, bg: "bg-error/10" },
}

const PAGE_SIZE = 12

export default function DeviceGrid({ lamps, selectedIds, onToggleSelect, totalItems }: DeviceGridProps) {
  const [currentPage, setCurrentPage] = useState(0)

  const totalPages = totalItems ? Math.ceil(totalItems / PAGE_SIZE) : Math.ceil(lamps.length / PAGE_SIZE)

  const displayLamps = useMemo(() => {
    const start = currentPage * PAGE_SIZE
    return lamps.slice(start, start + PAGE_SIZE)
  }, [lamps, currentPage])

  return (
    <div
      className="rounded-xl border p-4"
      style={{ backgroundColor: "rgba(15, 23, 42, 0.8)", borderColor: "rgba(0, 229, 160, 0.1)" }}
    >
      <div className="flex items-center gap-3 mb-4">
        <Lightbulb className="h-4 w-4 text-primary" />
        <span className="text-sm font-medium text-slate-200">设备状态</span>
        <span className="ml-auto text-xs text-slate-400">点击卡片选择/取消</span>

        {totalPages > 1 && (
          <div className="flex items-center gap-2">
            <button
              onClick={() => setCurrentPage((p) => Math.max(0, p - 1))}
              disabled={currentPage === 0}
              className="p-1 rounded hover:bg-surfaceLight/50 disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
            >
              <ChevronLeft className="h-4 w-4 text-slate-400" />
            </button>
            <span className="text-xs text-slate-400 min-w-[80px] text-center">
              {currentPage + 1} / {totalPages}
            </span>
            <button
              onClick={() => setCurrentPage((p) => Math.min(totalPages - 1, p + 1))}
              disabled={currentPage >= totalPages - 1}
              className="p-1 rounded hover:bg-surfaceLight/50 disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
            >
              <ChevronRight className="h-4 w-4 text-slate-400" />
            </button>
          </div>
        )}
      </div>

      <div className="grid grid-cols-3 lg:grid-cols-4 gap-3" style={{ contain: "layout style paint" }}>
        {displayLamps.map((lamp) => {
          const isSelected = selectedIds.includes(lamp.id)
          const cfg = statusConfig[lamp.status]
          const StatusIcon = cfg.icon

          return (
            <div
              key={lamp.id}
              onClick={() => onToggleSelect(lamp.id)}
              className={`rounded-lg border p-3 cursor-pointer transition-all duration-200 hover:scale-[1.02] ${
                isSelected
                  ? "border-primary/50 shadow-[0_0_12px_rgba(0,229,160,0.15)]"
                  : "border-slate-700/50 hover:border-slate-600/50"
              }`}
              style={{
                backgroundColor: isSelected ? "rgba(0, 229, 160, 0.05)" : "rgba(30, 41, 59, 0.3)",
                contain: "layout paint",
              }}
            >
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-medium text-slate-200 truncate">{lamp.name}</span>
                <div className={`flex items-center gap-1 px-1.5 py-0.5 rounded ${cfg.bg}`}>
                  <StatusIcon className={`h-3 w-3 ${cfg.color}`} />
                  <span className={`text-[10px] ${cfg.color}`}>{cfg.label}</span>
                </div>
              </div>

              <p className="text-[10px] text-slate-500 mb-2">{lamp.code}</p>

              <div className="mb-2">
                <div className="flex items-center justify-between mb-1">
                  <span className="text-[10px] text-slate-400">亮度</span>
                  <span className="text-[10px] text-primary font-medium">{lamp.brightness}%</span>
                </div>
                <div className="h-1.5 rounded-full bg-surfaceLight/50 overflow-hidden">
                  <div
                    className="h-full rounded-full transition-all duration-500"
                    style={{
                      width: `${lamp.brightness}%`,
                      background: `linear-gradient(90deg, #00E5A0, #00B880)`,
                    }}
                  />
                </div>
              </div>

              <div className="flex items-center justify-between">
                <span className="text-[10px] text-slate-400">
                  {lamp.switchState ? "已开启" : "已关闭"}
                </span>
                <div
                  className={`w-7 h-4 rounded-full relative transition-colors duration-200 ${
                    lamp.switchState ? "bg-primary" : "bg-slate-600"
                  }`}
                >
                  <div
                    className={`absolute top-0.5 w-3 h-3 rounded-full bg-white transition-transform duration-200 ${
                      lamp.switchState ? "translate-x-3.5" : "translate-x-0.5"
                    }`}
                  />
                </div>
              </div>
            </div>
          )
        })}
      </div>

      {displayLamps.length === 0 && (
        <div className="flex flex-col items-center justify-center py-10">
          <Lightbulb className="h-10 w-10 text-slate-600 mb-2" />
          <p className="text-sm text-slate-500">暂无设备数据</p>
        </div>
      )}
    </div>
  )
}
