import { ChevronDown, ChevronUp, Send, ClipboardList } from "lucide-react"
import { useState } from "react"
import type { Fault } from "@/types"

interface Props {
  faults: Fault[]
  onAssign: (id: string) => void
  onViewDetail: (fault: Fault) => void
  selectedIds?: Set<string>
  onToggleSelect?: (id: string) => void
  onCreateWorkOrder?: (faultId: string) => void
}

const levelConfig = {
  critical: { label: "紧急", cls: "bg-error/20 text-error" },
  warning: { label: "警告", cls: "bg-warning/20 text-warning" },
  info: { label: "信息", cls: "bg-info/20 text-info" },
}

const statusConfig = {
  pending: { label: "待处理", cls: "bg-warning/20 text-warning" },
  processing: { label: "处理中", cls: "bg-info/20 text-info" },
  resolved: { label: "已解决", cls: "bg-primary/20 text-primary" },
  closed: { label: "已关闭", cls: "bg-slate-500/20 text-slate-400" },
}

export default function FaultTable({ faults, onAssign, onViewDetail, selectedIds, onToggleSelect, onCreateWorkOrder }: Props) {
  const [expandedId, setExpandedId] = useState<string | null>(null)

  const toggleExpand = (id: string) => {
    setExpandedId((prev) => (prev === id ? null : id))
  }

  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm">
        <thead>
          <tr className="border-b border-primary/10 text-slate-400">
            <th className="py-3 px-4 text-left font-medium w-8"></th>
            <th className="py-3 px-4 text-left font-medium w-8"></th>
            <th className="py-3 px-4 text-left font-medium">故障时间</th>
            <th className="py-3 px-4 text-left font-medium">设备名称</th>
            <th className="py-3 px-4 text-left font-medium">故障类型</th>
            <th className="py-3 px-4 text-left font-medium">等级</th>
            <th className="py-3 px-4 text-left font-medium">状态</th>
            <th className="py-3 px-4 text-left font-medium">处理人</th>
            <th className="py-3 px-4 text-left font-medium">操作</th>
          </tr>
        </thead>
        <tbody>
          {faults.length === 0 && (
            <tr>
              <td colSpan={9} className="py-10 text-center text-slate-500">暂无故障数据</td>
            </tr>
          )}
          {faults.map((f) => {
            const lv = levelConfig[f.level]
            const st = statusConfig[f.status]
            const expanded = expandedId === f.id
            return (
              <>
                <tr key={f.id} className="border-b border-primary/5 hover:bg-surfaceLight/50 transition-colors">
                  <td className="py-3 px-4">
                    <button onClick={() => toggleExpand(f.id)} className="text-slate-400 hover:text-slate-200">
                      {expanded ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
                    </button>
                  </td>
                  <td className="py-3 px-4">
                    {f.status === "pending" && onToggleSelect && (
                      <input
                        type="checkbox"
                        checked={selectedIds?.has(f.id) ?? false}
                        onChange={() => onToggleSelect(f.id)}
                        className="accent-primary"
                      />
                    )}
                  </td>
                  <td className="py-3 px-4 text-slate-300">{new Date(f.createdAt).toLocaleString("zh-CN")}</td>
                  <td className="py-3 px-4 text-slate-200 font-medium">{f.lampName}</td>
                  <td className="py-3 px-4 text-slate-300">{f.type}</td>
                  <td className="py-3 px-4">
                    <span className={`px-2 py-0.5 rounded text-xs font-medium ${lv.cls}`}>{lv.label}</span>
                  </td>
                  <td className="py-3 px-4">
                    <span className={`px-2 py-0.5 rounded text-xs font-medium ${st.cls}`}>{st.label}</span>
                  </td>
                  <td className="py-3 px-4 text-slate-400">{f.assignee ?? "—"}</td>
                  <td className="py-3 px-4">
                    <div className="flex items-center gap-2">
                      <button onClick={() => onViewDetail(f)} className="text-xs text-primary hover:underline">详情</button>
                      {f.status === "pending" && (
                        <button onClick={() => onAssign(f.id)} className="flex items-center gap-1 px-2 py-0.5 rounded text-xs bg-info/20 text-info hover:bg-info/30 transition-colors">
                          <Send className="h-3 w-3" /> 派单
                        </button>
                      )}
                      {f.status === "pending" && onCreateWorkOrder && (
                        <button onClick={() => onCreateWorkOrder(f.id)} className="flex items-center gap-1 px-2 py-0.5 rounded text-xs bg-primary/20 text-primary hover:bg-primary/30 transition-colors">
                          <ClipboardList className="h-3 w-3" /> 工单
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
                {expanded && (
                  <tr key={`${f.id}-detail`} className="border-b border-primary/5">
                    <td colSpan={9} className="px-4 py-3 bg-surfaceLight/30">
                      <div className="text-xs text-slate-400 space-y-1 pl-8">
                        <div>故障编码: {f.faultCode}</div>
                        <div>故障描述: {f.description}</div>
                        {f.resolvedAt && <div>解决时间: {new Date(f.resolvedAt).toLocaleString("zh-CN")}</div>}
                      </div>
                    </td>
                  </tr>
                )}
              </>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}
