import { useState, useEffect } from "react"
import { Settings, Plus, ChevronDown, ChevronRight } from "lucide-react"
import { useStrategyStore } from "@/stores/useStrategyStore"
import StrategyTable from "@/components/strategy/StrategyTable"
import StrategyEditor from "@/components/strategy/StrategyEditor"
import StrategyLogs from "@/components/strategy/StrategyLogs"
import type { Strategy } from "@/types"

const GROUP_OPTIONS = [
  { id: "g1", name: "人民路-A组" },
  { id: "g2", name: "人民路-B组" },
  { id: "g3", name: "建设路-A组" },
  { id: "g4", name: "解放路-A组" },
  { id: "g5", name: "中山路-A组" },
]

export default function StrategyPage() {
  const { strategies, strategyLogs, loading, fetchStrategies, createStrategy, toggleStrategy, deleteStrategy, fetchStrategyLogs } = useStrategyStore()
  const [activeTab, setActiveTab] = useState<"light" | "time" | "schedule">("light")
  const [editorOpen, setEditorOpen] = useState(false)
  const [editingStrategy, setEditingStrategy] = useState<Strategy | null>(null)
  const [logsOpen, setLogsOpen] = useState(false)
  const [selectedStrategyId, setSelectedStrategyId] = useState<string | null>(null)

  useEffect(() => {
    fetchStrategies()
  }, [fetchStrategies])

  const handleToggle = (id: string) => {
    toggleStrategy(id)
  }

  const handleEdit = (strategy: Strategy) => {
    setEditingStrategy(strategy)
    setEditorOpen(true)
  }

  const handleDelete = (id: string) => {
    if (confirm("确定删除该策略？")) {
      deleteStrategy(id)
    }
  }

  const handleSave = (data: Omit<Strategy, "id" | "lastTriggered" | "createdAt" | "updatedAt">) => {
    createStrategy(data)
    setEditorOpen(false)
    setEditingStrategy(null)
  }

  const handleViewLogs = (strategyId: string) => {
    setSelectedStrategyId(strategyId)
    fetchStrategyLogs(strategyId)
    setLogsOpen(true)
  }

  const closeEditor = () => {
    setEditorOpen(false)
    setEditingStrategy(null)
  }

  return (
    <div className="p-6 animate-fade-in-up">
      <div className="mb-6 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Settings className="h-6 w-6 text-primary" />
          <h1 className="font-display text-2xl font-bold text-slate-100">策略管理</h1>
        </div>
        <button
          onClick={() => { setEditingStrategy(null); setEditorOpen(true) }}
          className="flex items-center gap-2 px-4 py-2 rounded-lg bg-primary text-background text-sm font-medium hover:bg-primary/90 transition-colors"
        >
          <Plus className="h-4 w-4" /> 新建策略
        </button>
      </div>

      <div className="flex gap-2 mb-4">
        {(["light", "time", "schedule"] as const).map((tab) => (
          <button
            key={tab}
            onClick={() => setActiveTab(tab)}
            className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
              activeTab === tab ? "bg-primary text-background" : "bg-surfaceLight text-slate-400 hover:text-slate-200"
            }`}
          >
            {tab === "light" ? "光控策略" : tab === "time" ? "时控策略" : "分时段调光"}
          </button>
        ))}
      </div>

      <div
        className="rounded-xl border border-primary/10 p-4 mb-4"
        style={{ backgroundColor: "rgba(15, 23, 42, 0.8)" }}
      >
        {loading ? (
          <div className="py-10 text-center text-slate-500">加载中...</div>
        ) : (
          <StrategyTable
            strategies={strategies}
            activeTab={activeTab}
            onToggle={handleToggle}
            onEdit={handleEdit}
            onDelete={handleDelete}
          />
        )}
      </div>

      <div
        className="rounded-xl border border-primary/10 overflow-hidden"
        style={{ backgroundColor: "rgba(15, 23, 42, 0.8)" }}
      >
        <button
          onClick={() => setLogsOpen(!logsOpen)}
          className="w-full flex items-center gap-2 px-4 py-3 text-sm text-slate-300 hover:text-primary transition-colors"
        >
          {logsOpen ? <ChevronDown className="h-4 w-4" /> : <ChevronRight className="h-4 w-4" />}
          执行记录
        </button>
        {logsOpen && (
          <div className="px-4 pb-4">
            <div className="flex gap-2 mb-3 flex-wrap">
              {strategies.filter((s) => s.type === activeTab).map((s) => (
                <button
                  key={s.id}
                  onClick={() => handleViewLogs(s.id)}
                  className={`px-3 py-1 rounded-lg text-xs font-medium transition-colors ${
                    selectedStrategyId === s.id ? "bg-primary/20 text-primary" : "bg-surfaceLight text-slate-400 hover:text-slate-200"
                  }`}
                >
                  {s.name}
                </button>
              ))}
            </div>
            <StrategyLogs logs={strategyLogs} />
          </div>
        )}
      </div>

      <StrategyEditor
        open={editorOpen}
        initial={editingStrategy}
        groupOptions={GROUP_OPTIONS}
        onSave={handleSave}
        onClose={closeEditor}
      />
    </div>
  )
}
