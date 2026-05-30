import { useState } from "react"
import { X, Check } from "lucide-react"
import type { Fault } from "@/types"

interface Props {
  fault: Fault | null
  open: boolean
  onUpdate: (id: string, data: Partial<Fault>) => void
  onClose: () => void
}

const STEPS = ["pending", "processing", "resolved", "closed"] as const
const STEP_LABELS: Record<string, string> = {
  pending: "待处理",
  processing: "处理中",
  resolved: "已解决",
  closed: "已关闭",
}

const operators = ["张师傅", "李工", "王工", "赵工"]

export default function FaultDetail({ fault, open, onUpdate, onClose }: Props) {
  const [assignee, setAssignee] = useState("")
  const [notes, setNotes] = useState("")

  if (!open || !fault) return null

  const currentStep = STEPS.indexOf(fault.status)

  const handleAction = () => {
    const next = STEPS[currentStep + 1]
    if (!next) return
    const data: Partial<Fault> = { status: next }
    if (next === "processing" && assignee) data.assignee = assignee
    if (next === "resolved") data.resolvedAt = new Date().toISOString()
    onUpdate(fault.id, data)
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm" onClick={onClose}>
      <div
        className="w-full max-w-lg rounded-xl border border-primary/10 p-6 animate-fade-in-up"
        style={{ backgroundColor: "rgba(15, 23, 42, 0.95)" }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between mb-5">
          <h2 className="font-display text-lg font-bold text-slate-100">故障详情</h2>
          <button onClick={onClose} className="p-1 rounded hover:bg-surfaceLight text-slate-400 hover:text-slate-200">
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex items-center justify-between mb-6">
          {STEPS.map((step, idx) => (
            <div key={step} className="flex items-center">
              <div className="flex flex-col items-center">
                <div
                  className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold ${
                    idx <= currentStep ? "bg-primary text-background" : "bg-surfaceLight text-slate-500"
                  }`}
                >
                  {idx < currentStep ? <Check className="h-4 w-4" /> : idx + 1}
                </div>
                <span className={`text-xs mt-1 ${idx <= currentStep ? "text-primary" : "text-slate-500"}`}>
                  {STEP_LABELS[step]}
                </span>
              </div>
              {idx < STEPS.length - 1 && (
                <div className={`h-0.5 w-12 mx-1 ${idx < currentStep ? "bg-primary" : "bg-surfaceLight"}`} />
              )}
            </div>
          ))}
        </div>

        <div className="space-y-3 mb-5">
          <InfoRow label="设备名称" value={fault.lampName} />
          <InfoRow label="故障类型" value={fault.type} />
          <InfoRow label="故障编码" value={fault.faultCode} />
          <InfoRow label="故障描述" value={fault.description} />
          <InfoRow label="发生时间" value={new Date(fault.createdAt).toLocaleString("zh-CN")} />
          <InfoRow label="当前处理人" value={fault.assignee ?? "未分配"} />
        </div>

        {fault.status === "pending" && (
          <div className="mb-4">
            <label className="block text-sm text-slate-400 mb-1">分配处理人</label>
            <select
              value={assignee}
              onChange={(e) => setAssignee(e.target.value)}
              className="w-full rounded-lg bg-surfaceLight border border-primary/10 px-3 py-2 text-slate-200 text-sm focus:outline-none focus:border-primary"
            >
              <option value="">请选择</option>
              {operators.map((op) => (
                <option key={op} value={op}>{op}</option>
              ))}
            </select>
          </div>
        )}

        {fault.status === "processing" && (
          <div className="mb-4">
            <label className="block text-sm text-slate-400 mb-1">处理备注</label>
            <textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              rows={3}
              className="w-full rounded-lg bg-surfaceLight border border-primary/10 px-3 py-2 text-slate-200 text-sm focus:outline-none focus:border-primary resize-none"
            />
          </div>
        )}

        <div className="flex justify-end gap-3 pt-4 border-t border-primary/10">
          <button onClick={onClose} className="px-4 py-2 rounded-lg bg-surfaceLight text-slate-300 text-sm hover:bg-slate-600 transition-colors">
            关闭
          </button>
          {currentStep < STEPS.length - 1 && (
            <button onClick={handleAction} className="px-4 py-2 rounded-lg bg-primary text-background text-sm font-medium hover:bg-primary/90 transition-colors">
              {fault.status === "pending" ? "派单" : fault.status === "processing" ? "标记已解决" : "关闭故障"}
            </button>
          )}
        </div>
      </div>
    </div>
  )
}

function InfoRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-start gap-4">
      <span className="text-sm text-slate-400 w-20 shrink-0">{label}</span>
      <span className="text-sm text-slate-200">{value}</span>
    </div>
  )
}
