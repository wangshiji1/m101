import type { WorkOrder } from "@/types"

interface Props {
  workOrders: WorkOrder[]
  onUpdate: (id: string, data: Partial<WorkOrder>) => void
}

const priorityConfig = {
  urgent: { label: "紧急", cls: "bg-error/20 text-error" },
  normal: { label: "普通", cls: "bg-warning/20 text-warning" },
  low: { label: "低优", cls: "bg-info/20 text-info" },
}

const statusConfig = {
  created: { label: "已创建", cls: "bg-slate-500/20 text-slate-400" },
  assigned: { label: "已分配", cls: "bg-info/20 text-info" },
  in_progress: { label: "处理中", cls: "bg-warning/20 text-warning" },
  completed: { label: "已完成", cls: "bg-primary/20 text-primary" },
  cancelled: { label: "已取消", cls: "bg-slate-600/20 text-slate-500" },
}

const STATUS_FLOW: Record<string, string | null> = {
  created: "assigned",
  assigned: "in_progress",
  in_progress: "completed",
  completed: null,
  cancelled: null,
}

const NEXT_LABEL: Record<string, string> = {
  created: "分配",
  assigned: "开始处理",
  in_progress: "标记完成",
}

export default function WorkOrderTable({ workOrders, onUpdate }: Props) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm">
        <thead>
          <tr className="border-b border-primary/10 text-slate-400">
            <th className="py-3 px-4 text-left font-medium">创建时间</th>
            <th className="py-3 px-4 text-left font-medium">设备</th>
            <th className="py-3 px-4 text-left font-medium">故障编码</th>
            <th className="py-3 px-4 text-left font-medium">故障描述</th>
            <th className="py-3 px-4 text-left font-medium">优先级</th>
            <th className="py-3 px-4 text-left font-medium">状态</th>
            <th className="py-3 px-4 text-left font-medium">处理人</th>
            <th className="py-3 px-4 text-left font-medium">操作</th>
          </tr>
        </thead>
        <tbody>
          {workOrders.length === 0 && (
            <tr>
              <td colSpan={8} className="py-10 text-center text-slate-500">暂无工单数据</td>
            </tr>
          )}
          {workOrders.map((wo) => {
            const pr = priorityConfig[wo.priority]
            const st = statusConfig[wo.status]
            const nextStatus = STATUS_FLOW[wo.status]
            return (
              <tr key={wo.id} className="border-b border-primary/5 hover:bg-surfaceLight/50 transition-colors">
                <td className="py-3 px-4 text-slate-300">{new Date(wo.createdAt).toLocaleString("zh-CN")}</td>
                <td className="py-3 px-4 text-slate-200 font-medium">{wo.lampName}</td>
                <td className="py-3 px-4 text-slate-400 font-mono text-xs">{wo.faultCode}</td>
                <td className="py-3 px-4 text-slate-300 max-w-[200px] truncate">{wo.faultDescription}</td>
                <td className="py-3 px-4">
                  <span className={`px-2 py-0.5 rounded text-xs font-medium ${pr.cls}`}>{pr.label}</span>
                </td>
                <td className="py-3 px-4">
                  <span className={`px-2 py-0.5 rounded text-xs font-medium ${st.cls}`}>{st.label}</span>
                </td>
                <td className="py-3 px-4 text-slate-400">{wo.assignee ?? "—"}</td>
                <td className="py-3 px-4">
                  <div className="flex items-center gap-2">
                    {nextStatus && (
                      <button
                        onClick={() => {
                          const data: Partial<WorkOrder> = { status: nextStatus as WorkOrder["status"] }
                          if (nextStatus === "assigned" && !wo.assignee) data.assignee = "张师傅"
                          onUpdate(wo.id, data)
                        }}
                        className="text-xs text-primary hover:underline"
                      >
                        {NEXT_LABEL[wo.status]}
                      </button>
                    )}
                    {wo.status !== "cancelled" && wo.status !== "completed" && (
                      <button
                        onClick={() => onUpdate(wo.id, { status: "cancelled" })}
                        className="text-xs text-slate-500 hover:text-error"
                      >
                        取消
                      </button>
                    )}
                  </div>
                </td>
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}
