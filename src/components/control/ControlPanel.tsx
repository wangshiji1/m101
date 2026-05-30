import { useState, useMemo } from "react"
import { Power, PowerOff, Sun, AlertCircle, X, RefreshCw, AlertTriangle, CheckCircle, XCircle } from "lucide-react"
import { api } from "@/services/api"
import type { Lamp, ControlCommand, CommandResult } from "@/types"

interface ControlPanelProps {
  selectedIds: string[]
  lamps: Lamp[]
  onCommandSent: () => void
}

export default function ControlPanel({ selectedIds, lamps, onCommandSent }: ControlPanelProps) {
  const [brightness, setBrightness] = useState(80)
  const [showDimmer, setShowDimmer] = useState(false)
  const [confirmAction, setConfirmAction] = useState<"on" | "off" | "dim" | null>(null)
  const [toast, setToast] = useState<{ type: "success" | "warning" | "error"; message: string; details?: CommandResult[] } | null>(null)
  const [loading, setLoading] = useState(false)
  const [lastResults, setLastResults] = useState<CommandResult[]>([])

  const selectedLamps = useMemo(() => {
    return lamps.filter(l => selectedIds.includes(l.id))
  }, [selectedIds, lamps])

  const legacyCount = useMemo(() => {
    return selectedLamps.filter(l => l.isLegacy).length
  }, [selectedLamps])

  const showToast = (type: "success" | "warning" | "error", message: string, details?: CommandResult[]) => {
    setToast({ type, message, details })
    setTimeout(() => setToast(null), 5000)
  }

  const executeCommand = async (action: "on" | "off" | "dim") => {
    if (selectedIds.length === 0) {
      showToast("error", "请先选择设备")
      return
    }
    setLoading(true)
    try {
      const command: ControlCommand = {
        lampIds: selectedIds,
        action,
        brightness: action === "dim" ? brightness : undefined,
        operatorId: "current_user",
      }
      const response = await api.sendControl(command)
      const results = response.data
      const summary = response.summary

      setLastResults(results)

      if (summary.failed === 0 && summary.legacyRetried === 0) {
        showToast("success", `成功执行${action === "on" ? "开灯" : action === "off" ? "关灯" : "调光"}命令 - ${summary.success}/${summary.total} 成功`)
      } else if (summary.failed === 0) {
        showToast("warning", `命令执行完成 - 老旧设备重试 ${summary.legacyRetried} 次后全部成功`, results)
      } else {
        showToast("error", `命令执行失败 - ${summary.failed}/${summary.total} 设备未响应`, results)
      }
      onCommandSent()
    } catch {
      showToast("error", "命令执行失败，请重试")
    } finally {
      setLoading(false)
      setConfirmAction(null)
    }
  }

  const retryFailed = async () => {
    const failedIds = lastResults.filter(r => !r.success).map(r => r.lampId)
    if (failedIds.length === 0) return
    setLoading(true)
    try {
      const command: ControlCommand = {
        lampIds: failedIds,
        action: lastResults[0].action as any,
        brightness: lastResults[0].brightness,
        operatorId: "current_user",
      }
      const response = await api.sendControl(command)
      const summary = response.summary
      showToast(summary.failed === 0 ? "success" : "error",
        `重试完成 - ${summary.success}/${summary.total} 成功`, response.data)
      setLastResults(response.data)
      onCommandSent()
    } catch {
      showToast("error", "重试失败")
    } finally {
      setLoading(false)
    }
  }

  const actionLabels = { on: "开灯", off: "关灯", dim: "调光" }
  const selectedCount = selectedIds.length

  return (
    <div
      className="rounded-xl border p-4"
      style={{ backgroundColor: "rgba(15, 23, 42, 0.8)", borderColor: "rgba(0, 229, 160, 0.1)" }}
    >
      <div className="flex items-center gap-3 mb-4">
        <Power className="h-4 w-4 text-primary" />
        <span className="text-sm font-medium text-slate-200">控制面板</span>
        {selectedCount > 0 && (
          <div className="flex items-center gap-3 ml-auto">
            {legacyCount > 0 && (
              <div className="flex items-center gap-1.5 px-2 py-1 rounded bg-warning/10 border border-warning/20">
                <AlertTriangle className="h-3 w-3 text-warning" />
                <span className="text-[10px] text-warning">含 {legacyCount} 台老旧设备，已启用重试机制</span>
              </div>
            )}
            <span className="text-xs text-slate-400">已选 {selectedCount} 台设备</span>
          </div>
        )}
      </div>

      <div className="flex items-center gap-3 mb-4">
        <button
          onClick={() => setConfirmAction("on")}
          disabled={loading || selectedCount === 0}
          className="flex items-center gap-2 px-5 py-2.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-sm font-medium transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
        >
          <Power className="h-4 w-4" />
          开灯
        </button>
        <button
          onClick={() => setConfirmAction("off")}
          disabled={loading || selectedCount === 0}
          className="flex items-center gap-2 px-5 py-2.5 rounded-lg bg-red-600 hover:bg-red-500 text-white text-sm font-medium transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
        >
          <PowerOff className="h-4 w-4" />
          关灯
        </button>
        <button
          onClick={() => {
            if (selectedCount === 0) { showToast("error", "请先选择设备"); return }
            setShowDimmer(!showDimmer)
          }}
          disabled={loading}
          className="flex items-center gap-2 px-5 py-2.5 rounded-lg bg-primary/15 text-primary border border-primary/30 hover:bg-primary/25 text-sm font-medium transition-colors disabled:opacity-40"
        >
          <Sun className="h-4 w-4" />
          调光
        </button>
        {lastResults.some(r => !r.success) && (
          <button
            onClick={retryFailed}
            disabled={loading}
            className="flex items-center gap-2 px-4 py-2.5 rounded-lg bg-warning/15 text-warning border border-warning/30 hover:bg-warning/25 text-sm font-medium transition-colors disabled:opacity-40 ml-auto"
          >
            <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
            重试失败 ({lastResults.filter(r => !r.success).length})
          </button>
        )}
      </div>

      {showDimmer && (
        <div className="mb-4 p-3 rounded-lg bg-surfaceLight/30 border border-primary/10">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs text-slate-400">目标亮度</span>
            <span className="text-sm font-semibold text-primary">{brightness}%</span>
          </div>
          <input
            type="range"
            min={0}
            max={100}
            value={brightness}
            onChange={(e) => setBrightness(Number(e.target.value))}
            className="w-full h-1.5 rounded-full appearance-none cursor-pointer accent-primary"
            style={{
              background: `linear-gradient(to right, #00E5A0 ${brightness}%, #1E293B ${brightness}%)`,
            }}
          />
          <div className="flex items-center justify-between mt-1">
            <span className="text-xs text-slate-500">0%</span>
            <span className="text-xs text-slate-500">100%</span>
          </div>
          <div className="flex justify-center mt-3">
            <div className="relative w-20 h-20">
              <svg viewBox="0 0 80 80" className="w-full h-full -rotate-90">
                <circle cx="40" cy="40" r="34" fill="none" stroke="#1E293B" strokeWidth="6" />
                <circle
                  cx="40" cy="40" r="34" fill="none" stroke="#00E5A0" strokeWidth="6"
                  strokeLinecap="round"
                  strokeDasharray={`${(brightness / 100) * 213.6} 213.6`}
                />
              </svg>
              <div className="absolute inset-0 flex items-center justify-center">
                <span className="text-sm font-bold text-primary">{brightness}%</span>
              </div>
            </div>
          </div>
          <div className="flex justify-end mt-3">
            <button
              onClick={() => setConfirmAction("dim")}
              disabled={loading}
              className="px-4 py-1.5 rounded-lg bg-primary text-background text-xs font-medium hover:bg-primary/90 transition-colors disabled:opacity-40"
            >
              确认调光
            </button>
          </div>
        </div>
      )}

      {confirmAction && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
          <div
            className="rounded-xl border p-6 w-80"
            style={{ backgroundColor: "#0F172A", borderColor: "rgba(0, 229, 160, 0.2)" }}
          >
            <div className="flex items-center gap-2 mb-3">
              <AlertCircle className="h-5 w-5 text-warning" />
              <span className="text-sm font-medium text-slate-200">确认操作</span>
              <button onClick={() => setConfirmAction(null)} className="ml-auto">
                <X className="h-4 w-4 text-slate-400 hover:text-slate-200" />
              </button>
            </div>
            <p className="text-sm text-slate-400 mb-4">
              确定要向 <span className="text-primary">{selectedCount}</span> 台设备发送
              <span className="text-slate-200 font-medium"> {actionLabels[confirmAction]}</span> 命令吗？
              {confirmAction === "dim" && (
                <span className="block mt-1">目标亮度: <span className="text-primary">{brightness}%</span></span>
              )}
              {legacyCount > 0 && (
                <span className="block mt-2 text-warning text-xs">
                  <AlertTriangle className="h-3 w-3 inline mr-1" />
                  其中 {legacyCount} 台为老旧设备，将自动重试最多 3 次
                </span>
              )}
            </p>
            <div className="flex gap-2 justify-end">
              <button
                onClick={() => setConfirmAction(null)}
                className="px-4 py-1.5 rounded-lg text-xs text-slate-400 hover:text-slate-200 bg-surfaceLight/50 transition-colors"
              >
                取消
              </button>
              <button
                onClick={() => executeCommand(confirmAction)}
                disabled={loading}
                className="px-4 py-1.5 rounded-lg text-xs text-background bg-primary hover:bg-primary/90 font-medium transition-colors disabled:opacity-40"
              >
                {loading ? "执行中..." : "确认"}
              </button>
            </div>
          </div>
        </div>
      )}

      {toast && (
        <div className="fixed top-4 right-4 z-50 animate-slide-in-right max-w-md">
          <div
            className={`rounded-lg border shadow-lg ${
              toast.type === "success"
                ? "bg-emerald-900/80 border-primary/30"
                : toast.type === "warning"
                ? "bg-amber-900/80 border-warning/30"
                : "bg-red-900/80 border-error/30"
            }`}
          >
            <div className="flex items-center gap-2 px-4 py-3">
              {toast.type === "success" ? (
                <CheckCircle className="h-4 w-4 text-primary" />
              ) : toast.type === "warning" ? (
                <AlertTriangle className="h-4 w-4 text-warning" />
              ) : (
                <XCircle className="h-4 w-4 text-error" />
              )}
              <span className={`text-sm ${toast.type === "success" ? "text-primary" : toast.type === "warning" ? "text-warning" : "text-error"}`}>
                {toast.message}
              </span>
              <button onClick={() => setToast(null)} className="ml-auto">
                <X className="h-3 w-3 text-slate-400 hover:text-slate-200" />
              </button>
            </div>
            {toast.details && toast.details.length > 0 && (
              <div className="px-4 pb-3 border-t border-white/10 pt-2 mt-0">
                <div className="max-h-32 overflow-y-auto space-y-1">
                  {toast.details.map((r, i) => (
                    <div key={i} className="flex items-center gap-2 text-xs">
                      {r.success ? (
                        <CheckCircle className="h-3 w-3 text-primary flex-shrink-0" />
                      ) : (
                        <XCircle className="h-3 w-3 text-error flex-shrink-0" />
                      )}
                      <span className="text-slate-400 flex-1 truncate">
                        {lamps.find(l => l.id === r.lampId)?.name ?? r.lampId}
                      </span>
                      <span className="text-slate-500">
                        {r.retryCount > 1 ? `重试${r.retryCount}次` : ""}
                      </span>
                      {r.errorMessage && (
                        <span className="text-error/70">{r.errorMessage}</span>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
