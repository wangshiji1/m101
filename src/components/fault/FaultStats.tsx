import { Clock, AlertCircle, Zap, TrendingUp } from "lucide-react"
import type { FaultStats as FaultStatsType } from "@/types"

interface Props {
  stats: FaultStatsType
}

const cards = [
  { key: "pending" as const, label: "待处理故障", color: "text-warning", bg: "bg-warning/10", icon: Clock },
  { key: "processing" as const, label: "处理中", color: "text-info", bg: "bg-info/10", icon: AlertCircle },
  { key: "critical" as const, label: "今日新增", color: "text-error", bg: "bg-error/10", icon: Zap },
  { key: "resolved" as const, label: "平均处理时长", color: "text-primary", bg: "bg-primary/10", icon: TrendingUp },
]

export default function FaultStats({ stats }: Props) {
  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
      {cards.map(({ key, label, color, bg, icon: Icon }) => (
        <div
          key={key}
          className="rounded-xl border border-primary/10 p-4"
          style={{ backgroundColor: "rgba(15, 23, 42, 0.8)" }}
        >
          <div className="flex items-center gap-3">
            <div className={`p-2 rounded-lg ${bg}`}>
              <Icon className={`h-5 w-5 ${color}`} />
            </div>
            <div>
              <div className="text-xs text-slate-400">{label}</div>
              <div className={`text-xl font-bold font-display ${color}`}>
                {key === "resolved" ? `${stats[key]}h` : stats[key]}
              </div>
            </div>
          </div>
        </div>
      ))}
    </div>
  )
}
