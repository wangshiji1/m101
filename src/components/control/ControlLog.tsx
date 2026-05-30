import { useState, useEffect, useCallback } from "react"
import { ScrollText, CheckCircle2, XCircle, RefreshCw } from "lucide-react"
import { api } from "@/services/api"
import type { ControlLog } from "@/types"

type ResultFilter = "all" | "success" | "failed"

export default function ControlLog() {
  const [logs, setLogs] = useState<ControlLog[]>([])
  const [resultFilter, setResultFilter] = useState<ResultFilter>("all")
  const [loading, setLoading] = useState(false)

  const fetchLogs = useCallback(async () => {
    setLoading(true)
    try {
      const data = await api.getControlLogs()
      setLogs(data)
    } catch {
      setLogs([])
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    fetchLogs()
  }, [fetchLogs])

  const filteredLogs = logs.filter((log) =>
    resultFilter === "all" ? true : log.result === resultFilter
  )

  const actionLabels: Record<string, string> = {
    on: "开灯",
    off: "关灯",
    dim: "调光",
  }

  const formatTime = (ts: string) => {
    const d = new Date(ts)
    const pad = (n: number) => String(n).padStart(2, "0")
    return `${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`
  }

  return (
    <div
      className="rounded-xl border p-4"
      style={{ backgroundColor: "rgba(15, 23, 42, 0.8)", borderColor: "rgba(0, 229, 160, 0.1)" }}
    >
      <div className="flex items-center gap-3 mb-4">
        <ScrollText className="h-4 w-4 text-primary" />
        <span className="text-sm font-medium text-slate-200">操作日志</span>
        <button
          onClick={fetchLogs}
          disabled={loading}
          className="ml-auto flex items-center gap-1 px-2 py-1 rounded text-xs text-slate-400 hover:text-primary transition-colors"
        >
          <RefreshCw className={`h-3 w-3 ${loading ? "animate-spin" : ""}`} />
          刷新
        </button>
      </div>

      <div className="flex items-center gap-2 mb-3">
        <span className="text-xs text-slate-400">结果:</span>
        {(["all", "success", "failed"] as ResultFilter[]).map((f) => (
          <button
            key={f}
            onClick={() => setResultFilter(f)}
            className={`px-2 py-0.5 rounded text-xs transition-colors ${
              resultFilter === f
                ? "bg-primary/15 text-primary"
                : "text-slate-400 hover:text-slate-200"
            }`}
          >
            {f === "all" ? "全部" : f === "success" ? "成功" : "失败"}
          </button>
        ))}
      </div>

      <div className="max-h-72 overflow-y-auto space-y-0">
        {filteredLogs.length === 0 && (
          <p className="text-xs text-slate-500 text-center py-6">暂无日志记录</p>
        )}
        {filteredLogs.map((log, idx) => (
          <div
            key={log.id}
            className="relative flex gap-3 py-3 border-b border-slate-700/30 last:border-0"
          >
            <div className="flex flex-col items-center">
              <div
                className={`w-6 h-6 rounded-full flex items-center justify-center ${
                  log.result === "success" ? "bg-primary/15" : "bg-error/15"
                }`}
              >
                {log.result === "success" ? (
                  <CheckCircle2 className="h-3.5 w-3.5 text-primary" />
                ) : (
                  <XCircle className="h-3.5 w-3.5 text-error" />
                )}
              </div>
              {idx < filteredLogs.length - 1 && (
                <div className="w-px flex-1 bg-slate-700/30 mt-1" />
              )}
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 mb-0.5">
                <span className="text-xs font-medium text-slate-200">
                  {actionLabels[log.action] ?? log.action}
                </span>
                {log.brightness != null && (
                  <span className="text-[10px] text-primary">亮度 {log.brightness}%</span>
                )}
                <span
                  className={`ml-auto px-1.5 py-0.5 rounded text-[10px] font-medium ${
                    log.result === "success"
                      ? "bg-primary/10 text-primary"
                      : "bg-error/10 text-error"
                  }`}
                >
                  {log.result === "success" ? "成功" : "失败"}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-[10px] text-slate-500">{log.operator}</span>
                <span className="text-[10px] text-slate-500">·</span>
                <span className="text-[10px] text-slate-500">{log.lampId}</span>
              </div>
              <span className="text-[10px] text-slate-600 mt-0.5 block">{formatTime(log.timestamp)}</span>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
