import { Pencil, Trash2 } from "lucide-react"
import type { Strategy } from "@/types"

interface Props {
  strategies: Strategy[]
  activeTab: "light" | "time"
  onToggle: (id: string) => void
  onEdit: (strategy: Strategy) => void
  onDelete: (id: string) => void
}

const actionLabel = (a: Strategy["actions"][0]) => {
  if (a.action === "on") return "开灯"
  if (a.action === "off") return "关灯"
  return `调光 ${a.brightness ?? 0}%`
}

const conditionLabel = (s: Strategy) => {
  const c = s.conditions
  if (c.type === "light") {
    const filterInfo = c.filterWindow || c.durationThreshold || c.cooldown
      ? ` [滤波:${c.filterWindow ?? 5}/持续:${c.durationThreshold ?? 3}/冷却:${c.cooldown ?? 60}s]`
      : ""
    return `亮度${c.operator === "gt" ? "高于" : "低于"} ${c.brightnessThreshold} lux${filterInfo}`
  }
  if (c.type === "schedule") {
    const segDesc = c.segments.map((s) => `${s.startTime}-${s.endTime}:${s.brightness}%`).join(", ")
    return `分时段: ${segDesc}`
  }
  const days = c.weekdays.map((d) => ["日", "一", "二", "三", "四", "五", "六"][d]).join("、")
  return `${c.startTime}-${c.endTime} 周${days}`
}

export default function StrategyTable({ strategies, activeTab, onToggle, onEdit, onDelete }: Props) {
  const filtered = strategies.filter((s) => s.type === activeTab)

  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm">
        <thead>
          <tr className="border-b border-primary/10 text-slate-400">
            <th className="py-3 px-4 text-left font-medium">策略名称</th>
            <th className="py-3 px-4 text-left font-medium">类型</th>
            <th className="py-3 px-4 text-left font-medium">条件描述</th>
            <th className="py-3 px-4 text-left font-medium">执行动作</th>
            <th className="py-3 px-4 text-left font-medium">关联分组数</th>
            <th className="py-3 px-4 text-left font-medium">优先级</th>
            <th className="py-3 px-4 text-left font-medium">启用状态</th>
            <th className="py-3 px-4 text-left font-medium">操作</th>
          </tr>
        </thead>
        <tbody>
          {filtered.length === 0 && (
            <tr>
              <td colSpan={8} className="py-10 text-center text-slate-500">
                暂无策略数据
              </td>
            </tr>
          )}
          {filtered.map((s) => (
            <tr key={s.id} className="border-b border-primary/5 hover:bg-surfaceLight/50 transition-colors">
              <td className="py-3 px-4 text-slate-200 font-medium">{s.name}</td>
              <td className="py-3 px-4">
                <span className={`px-2 py-0.5 rounded text-xs font-medium ${s.type === "light" ? "bg-warning/20 text-warning" : s.type === "schedule" ? "bg-primary/20 text-primary" : "bg-info/20 text-info"}`}>
                  {s.type === "light" ? "光控" : s.type === "schedule" ? "分时段" : "时控"}
                </span>
              </td>
              <td className="py-3 px-4 text-slate-300">{conditionLabel(s)}</td>
              <td className="py-3 px-4 text-slate-300">{s.actions.map(actionLabel).join("、")}</td>
              <td className="py-3 px-4 text-slate-300">{s.targetGroupIds.length}</td>
              <td className="py-3 px-4 text-slate-300">{s.priority}</td>
              <td className="py-3 px-4">
                <button
                  onClick={() => onToggle(s.id)}
                  className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${s.enabled ? "bg-primary" : "bg-slate-600"}`}
                >
                  <span
                    className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${s.enabled ? "translate-x-6" : "translate-x-1"}`}
                  />
                </button>
              </td>
              <td className="py-3 px-4">
                <div className="flex items-center gap-2">
                  <button onClick={() => onEdit(s)} className="p-1 rounded hover:bg-primary/10 text-slate-400 hover:text-primary transition-colors">
                    <Pencil className="h-4 w-4" />
                  </button>
                  <button onClick={() => onDelete(s.id)} className="p-1 rounded hover:bg-error/10 text-slate-400 hover:text-error transition-colors">
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
