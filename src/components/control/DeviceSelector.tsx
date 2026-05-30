import { useState, useEffect, useCallback, useRef } from "react"
import { ChevronDown, Check, Filter, Loader2 } from "lucide-react"
import { api } from "@/services/api"
import type { Lamp, Area, PaginatedResponse } from "@/types"

type GroupMode = "all" | "area" | "road" | "group"
type StatusFilter = "all" | "online" | "offline" | "fault"

interface DeviceSelectorProps {
  selectedIds: string[]
  onSelectionChange: (ids: string[]) => void
  onLampsChange: (lamps: Lamp[]) => void
  onTotalChange?: (total: number) => void
}

const PAGE_SIZE = 30

export default function DeviceSelector({ selectedIds, onSelectionChange, onLampsChange, onTotalChange }: DeviceSelectorProps) {
  const [groupMode, setGroupMode] = useState<GroupMode>("all")
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all")
  const [areas, setAreas] = useState<Area[]>([])
  const [lamps, setLamps] = useState<Lamp[]>([])
  const [selectedGroupId, setSelectedGroupId] = useState("")
  const [dropdownOpen, setDropdownOpen] = useState(false)
  const [currentPage, setCurrentPage] = useState(0)
  const [totalPages, setTotalPages] = useState(1)
  const [totalItems, setTotalItems] = useState(0)
  const [loading, setLoading] = useState(false)
  const [hasMore, setHasMore] = useState(true)
  const listRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    api.getAreas().then(setAreas).catch(() => {})
  }, [])

  const fetchLamps = useCallback(async (page: number = 0, append: boolean = false) => {
    setLoading(true)
    const params: Record<string, any> = { page, pageSize: PAGE_SIZE }
    if (selectedGroupId) {
      if (groupMode === "area") params.areaId = selectedGroupId
      else if (groupMode === "road") params.roadId = selectedGroupId
      else if (groupMode === "group") params.groupId = selectedGroupId
    }
    if (statusFilter !== "all") params.status = statusFilter
    try {
      const data: PaginatedResponse<Lamp> = await api.getLamps(params)
      const newLamps = append ? [...lamps, ...data.items] : data.items
      setLamps(newLamps)
      onLampsChange(newLamps)
      setCurrentPage(data.page)
      setTotalPages(data.totalPages)
      setTotalItems(data.total)
      setHasMore(data.page < data.totalPages - 1)
      onTotalChange?.(data.total)
    } catch {
      if (!append) {
        setLamps([])
        onLampsChange([])
      }
    } finally {
      setLoading(false)
    }
  }, [groupMode, selectedGroupId, statusFilter, lamps, onLampsChange, onTotalChange])

  useEffect(() => {
    setLamps([])
    setCurrentPage(0)
    setHasMore(true)
    fetchLamps(0, false)
  }, [groupMode, selectedGroupId, statusFilter])

  const handleScroll = useCallback(() => {
    if (!listRef.current || loading || !hasMore) return
    const { scrollTop, scrollHeight, clientHeight } = listRef.current
    if (scrollTop + clientHeight >= scrollHeight - 100) {
      fetchLamps(currentPage + 1, true)
    }
  }, [loading, hasMore, currentPage, fetchLamps])

  useEffect(() => {
    setSelectedGroupId("")
  }, [groupMode])

  const groupOptions = (() => {
    if (groupMode === "all") return []
    if (groupMode === "area") return areas.map((a) => ({ id: a.id, name: a.name }))
    if (groupMode === "road") return areas.flatMap((a) => a.roads.map((r) => ({ id: r.id, name: r.name })))
    return areas.flatMap((a) => a.roads.flatMap((r) => r.groups.map((g) => ({ id: g.id, name: g.name }))))
  })()

  const selectAll = () => {
    if (totalItems > 200) {
      if (confirm(`确定要选择全部 ${totalItems} 个设备吗？`)) {
        onSelectionChange(lamps.map((l) => l.id))
      }
    } else {
      onSelectionChange(lamps.map((l) => l.id))
    }
  }
  const clearAll = () => onSelectionChange([])

  const toggleLamp = (id: string) => {
    onSelectionChange(
      selectedIds.includes(id) ? selectedIds.filter((i) => i !== id) : [...selectedIds, id]
    )
  }

  const groupModeLabels: Record<GroupMode, string> = { all: "全部", area: "按区域", road: "按道路", group: "按分组" }
  const statusLabels: Record<StatusFilter, string> = { all: "全部", online: "在线", offline: "离线", fault: "故障" }

  return (
    <div
      className="rounded-xl border p-4"
      style={{ backgroundColor: "rgba(15, 23, 42, 0.8)", borderColor: "rgba(0, 229, 160, 0.1)" }}
    >
      <div className="flex items-center gap-3 mb-4">
        <Filter className="h-4 w-4 text-primary" />
        <span className="text-sm font-medium text-slate-200">设备筛选</span>
        <span className="ml-auto text-xs text-slate-400">
          已选 <span className="text-primary font-semibold">{selectedIds.length}</span> / {totalItems}
        </span>
      </div>

      <div className="flex items-center gap-2 mb-3">
        <div className="flex gap-1">
          {(Object.keys(groupModeLabels) as GroupMode[]).map((mode) => (
            <button
              key={mode}
              onClick={() => setGroupMode(mode)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                groupMode === mode
                  ? "bg-primary/15 text-primary border border-primary/30"
                  : "bg-surfaceLight/50 text-slate-400 border border-transparent hover:text-slate-200"
              }`}
            >
              {groupModeLabels[mode]}
            </button>
          ))}
        </div>

        {groupMode !== "all" && (
          <div className="relative">
            <button
              onClick={() => setDropdownOpen(!dropdownOpen)}
              className="flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs bg-surfaceLight/50 text-slate-300 border border-slate-600/30 hover:border-primary/30 transition-colors"
            >
              {selectedGroupId
                ? groupOptions.find((o) => o.id === selectedGroupId)?.name ?? "请选择"
                : "请选择"}
              <ChevronDown className="h-3 w-3" />
            </button>
            {dropdownOpen && (
              <div
                className="absolute top-full left-0 mt-1 w-40 max-h-48 overflow-y-auto rounded-lg border z-10 py-1"
                style={{ backgroundColor: "#1E293B", borderColor: "rgba(0, 229, 160, 0.1)" }}
              >
                {groupOptions.map((opt) => (
                  <button
                    key={opt.id}
                    onClick={() => { setSelectedGroupId(opt.id); setDropdownOpen(false) }}
                    className={`w-full text-left px-3 py-1.5 text-xs hover:bg-primary/10 transition-colors ${
                      selectedGroupId === opt.id ? "text-primary" : "text-slate-300"
                    }`}
                  >
                    {opt.name}
                  </button>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      <div className="flex items-center gap-2 mb-3">
        <span className="text-xs text-slate-400">状态:</span>
        {(Object.keys(statusLabels) as StatusFilter[]).map((s) => (
          <button
            key={s}
            onClick={() => setStatusFilter(s)}
            className={`px-2 py-0.5 rounded text-xs transition-colors ${
              statusFilter === s
                ? "bg-primary/15 text-primary"
                : "text-slate-400 hover:text-slate-200"
            }`}
          >
            {statusLabels[s]}
          </button>
        ))}
      </div>

      <div className="flex gap-2 mb-3">
        <button
          onClick={selectAll}
          className="px-3 py-1 rounded-lg text-xs bg-primary/10 text-primary hover:bg-primary/20 transition-colors"
        >
          全选
        </button>
        <button
          onClick={clearAll}
          className="px-3 py-1 rounded-lg text-xs bg-surfaceLight/50 text-slate-400 hover:text-slate-200 transition-colors"
        >
          取消全选
        </button>
      </div>

      <div
        ref={listRef}
        onScroll={handleScroll}
        className="max-h-64 overflow-y-auto space-y-1"
      >
        {lamps.map((lamp) => (
          <label
            key={lamp.id}
            className="flex items-center gap-2 px-2 py-1.5 rounded-lg hover:bg-surfaceLight/30 cursor-pointer transition-colors"
          >
            <div
              className={`w-4 h-4 rounded border flex items-center justify-center transition-colors ${
                selectedIds.includes(lamp.id)
                  ? "bg-primary border-primary"
                  : "border-slate-500"
              }`}
            >
              {selectedIds.includes(lamp.id) && <Check className="h-3 w-3 text-background" />}
            </div>
            <input
              type="checkbox"
              checked={selectedIds.includes(lamp.id)}
              onChange={() => toggleLamp(lamp.id)}
              className="hidden"
            />
            <span className="text-xs text-slate-300 flex-1">{lamp.name}</span>
            <span className="text-xs text-slate-500">{lamp.code}</span>
            <span
              className={`w-1.5 h-1.5 rounded-full ${
                lamp.status === "online"
                  ? "bg-primary"
                  : lamp.status === "offline"
                  ? "bg-slate-500"
                  : "bg-error"
              }`}
            />
          </label>
        ))}
        {lamps.length === 0 && !loading && (
          <p className="text-xs text-slate-500 text-center py-4">暂无设备</p>
        )}
        {loading && (
          <div className="flex items-center justify-center py-3 gap-2">
            <Loader2 className="h-4 w-4 text-primary animate-spin" />
            <span className="text-xs text-slate-400">加载中...</span>
          </div>
        )}
        {!loading && hasMore && (
          <p className="text-[10px] text-slate-500 text-center py-2">滚动加载更多</p>
        )}
        {!hasMore && lamps.length > 0 && (
          <p className="text-[10px] text-slate-500 text-center py-2">已加载全部 {totalItems} 个设备</p>
        )}
      </div>
    </div>
  )
}
