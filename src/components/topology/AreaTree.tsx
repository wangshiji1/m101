import { useState, useMemo } from "react"
import {
  ChevronRight,
  ChevronDown,
  Search,
  MapPin,
  Route,
  Layers,
  Lightbulb,
} from "lucide-react"
import type { Area, Lamp } from "@/types"

type StatusFilter = "all" | "online" | "offline" | "fault"

interface AreaTreeProps {
  areas: Area[]
  selectedLampId: string | null
  onSelectLamp: (lamp: Lamp) => void
}

const statusColors: Record<Lamp["status"], string> = {
  online: "#00E5A0",
  offline: "#64748B",
  fault: "#EF4444",
}

const filterButtons: { key: StatusFilter; label: string }[] = [
  { key: "all", label: "全部" },
  { key: "online", label: "在线" },
  { key: "offline", label: "离线" },
  { key: "fault", label: "故障" },
]

function filterLamps(lamps: Lamp[], status: StatusFilter, search: string) {
  return lamps.filter((l) => {
    const matchStatus = status === "all" || l.status === status
    const matchSearch =
      !search ||
      l.name.toLowerCase().includes(search.toLowerCase()) ||
      l.code.toLowerCase().includes(search.toLowerCase())
    return matchStatus && matchSearch
  })
}

export default function AreaTree({ areas, selectedLampId, onSelectLamp }: AreaTreeProps) {
  const [expanded, setExpanded] = useState<Set<string>>(new Set())
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all")
  const [search, setSearch] = useState("")

  const toggle = (id: string) => {
    setExpanded((prev) => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }

  const filteredAreas = useMemo(() => {
    return areas.map((area) => ({
      ...area,
      roads: area.roads.map((road) => ({
        ...road,
        groups: road.groups.map((group) => ({
          ...group,
          lamps: filterLamps(group.lamps, statusFilter, search),
        })).filter((g) => g.lamps.length > 0),
      })).filter((r) => r.groups.length > 0),
    })).filter((a) => a.roads.length > 0)
  }, [areas, statusFilter, search])

  return (
    <div className="flex h-full flex-col" style={{ backgroundColor: "rgba(15, 23, 42, 0.95)" }}>
      <div className="border-b p-3" style={{ borderColor: "rgba(0, 229, 160, 0.1)" }}>
        <div className="relative mb-3">
          <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-slate-500" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="搜索灯具名称/编码"
            className="w-full rounded-lg border bg-surfaceLight py-2 pl-9 pr-3 text-sm text-slate-200 outline-none placeholder:text-slate-500 focus:border-primary/40"
            style={{ borderColor: "rgba(0, 229, 160, 0.1)" }}
          />
        </div>
        <div className="flex gap-1.5">
          {filterButtons.map(({ key, label }) => (
            <button
              key={key}
              onClick={() => setStatusFilter(key)}
              className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors ${
                statusFilter === key
                  ? "bg-primary/20 text-primary"
                  : "text-slate-400 hover:bg-surfaceLight hover:text-slate-200"
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-2">
        {filteredAreas.map((area) => (
          <div key={area.id} className="mb-1">
            <button
              onClick={() => toggle(area.id)}
              className="flex w-full items-center gap-1.5 rounded-md px-2 py-1.5 text-sm text-slate-200 hover:bg-surfaceLight transition-colors"
            >
              {expanded.has(area.id) ? (
                <ChevronDown className="h-3.5 w-3.5 shrink-0 text-slate-500" />
              ) : (
                <ChevronRight className="h-3.5 w-3.5 shrink-0 text-slate-500" />
              )}
              <MapPin className="h-3.5 w-3.5 shrink-0 text-primary/70" />
              <span className="truncate font-medium">{area.name}</span>
            </button>

            {expanded.has(area.id) && area.roads.map((road) => (
              <div key={road.id} className="ml-3">
                <button
                  onClick={() => toggle(road.id)}
                  className="flex w-full items-center gap-1.5 rounded-md px-2 py-1.5 text-sm text-slate-300 hover:bg-surfaceLight transition-colors"
                >
                  {expanded.has(road.id) ? (
                    <ChevronDown className="h-3.5 w-3.5 shrink-0 text-slate-500" />
                  ) : (
                    <ChevronRight className="h-3.5 w-3.5 shrink-0 text-slate-500" />
                  )}
                  <Route className="h-3.5 w-3.5 shrink-0 text-info/70" />
                  <span className="truncate">{road.name}</span>
                </button>

                {expanded.has(road.id) && road.groups.map((group) => (
                  <div key={group.id} className="ml-3">
                    <button
                      onClick={() => toggle(group.id)}
                      className="flex w-full items-center gap-1.5 rounded-md px-2 py-1.5 text-sm text-slate-400 hover:bg-surfaceLight transition-colors"
                    >
                      {expanded.has(group.id) ? (
                        <ChevronDown className="h-3 w-3 shrink-0 text-slate-500" />
                      ) : (
                        <ChevronRight className="h-3 w-3 shrink-0 text-slate-500" />
                      )}
                      <Layers className="h-3 w-3 shrink-0 text-warning/70" />
                      <span className="truncate">{group.name}</span>
                    </button>

                    {expanded.has(group.id) && group.lamps.map((lamp) => (
                      <button
                        key={lamp.id}
                        onClick={() => onSelectLamp(lamp)}
                        className={`flex w-full items-center gap-2 rounded-md ml-3 px-2 py-1.5 text-sm transition-colors ${
                          selectedLampId === lamp.id
                            ? "bg-primary/15 text-primary"
                            : "text-slate-400 hover:bg-surfaceLight hover:text-slate-200"
                        }`}
                      >
                        <span
                          className="h-2 w-2 shrink-0 rounded-full"
                          style={{ backgroundColor: statusColors[lamp.status] }}
                        />
                        <Lightbulb className="h-3 w-3 shrink-0" />
                        <span className="truncate">{lamp.name}</span>
                      </button>
                    ))}
                  </div>
                ))}
              </div>
            ))}
          </div>
        ))}

        {filteredAreas.length === 0 && (
          <p className="py-8 text-center text-sm text-slate-500">无匹配设备</p>
        )}
      </div>
    </div>
  )
}
