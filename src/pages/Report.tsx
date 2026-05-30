import { useState } from "react"
import { BarChart3 } from "lucide-react"
import EnergyReport from "@/components/report/EnergyReport"
import OperationReport from "@/components/report/OperationReport"
import HealthReport from "@/components/report/HealthReport"
import FaultReport from "@/components/report/FaultReport"

type Tab = "energy" | "operation" | "health" | "fault"

const tabs: { key: Tab; label: string }[] = [
  { key: "energy", label: "能耗报表" },
  { key: "operation", label: "运行统计" },
  { key: "health", label: "设备健康度" },
  { key: "fault", label: "故障统计" },
]

export default function ReportPage() {
  const [activeTab, setActiveTab] = useState<Tab>("energy")

  return (
    <div className="p-6 animate-fade-in-up">
      <div className="mb-6 flex items-center gap-3">
        <BarChart3 className="h-6 w-6 text-info" />
        <h1 className="font-display text-2xl font-bold text-slate-100">数据报表</h1>
      </div>

      <div className="flex gap-2 mb-6">
        {tabs.map(({ key, label }) => (
          <button
            key={key}
            onClick={() => setActiveTab(key)}
            className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
              activeTab === key ? "bg-primary text-background" : "bg-surfaceLight text-slate-400 hover:text-slate-200"
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {activeTab === "energy" && <EnergyReport />}
      {activeTab === "operation" && <OperationReport />}
      {activeTab === "health" && <HealthReport />}
      {activeTab === "fault" && <FaultReport />}
    </div>
  )
}
