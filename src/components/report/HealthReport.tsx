import { useEffect, useState } from "react"
import { LineChart, Line, BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from "recharts"
import { api } from "@/services/api"
import type { DeviceHealth } from "@/types"

const mockAgingData = [
  { name: "0-1年", count: 45 },
  { name: "1-3年", count: 120 },
  { name: "3-5年", count: 85 },
  { name: "5-7年", count: 38 },
  { name: "7年+", count: 12 },
]

export default function HealthReport() {
  const [health, setHealth] = useState<DeviceHealth | null>(null)

  useEffect(() => {
    api.getDeviceHealth({}).then(setHealth).catch(() => {})
  }, [])

  const score = health ? Math.round(health.onlineRate * 100) : 0
  const circumference = 2 * Math.PI * 60
  const dashOffset = circumference - (score / 100) * circumference

  const faultTrend = (health?.faultRateTrend ?? []).map((t) => ({
    date: new Date(t.timestamp).toLocaleDateString("zh-CN", { month: "short", day: "numeric" }),
    rate: t.value,
  }))

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-3 gap-3">
        <StatCard label="设备总数" value={`${health?.totalLamps ?? 0}`} color="text-primary" />
        <StatCard label="在线率" value={`${((health?.onlineRate ?? 0) * 100).toFixed(1)}%`} color="text-info" />
        <StatCard label="MTBF" value={`${health?.mtbf ?? 0}h`} color="text-warning" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="rounded-xl border border-primary/10 p-4 flex flex-col items-center" style={{ backgroundColor: "rgba(15, 23, 42, 0.8)" }}>
          <h3 className="text-sm font-medium text-slate-300 mb-4 self-start">健康评分</h3>
          <div className="relative">
            <svg width="140" height="140" className="-rotate-90">
              <circle cx="70" cy="70" r="60" stroke="#1E293B" strokeWidth="10" fill="none" />
              <circle
                cx="70" cy="70" r="60"
                stroke="#00E5A0" strokeWidth="10" fill="none"
                strokeDasharray={circumference}
                strokeDashoffset={dashOffset}
                strokeLinecap="round"
                className="transition-all duration-700"
              />
            </svg>
            <div className="absolute inset-0 flex items-center justify-center">
              <span className="text-3xl font-bold font-display text-primary">{score}</span>
            </div>
          </div>
        </div>

        <div className="rounded-xl border border-primary/10 p-4" style={{ backgroundColor: "rgba(15, 23, 42, 0.8)" }}>
          <h3 className="text-sm font-medium text-slate-300 mb-3">故障率趋势</h3>
          <ResponsiveContainer width="100%" height={200}>
            <LineChart data={faultTrend.length > 0 ? faultTrend : [{ date: "暂无", rate: 0 }]}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(0,229,160,0.06)" />
              <XAxis dataKey="date" tick={{ fill: "#94A3B8", fontSize: 11 }} />
              <YAxis tick={{ fill: "#94A3B8", fontSize: 11 }} />
              <Tooltip contentStyle={{ backgroundColor: "#1E293B", border: "1px solid rgba(0,229,160,0.1)", borderRadius: 8, color: "#E2E8F0" }} />
              <Line type="monotone" dataKey="rate" stroke="#EF4444" strokeWidth={2} dot={{ r: 3, fill: "#EF4444" }} />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="rounded-xl border border-primary/10 p-4" style={{ backgroundColor: "rgba(15, 23, 42, 0.8)" }}>
        <h3 className="text-sm font-medium text-slate-300 mb-3">设备老化分布</h3>
        <ResponsiveContainer width="100%" height={220}>
          <BarChart data={mockAgingData}>
            <CartesianGrid strokeDasharray="3 3" stroke="rgba(0,229,160,0.06)" />
            <XAxis dataKey="name" tick={{ fill: "#94A3B8", fontSize: 11 }} />
            <YAxis tick={{ fill: "#94A3B8", fontSize: 11 }} />
            <Tooltip contentStyle={{ backgroundColor: "#1E293B", border: "1px solid rgba(0,229,160,0.1)", borderRadius: 8, color: "#E2E8F0" }} />
            <Bar dataKey="count" fill="#F59E0B" radius={[4, 4, 0, 0]} barSize={32} />
          </BarChart>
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
