import { useState } from "react"
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from "recharts"
import type { TimeSeriesPoint } from "@/types"

interface EnergyChartProps {
  data: TimeSeriesPoint[]
}

type TimeRange = "today" | "week" | "month"

const tabs: { key: TimeRange; label: string }[] = [
  { key: "today", label: "今日" },
  { key: "week", label: "近7天" },
  { key: "month", label: "近30天" },
]

function formatXAxis(timestamp: string, range: TimeRange) {
  const d = new Date(timestamp)
  if (range === "today") return `${d.getHours().toString().padStart(2, "0")}:00`
  return `${(d.getMonth() + 1).toString().padStart(2, "0")}/${d.getDate().toString().padStart(2, "0")}`
}

interface CustomTooltipProps {
  active?: boolean
  payload?: { value: number }[]
  label?: string
}

function CustomTooltip({ active, payload, label }: CustomTooltipProps) {
  if (!active || !payload?.length) return null
  return (
    <div
      className="rounded-lg border px-3 py-2 text-sm"
      style={{
        backgroundColor: "rgba(15, 23, 42, 0.95)",
        borderColor: "rgba(0, 229, 160, 0.2)",
      }}
    >
      <p className="text-slate-400">{label}</p>
      <p className="font-display font-semibold text-primary">
        {payload[0].value.toFixed(1)} kWh
      </p>
    </div>
  )
}

export default function EnergyChart({ data }: EnergyChartProps) {
  const [range, setRange] = useState<TimeRange>("today")

  const chartData = data.map((p) => ({
    ...p,
    label: formatXAxis(p.timestamp, range),
    value: p.value,
  }))

  return (
    <div
      className="rounded-xl border p-5"
      style={{
        backgroundColor: "rgba(15, 23, 42, 0.8)",
        backdropFilter: "blur(12px)",
        borderColor: "rgba(0, 229, 160, 0.1)",
      }}
    >
      <div className="mb-4 flex items-center justify-between">
        <h3 className="font-display text-base font-semibold text-slate-100">能耗趋势</h3>
        <div className="flex gap-1 rounded-lg p-0.5" style={{ backgroundColor: "rgba(30, 41, 59, 0.8)" }}>
          {tabs.map((tab) => (
            <button
              key={tab.key}
              onClick={() => setRange(tab.key)}
              className={`rounded-md px-3 py-1 text-xs font-medium transition-colors ${
                range === tab.key
                  ? "bg-primary/20 text-primary"
                  : "text-slate-400 hover:text-slate-200"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      <ResponsiveContainer width="100%" height={220}>
        <AreaChart data={chartData} margin={{ top: 5, right: 5, left: -20, bottom: 0 }}>
          <defs>
            <linearGradient id="energyGradient" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#00E5A0" stopOpacity={0.3} />
              <stop offset="100%" stopColor="#00E5A0" stopOpacity={0} />
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 3" stroke="rgba(148, 163, 184, 0.08)" />
          <XAxis
            dataKey="label"
            tick={{ fill: "#94A3B8", fontSize: 11 }}
            axisLine={{ stroke: "rgba(148, 163, 184, 0.1)" }}
            tickLine={false}
          />
          <YAxis
            tick={{ fill: "#94A3B8", fontSize: 11 }}
            axisLine={{ stroke: "rgba(148, 163, 184, 0.1)" }}
            tickLine={false}
            tickFormatter={(v: number) => `${v}`}
          />
          <Tooltip content={<CustomTooltip />} />
          <Area
            type="monotone"
            dataKey="value"
            stroke="#00E5A0"
            strokeWidth={2}
            fill="url(#energyGradient)"
            dot={false}
            activeDot={{ r: 4, fill: "#00E5A0", stroke: "#0F172A", strokeWidth: 2 }}
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  )
}
