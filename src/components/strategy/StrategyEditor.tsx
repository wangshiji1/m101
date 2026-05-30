import { useState } from "react"
import { X } from "lucide-react"
import type { Strategy, LightCondition, TimeCondition, ScheduleCondition, TimeSegment, StrategyAction } from "@/types"

interface Props {
  open: boolean
  initial?: Strategy | null
  groupOptions: { id: string; name: string }[]
  onSave: (data: Omit<Strategy, "id" | "lastTriggered" | "createdAt" | "updatedAt">) => void
  onClose: () => void
}

const WEEKDAYS = [
  { label: "一", value: 1 },
  { label: "二", value: 2 },
  { label: "三", value: 3 },
  { label: "四", value: 4 },
  { label: "五", value: 5 },
  { label: "六", value: 6 },
  { label: "日", value: 0 },
]

export default function StrategyEditor({ open, initial, groupOptions, onSave, onClose }: Props) {
  const [name, setName] = useState(initial?.name ?? "")
  const [type, setType] = useState<"light" | "time" | "schedule">(initial?.type ?? "light")
  const [threshold, setThreshold] = useState(
    initial?.conditions.type === "light" ? initial.conditions.brightnessThreshold : 50
  )
  const [operator, setOperator] = useState<"gt" | "lt">(
    initial?.conditions.type === "light" ? initial.conditions.operator : "lt"
  )
  const [filterWindow, setFilterWindow] = useState(
    initial?.conditions.type === "light" ? (initial.conditions.filterWindow ?? 5) : 5
  )
  const [durationThreshold, setDurationThreshold] = useState(
    initial?.conditions.type === "light" ? (initial.conditions.durationThreshold ?? 3) : 3
  )
  const [cooldown, setCooldown] = useState(
    initial?.conditions.type === "light" ? (initial.conditions.cooldown ?? 60) : 60
  )
  const [startTime, setStartTime] = useState(
    initial?.conditions.type === "time" ? initial.conditions.startTime : "18:00"
  )
  const [endTime, setEndTime] = useState(
    initial?.conditions.type === "time" ? initial.conditions.endTime : "06:00"
  )
  const [weekdays, setWeekdays] = useState<number[]>(
    initial?.conditions.type === "time" ? initial.conditions.weekdays : (initial?.conditions.type === "schedule" ? initial.conditions.weekdays : [1, 2, 3, 4, 5])
  )
  const [segments, setSegments] = useState<TimeSegment[]>(
    initial?.conditions.type === "schedule" ? initial.conditions.segments : [
      { startTime: "18:00", endTime: "21:00", brightness: 100 },
      { startTime: "21:00", endTime: "23:00", brightness: 70 },
      { startTime: "23:00", endTime: "03:00", brightness: 40 },
      { startTime: "03:00", endTime: "06:00", brightness: 30 },
    ]
  )
  const [scheduleWeekdays, setScheduleWeekdays] = useState<number[]>(
    initial?.conditions.type === "schedule" ? initial.conditions.weekdays : [0, 1, 2, 3, 4, 5, 6]
  )
  const [action, setAction] = useState<"on" | "off" | "dim">(initial?.actions[0]?.action ?? "dim")
  const [brightness, setBrightness] = useState(initial?.actions[0]?.brightness ?? 80)
  const [groupIds, setGroupIds] = useState<string[]>(initial?.targetGroupIds ?? [])
  const [priority, setPriority] = useState(initial?.priority ?? 50)

  if (!open) return null

  const handleSave = () => {
    let conditions: LightCondition | TimeCondition | ScheduleCondition
    if (type === "light") {
      conditions = { type: "light", brightnessThreshold: threshold, operator, filterWindow, durationThreshold, cooldown }
    } else if (type === "schedule") {
      conditions = { type: "schedule", weekdays: scheduleWeekdays, segments }
    } else {
      conditions = { type: "time", startTime, endTime, weekdays }
    }

    const actions: StrategyAction[] = [
      { action, ...(action === "dim" ? { brightness } : {}) },
    ]

    onSave({
      name,
      type,
      enabled: initial?.enabled ?? true,
      priority,
      conditions,
      actions,
      targetGroupIds: groupIds,
    })
  }

  const toggleWeekday = (v: number) => {
    setWeekdays((prev) => (prev.includes(v) ? prev.filter((d) => d !== v) : [...prev, v]))
  }

  const toggleScheduleWeekday = (v: number) => {
    setScheduleWeekdays((prev) => (prev.includes(v) ? prev.filter((d) => d !== v) : [...prev, v]))
  }

  const toggleGroup = (id: string) => {
    setGroupIds((prev) => (prev.includes(id) ? prev.filter((g) => g !== id) : [...prev, id]))
  }

  const addSegment = () => {
    setSegments((prev) => [...prev, { startTime: "06:00", endTime: "08:00", brightness: 60 }])
  }

  const removeSegment = (idx: number) => {
    setSegments((prev) => prev.filter((_, i) => i !== idx))
  }

  const updateSegment = (idx: number, field: keyof TimeSegment, value: string | number) => {
    setSegments((prev) => prev.map((s, i) => (i === idx ? { ...s, [field]: value } : s)))
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm" onClick={onClose}>
      <div
        className="w-full max-w-lg rounded-xl border border-primary/10 p-6 animate-fade-in-up"
        style={{ backgroundColor: "rgba(15, 23, 42, 0.95)" }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between mb-5">
          <h2 className="font-display text-lg font-bold text-slate-100">{initial ? "编辑策略" : "新建策略"}</h2>
          <button onClick={onClose} className="p-1 rounded hover:bg-surfaceLight text-slate-400 hover:text-slate-200">
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="space-y-4 max-h-[65vh] overflow-y-auto pr-1">
          <div>
            <label className="block text-sm text-slate-400 mb-1">策略名称</label>
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full rounded-lg bg-surfaceLight border border-primary/10 px-3 py-2 text-slate-200 text-sm focus:outline-none focus:border-primary"
            />
          </div>

          <div>
            <label className="block text-sm text-slate-400 mb-1">策略类型</label>
            <div className="flex gap-4">
              {(["light", "time", "schedule"] as const).map((t) => (
                <label key={t} className="flex items-center gap-2 cursor-pointer text-sm text-slate-300">
                  <input type="radio" checked={type === t} onChange={() => setType(t)} className="accent-primary" />
                  {t === "light" ? "光控" : t === "time" ? "时控" : "分时段调光"}
                </label>
              ))}
            </div>
          </div>

          {type === "light" ? (
            <div className="space-y-4">
              <div>
                <label className="block text-sm text-slate-400 mb-1">操作符</label>
                <select
                  value={operator}
                  onChange={(e) => setOperator(e.target.value as "gt" | "lt")}
                  className="w-full rounded-lg bg-surfaceLight border border-primary/10 px-3 py-2 text-slate-200 text-sm focus:outline-none focus:border-primary"
                >
                  <option value="gt">高于</option>
                  <option value="lt">低于</option>
                </select>
              </div>
              <div>
                <label className="block text-sm text-slate-400 mb-1">亮度阈值: {threshold} lux</label>
                <input
                  type="range" min={0} max={100} value={threshold}
                  onChange={(e) => setThreshold(Number(e.target.value))}
                  className="w-full accent-primary"
                />
              </div>
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs text-slate-400 mb-1">滤波窗口</label>
                  <input
                    type="number" min={1} max={20} value={filterWindow}
                    onChange={(e) => setFilterWindow(Math.min(20, Math.max(1, Number(e.target.value))))}
                    className="w-full rounded-lg bg-surfaceLight border border-primary/10 px-3 py-1.5 text-slate-200 text-sm focus:outline-none focus:border-primary"
                  />
                  <p className="text-[10px] text-slate-500 mt-1">采样点数</p>
                </div>
                <div>
                  <label className="block text-xs text-slate-400 mb-1">持续次数</label>
                  <input
                    type="number" min={1} max={10} value={durationThreshold}
                    onChange={(e) => setDurationThreshold(Math.min(10, Math.max(1, Number(e.target.value))))}
                    className="w-full rounded-lg bg-surfaceLight border border-primary/10 px-3 py-1.5 text-slate-200 text-sm focus:outline-none focus:border-primary"
                  />
                  <p className="text-[10px] text-slate-500 mt-1">连续满足次数</p>
                </div>
                <div>
                  <label className="block text-xs text-slate-400 mb-1">冷却时间</label>
                  <input
                    type="number" min={10} max={3600} value={cooldown}
                    onChange={(e) => setCooldown(Math.min(3600, Math.max(10, Number(e.target.value))))}
                    className="w-full rounded-lg bg-surfaceLight border border-primary/10 px-3 py-1.5 text-slate-200 text-sm focus:outline-none focus:border-primary"
                  />
                  <p className="text-[10px] text-slate-500 mt-1">秒</p>
                </div>
              </div>
              <p className="text-[10px] text-slate-500 bg-surfaceLight/50 p-2 rounded">
                防误触说明：系统将对最近 {filterWindow} 个亮度采样取平均值，连续 {durationThreshold} 次满足条件才触发，触发后 {cooldown} 秒内不重复执行。
              </p>
            </div>
          ) : type === "time" ? (
            <div className="space-y-3">
              <div className="flex gap-3">
                <div className="flex-1">
                  <label className="block text-sm text-slate-400 mb-1">开始时间</label>
                  <input
                    type="time" value={startTime} onChange={(e) => setStartTime(e.target.value)}
                    className="w-full rounded-lg bg-surfaceLight border border-primary/10 px-3 py-2 text-slate-200 text-sm focus:outline-none focus:border-primary"
                  />
                </div>
                <div className="flex-1">
                  <label className="block text-sm text-slate-400 mb-1">结束时间</label>
                  <input
                    type="time" value={endTime} onChange={(e) => setEndTime(e.target.value)}
                    className="w-full rounded-lg bg-surfaceLight border border-primary/10 px-3 py-2 text-slate-200 text-sm focus:outline-none focus:border-primary"
                  />
                </div>
              </div>
              <div>
                <label className="block text-sm text-slate-400 mb-1">适用星期</label>
                <div className="flex gap-2">
                  {WEEKDAYS.map((d) => (
                    <button
                      key={d.value}
                      onClick={() => toggleWeekday(d.value)}
                      className={`w-9 h-9 rounded-lg text-sm font-medium transition-colors ${
                        weekdays.includes(d.value) ? "bg-primary text-background" : "bg-surfaceLight text-slate-400"
                      }`}
                    >
                      {d.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          ) : (
            <div className="space-y-3">
              <div>
                <label className="block text-sm text-slate-400 mb-1">适用星期</label>
                <div className="flex gap-2">
                  {WEEKDAYS.map((d) => (
                    <button
                      key={d.value}
                      onClick={() => toggleScheduleWeekday(d.value)}
                      className={`w-9 h-9 rounded-lg text-sm font-medium transition-colors ${
                        scheduleWeekdays.includes(d.value) ? "bg-primary text-background" : "bg-surfaceLight text-slate-400"
                      }`}
                    >
                      {d.label}
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <div className="flex items-center justify-between mb-2">
                  <label className="text-sm text-slate-400">时段配置</label>
                  <button onClick={addSegment} className="text-xs text-primary hover:underline">+ 添加时段</button>
                </div>
                <div className="space-y-2">
                  {segments.map((seg, idx) => (
                    <div key={idx} className="flex items-center gap-2 bg-surfaceLight/50 p-2 rounded-lg">
                      <input
                        type="time" value={seg.startTime}
                        onChange={(e) => updateSegment(idx, "startTime", e.target.value)}
                        className="rounded bg-surfaceLight border border-primary/10 px-2 py-1 text-slate-200 text-xs focus:outline-none focus:border-primary"
                      />
                      <span className="text-slate-500 text-xs">—</span>
                      <input
                        type="time" value={seg.endTime}
                        onChange={(e) => updateSegment(idx, "endTime", e.target.value)}
                        className="rounded bg-surfaceLight border border-primary/10 px-2 py-1 text-slate-200 text-xs focus:outline-none focus:border-primary"
                      />
                      <div className="flex items-center gap-1 flex-1">
                        <input
                          type="range" min={0} max={100} value={seg.brightness}
                          onChange={(e) => updateSegment(idx, "brightness", Number(e.target.value))}
                          className="flex-1 accent-primary h-1"
                        />
                        <span className="text-xs text-slate-300 w-10 text-right">{seg.brightness}%</span>
                      </div>
                      {segments.length > 1 && (
                        <button onClick={() => removeSegment(idx)} className="text-slate-500 hover:text-error transition-colors text-xs">✕</button>
                      )}
                    </div>
                  ))}
                </div>
                <p className="text-[10px] text-slate-500 mt-2 bg-surfaceLight/50 p-2 rounded">
                  按时段自动调节亮度：晚间高亮度保障安全，深夜低亮度降低能耗，预计节能 30%-50%。
                </p>
              </div>
            </div>
          )}

          <div>
            <label className="block text-sm text-slate-400 mb-1">执行动作</label>
            <select
              value={action}
              onChange={(e) => setAction(e.target.value as "on" | "off" | "dim")}
              className="w-full rounded-lg bg-surfaceLight border border-primary/10 px-3 py-2 text-slate-200 text-sm focus:outline-none focus:border-primary"
            >
              <option value="on">开灯</option>
              <option value="off">关灯</option>
              <option value="dim">调光</option>
            </select>
          </div>

          {action === "dim" && (
            <div>
              <label className="block text-sm text-slate-400 mb-1">调光亮度: {brightness}%</label>
              <input
                type="range" min={0} max={100} value={brightness}
                onChange={(e) => setBrightness(Number(e.target.value))}
                className="w-full accent-primary"
              />
            </div>
          )}

          <div>
            <label className="block text-sm text-slate-400 mb-1">关联设备分组</label>
            <div className="flex flex-wrap gap-2">
              {groupOptions.map((g) => (
                <button
                  key={g.id}
                  onClick={() => toggleGroup(g.id)}
                  className={`px-3 py-1 rounded-lg text-xs font-medium transition-colors ${
                    groupIds.includes(g.id) ? "bg-primary/20 text-primary border border-primary/30" : "bg-surfaceLight text-slate-400 border border-primary/10"
                  }`}
                >
                  {g.name}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-sm text-slate-400 mb-1">优先级 (0-100)</label>
            <input
              type="number" min={0} max={100} value={priority}
              onChange={(e) => setPriority(Math.min(100, Math.max(0, Number(e.target.value))))}
              className="w-full rounded-lg bg-surfaceLight border border-primary/10 px-3 py-2 text-slate-200 text-sm focus:outline-none focus:border-primary"
            />
          </div>
        </div>

        <div className="flex justify-end gap-3 mt-5 pt-4 border-t border-primary/10">
          <button onClick={onClose} className="px-4 py-2 rounded-lg bg-surfaceLight text-slate-300 text-sm hover:bg-slate-600 transition-colors">
            取消
          </button>
          <button onClick={handleSave} className="px-4 py-2 rounded-lg bg-primary text-background text-sm font-medium hover:bg-primary/90 transition-colors">
            保存
          </button>
        </div>
      </div>
    </div>
  )
}
