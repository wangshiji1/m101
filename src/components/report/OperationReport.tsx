import { useEffect, useState } from "react"
import { PieChart, Pie, Cell, BarChart, Bar, LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from "recharts"
import { api } from "@/services/api"
import type { OperationReport } from "@/types"

const PIE_COLORS = ["#00E5A0", "#3B82F6", "#F59E0B", "#EF4444"]

const mockPieData = [
  { name: "全亮", value: 45 },
  { name: "调光50%", value: 30 },
  { name: "调光30%", value: 15 },
  { name: "关闭", value: 10 },
]

const mockBarData = [
  { name: "人民路", ratio: 72 },
  { name: "建设路", ratio: 58 },
  { name: "解放路", ratio: 85 },
  { name: "中山路", ratio: 43 },
  { name: "和平路", ratio: 67 },
]

export default function OperationReport() {
  const [report, setReport] = useState<OperationReport | null>(null)

  useEffect(() => {
    api.getOperationReport({}).then(setReport).catch(() => {})
  }, [])

  const trendData = (report?.trends ?? []).map((t) => ({
    date: new Date(t.timestamp).toLocaleDateString("zh-CN", { month: "short", day: "numeric" }),
    rate: t.value,
  }))

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-3 gap-3">
        <StatCard label="总开灯时长" value={`${report?.totalOnHours ?? 0}h`} color="text-primary" />
        <StatCard label="平均亮度" value={`${report?.avgBrightness ?? 0}%`} color="text-info" />
        <StatCard label="策略执行率" value={`${report?.strategyExecutionRate ?? 0}%`} color="text-warning" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="rounded-xl border border-primary/10 p-4" style={{ backgroundColor: "rgba(15, 23, 42, 0.8)" }}>
          <h3 className="text-sm font-medium text-slate-300 mb-3">开灯时长分布</h3>
          <ResponsiveContainer width="100%" height={220}>
            <PieChart>
              <Pie data={mockPieData} cx="50%" cy="50%" innerRadius={50} outerRadius={80} dataKey="value" paddingAngle={2}>
                {mockPieData.map((_, i) => (
                  <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />
                ))}
              </Pie>
              <Tooltip contentStyle={{ backgroundColor: "#1E293B", border: "1px solid rgba(0,229,160,0.1)", borderRadius: 8, color: "#E2E8F0" }} />
            </PieChart>
          </ResponsiveContainer>
          <div className="flex justify-center gap-4 mt-2">
            {mockPieData.map((d, i) => (
              <div key={d.name} className="flex items-center gap-1 text-xs text-slate-400">
                <div className="w-2 h-2 rounded-full" style={{ backgroundColor: PIE_COLORS[i] }} />
                {d.name}
              </div>
            ))}
          </div>
        </div>

        <div className="rounded-xl border border-primary/10 p-4" style={{ backgroundColor: "rgba(15, 23, 42, 0.8)" }}>
          <h3 className="text-sm font-medium text-slate-300 mb-3">各路段调光比例</h3>
          <ResponsiveContainer width="100%" height={220}>
            <BarChart data={mockBarData}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(0,229,160,0.06)" />
              <XAxis dataKey="name" tick={{ fill: "#94A3B8", fontSize: 11 }} />
              <YAxis tick={{ fill: "#94A3B8", fontSize: 11 }} />
              <Tooltip contentStyle={{ backgroundColor: "#1E293B", border: "1px solid rgba(0,229,160,0.1)", borderRadius: 8, color: "#E2E8F0" }} />
              <Bar dataKey="ratio" fill="#3B82F6" radius={[4, 4, 0, 0]} barSize={24} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="rounded-xl border border-primary/10 p-4" style={{ backgroundColor: "rgba(15, 23, 42, 0.8)" }}>
        <h3 className="text-sm font-medium text-slate-300 mb-3">策略执行率趋势</h3>
        <ResponsiveContainer width="100%" height={220}>
          <LineChart data={trendData.length > 0 ? trendData : [{ date: "暂无", rate: 0 }]}>
            <CartesianGrid strokeDasharray="3 3" stroke="rgba(0,229,160,0.06)" />
            <XAxis dataKey="date" tick={{ fill: "#94A3B8", fontSize: 11 }} />
            <YAxis tick={{ fill: "#94A3B8", fontSize: 11 }} />
            <Tooltip contentStyle={{ backgroundColor: "#1E293B", border: "1px solid rgba(0,229,160,0.1)", borderRadius: 8, color: "#E2E8F0" }} />
            <Line type="monotone" dataKey="rate" stroke="#00E5A0" strokeWidth={2} dot={{ r: 3, fill: "#00E5A0" }} />
          </LineChart>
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
