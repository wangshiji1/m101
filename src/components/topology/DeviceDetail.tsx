import { useNavigate } from "react-router-dom"
import {
  X,
  Sun,
  Zap,
  Activity,
  Eye,
  AlertTriangle,
  Send,
} from "lucide-react"
import type { Area, Lamp } from "@/types"

interface DeviceDetailProps {
  lamp: Lamp
  areas: Area[]
  onClose: () => void
}

const statusConfig: Record<Lamp["status"], { label: string; color: string; bg: string }> = {
  online: { label: "在线", color: "#00E5A0", bg: "rgba(0,229,160,0.12)" },
  offline: { label: "离线", color: "#64748B", bg: "rgba(100,116,139,0.12)" },
  fault: { label: "故障", color: "#EF4444", bg: "rgba(239,68,68,0.12)" },
}

function getPath(areas: Area[], lamp: Lamp): string {
  for (const area of areas) {
    for (const road of area.roads) {
      for (const group of road.groups) {
        if (group.id === lamp.groupId) {
          return `${area.name} / ${road.name} / ${group.name}`
        }
      }
    }
  }
  return ""
}

function GaugeCard({ icon: Icon, label, value, unit, color }: {
  icon: React.ElementType
  label: string
  value: number | string
  unit: string
  color: string
}) {
  return (
    <div
      className="rounded-lg border p-3"
      style={{
        backgroundColor: "rgba(15,23,42,0.6)",
        borderColor: "rgba(0,229,160,0.08)",
      }}
    >
      <div className="mb-1.5 flex items-center gap-1.5">
        <Icon className="h-3.5 w-3.5" style={{ color }} />
        <span className="text-xs text-slate-400">{label}</span>
      </div>
      <div className="flex items-baseline gap-1">
        <span className="text-lg font-semibold text-slate-100">{value}</span>
        <span className="text-xs text-slate-500">{unit}</span>
      </div>
    </div>
  )
}

export default function DeviceDetail({ lamp, areas, onClose }: DeviceDetailProps) {
  const navigate = useNavigate()
  const cfg = statusConfig[lamp.status]
  const path = getPath(areas, lamp)

  return (
    <div
      className="flex h-full flex-col animate-slide-in-right"
      style={{
        backgroundColor: "rgba(15, 23, 42, 0.95)",
        borderLeft: "1px solid rgba(0, 229, 160, 0.1)",
      }}
    >
      <div
        className="flex items-center justify-between border-b px-4 py-3"
        style={{ borderColor: "rgba(0, 229, 160, 0.1)" }}
      >
        <h3 className="text-sm font-semibold text-slate-100">设备详情</h3>
        <button
          onClick={onClose}
          className="rounded-md p-1 text-slate-400 hover:bg-surfaceLight hover:text-slate-200 transition-colors"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        <div>
          <div className="flex items-center gap-2 mb-2 flex-wrap">
            <span className="text-base font-semibold text-slate-100">{lamp.name}</span>
            <span
              className="rounded-full px-2 py-0.5 text-xs font-medium"
              style={{ color: cfg.color, backgroundColor: cfg.bg }}
            >
              {cfg.label}
            </span>
            {lamp.isLegacy && (
              <span className="rounded-full px-2 py-0.5 text-xs font-medium bg-warning/10 text-warning border border-warning/20 flex items-center gap-1">
                <AlertTriangle className="h-3 w-3" />
                老旧设备
              </span>
            )}
          </div>
          <p className="text-xs text-slate-500">编码: {lamp.code}</p>
          {path && <p className="text-xs text-slate-500 mt-0.5">{path}</p>}
          {lamp.isLegacy && (
            <p className="text-xs text-warning/80 mt-2 bg-warning/5 rounded px-2 py-1">
              该设备为老旧设备，远程控制时将自动启用最多 3 次重试机制
            </p>
          )}
        </div>

        <div
          className="border-t"
          style={{ borderColor: "rgba(0, 229, 160, 0.08)" }}
        />

        <div>
          <h4 className="mb-2 text-xs font-medium text-slate-400">实时数据</h4>
          <div className="grid grid-cols-2 gap-2">
            <GaugeCard
              icon={Sun}
              label="亮度"
              value={lamp.brightness}
              unit="%"
              color="#F59E0B"
            />
            <GaugeCard
              icon={Zap}
              label="电流"
              value={lamp.current}
              unit="A"
              color="#3B82F6"
            />
            <GaugeCard
              icon={Activity}
              label="电压"
              value={lamp.voltage}
              unit="V"
              color="#00E5A0"
            />
            <GaugeCard
              icon={Eye}
              label="环境亮度"
              value={lamp.envBrightness}
              unit="lux"
              color="#8B5CF6"
            />
          </div>
        </div>

        {lamp.status === "fault" && lamp.faultCode && (
          <>
            <div style={{ borderColor: "rgba(0, 229, 160, 0.08)" }} className="border-t" />
            <div
              className="rounded-lg border p-3"
              style={{
                backgroundColor: "rgba(239,68,68,0.06)",
                borderColor: "rgba(239,68,68,0.15)",
              }}
            >
              <div className="mb-1 flex items-center gap-1.5">
                <AlertTriangle className="h-3.5 w-3.5 text-error" />
                <span className="text-xs font-medium text-error">故障信息</span>
              </div>
              <p className="text-xs text-slate-300">故障码: {lamp.faultCode}</p>
            </div>
          </>
        )}

        <div style={{ borderColor: "rgba(0, 229, 160, 0.08)" }} className="border-t" />

        <p className="text-xs text-slate-500">
          最后心跳: {new Date(lamp.lastHeartbeat).toLocaleString("zh-CN")}
        </p>
      </div>

      <div
        className="border-t p-4"
        style={{ borderColor: "rgba(0, 229, 160, 0.1)" }}
      >
        <button
          onClick={() => navigate(`/control?lampId=${lamp.id}`)}
          className="flex w-full items-center justify-center gap-2 rounded-lg bg-primary/15 py-2.5 text-sm font-medium text-primary transition-colors hover:bg-primary/25"
        >
          <Send className="h-4 w-4" />
          远程控制
        </button>
      </div>
    </div>
  )
}
