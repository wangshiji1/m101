import { useEffect, useState } from "react"
import { BarChart, Bar, LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid, PieChart, Pie, Cell } from "recharts"
import { api } from "@/services/api"
import type { FaultReport as FaultReportType } from "@/types"

const PIE_COLORS = ["#EF4444", "#F59E0B", "#3B82F6"]
const LEVEL_LABELS: Record<string, string> = { critical: "紧急", warning: "警告", info: "信息" }

type Range = "7d" | "30d" | "90d"
const rangeLabel: Record<Range, string> = { "7d": "近7天", "30d": "近30天", "90d": "近90天" }

export default function FaultReportComponent() {
  const [range, setRange] = useState<Range>("30d")
  const [report, setReport] = useState<FaultReportType | null>(null)

  useEffect(() => {
    const days = range === "7d" ? 7 : range === "30d" ? 30 : 90
    const start = new Date(Date.now() - days * 86400000).toISOString()
    api.getFaultReport({ startDate: start }).then(setReport).catch(() => {})
  }, [range])

  const levelData = report?.byLevel.map((r) => ({
    name: LEVEL_LABELS[r.level] || r.level,
    value: r.count,
  })) ?? []

  const typeData = report?.byType.map((r) => ({
    name: r.type,
    count: r.count,
  })) ?? []

  const areaData = report?.byArea.map((r) => ({
    name: r.areaName,
    count: r.count,
  })) ?? []

  const trendData = report?.dailyTrend.map((r) => ({
    date: r.date.slice(5),
    critical: r.critical,
    warning: r.warning,
    info: r.info,
  })) ?? []

  const resolutionData = report?.resolutionByType.map((r) => ({
    name: r.type,
    hours: r.avgHours,
  })) ?? []

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2 flex-wrap">
        {(["7d", "30d", "90d"] as Range[]).map((r) => (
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

      <div className="grid grid-cols-4 gap-3">
        <StatCard label="故障总数" value={String(report?.totalFaults ?? 0)} color="text-warning" />
        <StatCard label="紧急故障" value={String(report?.byLevel.find((l) => l.level === "critical")?.count ?? 0)} color="text-error" />
        <StatCard label="平均修复时长" value={`${report?.avgResolutionHours ?? 0}h`} color="text-info" />
        <StatCard label="故障类型" value={String(report?.byType.length ?? 0)} color="text-primary" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="rounded-xl border border-primary/10 p-4" style={{ backgroundColor: "rgba(15, 23, 42, 0.8)" }}>
          <h3 className="text-sm font-medium text-slate-300 mb-3">故障等级分布</h3>
          <ResponsiveContainer width="100%" height={220}>
            <PieChart>
              <Pie data={levelData.length > 0 ? levelData : [{ name: "暂无", value: 1 }]} cx="50%" cy="50%" innerRadius={50} outerRadius={80} dataKey="value" paddingAngle={2}>
                {(levelData.length > 0 ? levelData : [{ name: "暂无", value: 1 }]).map((_, i) => (
                  <Cell key={i} fill={levelData.length > 0 ? PIE_COLORS[i % PIE_COLORS.length] : "#334155"} />
                ))}
              </Pie>
              <Tooltip contentStyle={{ backgroundColor: "#1E293B", border: "1px solid rgba(0,229,160,0.1)", borderRadius: 8, color: "#E2E8F0" }} />
            </PieChart>
          </ResponsiveContainer>
          {levelData.length > 0 && (
            <div className="flex justify-center gap-4 mt-2">
              {levelData.map((d, i) => (
                <div key={d.name} className="flex items-center gap-1 text-xs text-slate-400">
                  <div className="w-2 h-2 rounded-full" style={{ backgroundColor: PIE_COLORS[i % PIE_COLORS.length] }} />
                  {d.name} ({d.value})
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="rounded-xl border border-primary/10 p-4" style={{ backgroundColor: "rgba(15, 23, 42, 0.8)" }}>
          <h3 className="text-sm font-medium text-slate-300 mb-3">故障类型统计</h3>
          <ResponsiveContainer width="100%" height={220}>
            <BarChart data={typeData.length > 0 ? typeData : [{ name: "暂无", count: 0 }]}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(0,229,160,0.06)" />
              <XAxis dataKey="name" tick={{ fill: "#94A3B8", fontSize: 11 }} />
              <YAxis tick={{ fill: "#94A3B8", fontSize: 11 }} />
              <Tooltip contentStyle={{ backgroundColor: "#1E293B", border: "1px solid rgba(0,229,160,0.1)", borderRadius: 8, color: "#E2E8F0" }} />
              <Bar dataKey="count" fill="#F59E0B" radius={[4, 4, 0, 0]} barSize={32} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="rounded-xl border border-primary/10 p-4" style={{ backgroundColor: "rgba(15, 23, 42, 0.8)" }}>
        <h3 className="text-sm font-medium text-slate-300 mb-3">故障趋势</h3>
        <ResponsiveContainer width="100%" height={260}>
          <BarChart data={trendData.length > 0 ? trendData : [{ date: "暂无", critical: 0, warning: 0, info: 0 }]}>
            <CartesianGrid strokeDasharray="3 3" stroke="rgba(0,229,160,0.06)" />
            <XAxis dataKey="date" tick={{ fill: "#94A3B8", fontSize: 11 }} />
            <YAxis tick={{ fill: "#94A3B8", fontSize: 11 }} />
            <Tooltip contentStyle={{ backgroundColor: "#1E293B", border: "1px solid rgba(0,229,160,0.1)", borderRadius: 8, color: "#E2E8F0" }} />
            <Bar dataKey="critical" stackId="a" fill="#EF4444" radius={[0, 0, 0, 0]} barSize={20} />
            <Bar dataKey="warning" stackId="a" fill="#F59E0B" radius={[0, 0, 0, 0]} barSize={20} />
            <Bar dataKey="info" stackId="a" fill="#3B82F6" radius={[4, 4, 0, 0]} barSize={20} />
          </BarChart>
        </ResponsiveContainer>
        <div className="flex justify-center gap-4 mt-2">
          <div className="flex items-center gap-1 text-xs text-slate-400"><div className="w-2 h-2 rounded-full bg-error" />紧急</div>
          <div className="flex items-center gap-1 text-xs text-slate-400"><div className="w-2 h-2 rounded-full bg-warning" />警告</div>
          <div className="flex items-center gap-1 text-xs text-slate-400"><div className="w-2 h-2 rounded-full bg-info" />信息</div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="rounded-xl border border-primary/10 p-4" style={{ backgroundColor: "rgba(15, 23, 42, 0.8)" }}>
          <h3 className="text-sm font-medium text-slate-300 mb-3">片区故障分布</h3>
          <ResponsiveContainer width="100%" height={200}>
            <BarChart data={areaData.length > 0 ? areaData : [{ name: "暂无", count: 0 }]} layout="vertical">
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(0,229,160,0.06)" />
              <XAxis type="number" tick={{ fill: "#94A3B8", fontSize: 11 }} />
              <YAxis dataKey="name" type="category" tick={{ fill: "#94A3B8", fontSize: 11 }} width={40} />
              <Tooltip contentStyle={{ backgroundColor: "#1E293B", border: "1px solid rgba(0,229,160,0.1)", borderRadius: 8, color: "#E2E8F0" }} />
              <Bar dataKey="count" fill="#00E5A0" radius={[0, 4, 4, 0]} barSize={16} />
            </BarChart>
          </ResponsiveContainer>
        </div>

        <div className="rounded-xl border border-primary/10 p-4" style={{ backgroundColor: "rgba(15, 23, 42, 0.8)" }}>
          <h3 className="text-sm font-medium text-slate-300 mb-3">平均修复时长（按类型）</h3>
          <ResponsiveContainer width="100%" height={200}>
            <BarChart data={resolutionData.length > 0 ? resolutionData : [{ name: "暂无", hours: 0 }]}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(0,229,160,0.06)" />
              <XAxis dataKey="name" tick={{ fill: "#94A3B8", fontSize: 11 }} />
              <YAxis tick={{ fill: "#94A3B8", fontSize: 11 }} unit="h" />
              <Tooltip contentStyle={{ backgroundColor: "#1E293B", border: "1px solid rgba(0,229,160,0.1)", borderRadius: 8, color: "#E2E8F0" }} />
              <Bar dataKey="hours" fill="#3B82F6" radius={[4, 4, 0, 0]} barSize={32} />
            </BarChart>
          </ResponsiveContainer>
        </div>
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
