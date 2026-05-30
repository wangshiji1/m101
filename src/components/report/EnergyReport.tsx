import { useState } from "react"
import { BarChart, Bar, LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid, ComposedChart } from "recharts"
import { api } from "@/services/api"
import type { EnergyReport } from "@/types"
import { useEffect } from "react"

type Range = "today" | "7d" | "30d" | "custom"

const rangeLabel: Record<Range, string> = { today: "今日", "7d": "近7天", "30d": "近30天", custom: "自定义" }

export default function EnergyReport() {
  const [range, setRange] = useState<Range>("7d")
  const [data, setData] = useState<EnergyReport[]>([])
  const [totalKwh, setTotalKwh] = useState(0)

  useEffect(() => {
    api.getEnergyReport({ granularity: range === "today" ? "hourly" : "daily" }).then((res) => {
      setData(res)
      setTotalKwh(res.reduce((s, r) => s + r.totalKwh, 0))
    }).catch(() => {})
  }, [range])

  const chartData = data.map((d) => ({
    name: d.areaName,
    kwh: d.totalKwh,
    trend: d.trend.length > 0 ? d.trend[d.trend.length - 1].value : 0,
  }))

  const avgKwh = data.length > 0 ? Math.round(totalKwh / data.length) : 0

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2 flex-wrap">
        {(["today", "7d", "30d", "custom"] as Range[]).map((r) => (
          <button
            key={r}
            onClick={() => setRange(r)}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
              range === r ? "bg-primary text-background" : "bg-surfaceLight text-slate-400 hover:text-slate-200"
            }`}
          >
            {rangeLabel[r]}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-3 gap-3">
        <StatCard label="总能耗" value={`${totalKwh} kWh`} color="text-primary" />
        <StatCard label="日均" value={`${avgKwh} kWh`} color="text-info" />
        <StatCard label="同比变化" value="-3.2%" color="text-primary" />
      </div>

      <div
        className="rounded-xl border border-primary/10 p-4"
        style={{ backgroundColor: "rgba(15, 23, 42, 0.8)" }}
      >
        <h3 className="text-sm font-medium text-slate-300 mb-3">各片区能耗对比</h3>
        <ResponsiveContainer width="100%" height={280}>
          <ComposedChart data={chartData}>
            <CartesianGrid strokeDasharray="3 3" stroke="rgba(0,229,160,0.06)" />
            <XAxis dataKey="name" tick={{ fill: "#94A3B8", fontSize: 12 }} />
            <YAxis tick={{ fill: "#94A3B8", fontSize: 12 }} />
            <Tooltip
              contentStyle={{ backgroundColor: "#1E293B", border: "1px solid rgba(0,229,160,0.1)", borderRadius: 8, color: "#E2E8F0" }}
            />
            <Bar dataKey="kwh" fill="#00E5A0" radius={[4, 4, 0, 0]} barSize={32} />
            <Line type="monotone" dataKey="trend" stroke="#3B82F6" strokeWidth={2} dot={false} />
          </ComposedChart>
        </ResponsiveContainer>
      </div>
    </div>
  )
}

function StatCard({ label, value, color }: { label: string; value: string; color: string }) {
  return (
    <div className="rounded-xl border border-primary/10 p-3" style={{ backgroundColor: "rgba(15, 23, 42, 0.8)" }}>
      <div className="text-xs text-slate-400">{label}</div>
      <div className={`text-lg font-bold font-display ${color}`}>{value}</div>
    </div>
  )
}
