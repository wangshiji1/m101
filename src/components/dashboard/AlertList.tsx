import { useNavigate } from "react-router-dom"
import { AlertTriangle, ChevronRight } from "lucide-react"
import type { Fault } from "@/types"

interface AlertListProps {
  faults: Fault[]
}

const levelConfig: Record<string, { color: string; label: string }> = {
  critical: { color: "#EF4444", label: "严重" },
  warning: { color: "#F59E0B", label: "警告" },
  info: { color: "#3B82F6", label: "信息" },
}

function formatTime(dateStr: string) {
  const d = new Date(dateStr)
  const now = new Date()
  const diff = now.getTime() - d.getTime()
  const mins = Math.floor(diff / 60000)
  if (mins < 1) return "刚刚"
  if (mins < 60) return `${mins}分钟前`
  const hours = Math.floor(mins / 60)
  if (hours < 24) return `${hours}小时前`
  return `${Math.floor(hours / 24)}天前`
}

export default function AlertList({ faults }: AlertListProps) {
  const navigate = useNavigate()
  const displayFaults = faults.slice(0, 8)

  return (
    <div
      className="flex h-full flex-col rounded-xl border p-5"
      style={{
        backgroundColor: "rgba(15, 23, 42, 0.8)",
        backdropFilter: "blur(12px)",
        borderColor: "rgba(0, 229, 160, 0.1)",
      }}
    >
      <div className="mb-3 flex items-center justify-between">
        <h3 className="font-display text-base font-semibold text-slate-100">实时告警</h3>
        {displayFaults.length > 0 && (
          <span className="animate-breathing h-2 w-2 rounded-full bg-red-500" />
        )}
      </div>

      <div className="flex-1 space-y-2 overflow-y-auto">
        {displayFaults.length === 0 && (
          <p className="py-8 text-center text-sm text-slate-500">暂无告警</p>
        )}
        {displayFaults.map((fault) => {
          const cfg = levelConfig[fault.level] ?? levelConfig.info
          return (
            <div
              key={fault.id}
              className="flex items-start gap-3 rounded-lg border-l-2 px-3 py-2.5 transition-colors hover:bg-surfaceLight/30"
              style={{ borderLeftColor: cfg.color, backgroundColor: "rgba(15, 23, 42, 0.4)" }}
            >
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" style={{ color: cfg.color }} />
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  <span className="truncate text-sm font-medium text-slate-200">{fault.lampName}</span>
                  <span
                    className="shrink-0 rounded px-1.5 py-0.5 text-[10px] font-medium"
                    style={{ backgroundColor: `${cfg.color}20`, color: cfg.color }}
                  >
                    {cfg.label}
                  </span>
                </div>
                <p className="mt-0.5 truncate text-xs text-slate-400">{fault.description}</p>
                <p className="mt-0.5 text-[10px] text-slate-500">{formatTime(fault.createdAt)}</p>
              </div>
            </div>
          )
        })}
      </div>

      <button
        onClick={() => navigate("/fault")}
        className="mt-3 flex w-full items-center justify-center gap-1 rounded-lg py-2 text-xs font-medium text-primary transition-colors hover:bg-primary/10"
      >
        查看全部
        <ChevronRight className="h-3.5 w-3.5" />
      </button>
    </div>
  )
}
