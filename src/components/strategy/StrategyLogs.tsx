import { Clock } from "lucide-react"
import type { StrategyLog } from "@/types"

interface Props {
  logs: StrategyLog[]
}

export default function StrategyLogs({ logs }: Props) {
  if (logs.length === 0) {
    return (
      <div className="py-8 text-center text-slate-500 text-sm">暂无执行记录</div>
    )
  }

  return (
    <div className="space-y-2">
      {logs.map((log) => (
        <div
          key={log.id}
          className="flex items-center gap-4 rounded-lg bg-surfaceLight/50 px-4 py-3 border border-primary/5"
        >
          <Clock className="h-4 w-4 text-slate-500 shrink-0" />
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2">
              <span className="text-sm text-slate-300">{log.triggerCondition}</span>
              <span className={`text-xs px-1.5 py-0.5 rounded ${log.result === "success" ? "bg-primary/20 text-primary" : "bg-error/20 text-error"}`}>
                {log.result === "success" ? "成功" : "失败"}
              </span>
            </div>
            <div className="text-xs text-slate-500 mt-0.5">{new Date(log.timestamp).toLocaleString("zh-CN")}</div>
          </div>
        </div>
      ))}
    </div>
  )
}
