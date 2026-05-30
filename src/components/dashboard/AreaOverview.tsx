import { useNavigate } from "react-router-dom"
import { MapPin } from "lucide-react"

interface AreaStat {
  areaId: string
  areaName: string
  online: number
  offline: number
  fault: number
}

interface AreaOverviewProps {
  areas: AreaStat[]
}

const statusColors = {
  online: "#00E5A0",
  offline: "#64748B",
  fault: "#EF4444",
}

const statusLabels = {
  online: "在线",
  offline: "离线",
  fault: "故障",
}

export default function AreaOverview({ areas }: AreaOverviewProps) {
  const navigate = useNavigate()

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
      {areas.map((area) => {
        const total = area.online + area.offline + area.fault
        const onlinePct = total > 0 ? (area.online / total) * 100 : 0
        const offlinePct = total > 0 ? (area.offline / total) * 100 : 0
        const faultPct = total > 0 ? (area.fault / total) * 100 : 0

        return (
          <button
            key={area.areaId}
            onClick={() => navigate("/topology")}
            className="group rounded-xl border p-4 text-left transition-all duration-300 hover:border-primary/20 hover:bg-surfaceLight/20"
            style={{
              backgroundColor: "rgba(15, 23, 42, 0.8)",
              backdropFilter: "blur(12px)",
              borderColor: "rgba(0, 229, 160, 0.1)",
            }}
          >
            <div className="mb-3 flex items-center gap-2">
              <MapPin className="h-4 w-4 text-primary" />
              <span className="text-sm font-medium text-slate-200 group-hover:text-primary transition-colors">
                {area.areaName}
              </span>
            </div>

            <div className="mb-3 flex h-2 overflow-hidden rounded-full" style={{ backgroundColor: "rgba(30, 41, 59, 0.8)" }}>
              <div style={{ width: `${onlinePct}%`, backgroundColor: statusColors.online, transition: "width 0.5s" }} />
              <div style={{ width: `${offlinePct}%`, backgroundColor: statusColors.offline, transition: "width 0.5s" }} />
              <div style={{ width: `${faultPct}%`, backgroundColor: statusColors.fault, transition: "width 0.5s" }} />
            </div>

            <div className="flex items-center gap-4">
              {(["online", "offline", "fault"] as const).map((status) => (
                <div key={status} className="flex items-center gap-1.5">
                  <span className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: statusColors[status] }} />
                  <span className="text-[11px] text-slate-400">{statusLabels[status]}</span>
                  <span className="font-display text-xs font-semibold text-slate-200">{area[status]}</span>
                </div>
              ))}
            </div>
          </button>
        )
      })}
    </div>
  )
}
