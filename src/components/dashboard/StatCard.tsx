import { type ReactNode } from "react"
import { TrendingUp, TrendingDown } from "lucide-react"

interface StatCardProps {
  icon: ReactNode
  label: string
  value: string | number
  unit?: string
  trend?: "up" | "down"
  trendValue?: string
  accent?: string
  children?: ReactNode
}

export default function StatCard({ icon, label, value, unit, trend, trendValue, accent = "#00E5A0", children }: StatCardProps) {
  return (
    <div
      className="relative overflow-hidden rounded-xl border p-5 transition-all duration-300 hover:border-primary/20"
      style={{
        backgroundColor: "rgba(15, 23, 42, 0.8)",
        backdropFilter: "blur(12px)",
        borderColor: "rgba(0, 229, 160, 0.1)",
      }}
    >
      <div className="absolute -right-4 -top-4 h-24 w-24 rounded-full opacity-10" style={{ backgroundColor: accent }} />

      <div className="relative flex items-start justify-between">
        <div className="flex items-center gap-3">
          <div
            className="flex h-10 w-10 items-center justify-center rounded-lg"
            style={{ backgroundColor: `${accent}15` }}
          >
            <span style={{ color: accent }}>{icon}</span>
          </div>
          <span className="text-sm text-slate-400">{label}</span>
        </div>
        {trend && (
          <div className={`flex items-center gap-1 text-xs font-medium ${trend === "up" ? "text-emerald-400" : "text-red-400"}`}>
            {trend === "up" ? <TrendingUp className="h-3.5 w-3.5" /> : <TrendingDown className="h-3.5 w-3.5" />}
            {trendValue}
          </div>
        )}
      </div>

      <div className="relative mt-3 flex items-baseline gap-1.5">
        <span className="font-display text-3xl font-bold" style={{ color: accent }}>
          {value}
        </span>
        {unit && <span className="text-sm text-slate-400">{unit}</span>}
      </div>

      {children && <div className="relative mt-3">{children}</div>}
    </div>
  )
}
