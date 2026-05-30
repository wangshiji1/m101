import { useEffect, useState, useCallback } from "react"
import { LayoutDashboard, Lightbulb, Wifi, AlertTriangle, Zap } from "lucide-react"
import { api } from "@/services/api"
import type { DashboardOverview } from "@/types"
import StatCard from "@/components/dashboard/StatCard"
import EnergyChart from "@/components/dashboard/EnergyChart"
import AlertList from "@/components/dashboard/AlertList"
import AreaOverview from "@/components/dashboard/AreaOverview"

function OnlineRateRing({ rate }: { rate: number }) {
  const radius = 28
  const circumference = 2 * Math.PI * radius
  const offset = circumference * (1 - rate)
  return (
    <svg width="68" height="68" className="-rotate-90">
      <circle cx="34" cy="34" r={radius} fill="none" stroke="rgba(30,41,59,0.8)" strokeWidth="5" />
      <circle
        cx="34" cy="34" r={radius} fill="none"
        stroke="#00E5A0" strokeWidth="5" strokeLinecap="round"
        strokeDasharray={circumference} strokeDashoffset={offset}
        className="transition-all duration-700"
      />
    </svg>
  )
}

export default function Dashboard() {
  const [data, setData] = useState<DashboardOverview | null>(null)
  const [loading, setLoading] = useState(true)

  const fetchData = useCallback(async () => {
    try {
      const res = await api.getDashboardOverview()
      setData(res)
    } catch {
      // ignore
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    fetchData()
    const interval = setInterval(fetchData, 10000)
    return () => clearInterval(interval)
  }, [fetchData])

  if (loading) {
    return (
      <div className="flex h-full items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-primary border-t-transparent" />
      </div>
    )
  }

  if (!data) {
    return (
      <div className="flex h-full items-center justify-center text-slate-400">
        数据加载失败
      </div>
    )
  }

  const hasCriticalFaults = data.recentFaults?.some((f) => f.level === "critical") ?? false

  return (
    <div className="p-6 animate-fade-in-up">
      <div className="mb-6 flex items-center gap-3">
        <LayoutDashboard className="h-6 w-6 text-primary" />
        <h1 className="font-display text-2xl font-bold text-slate-100">总览仪表盘</h1>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          icon={<Lightbulb className="h-5 w-5" />}
          label="路灯总数"
          value={data.totalLamps}
          unit="盏"
          trend="up"
          trendValue="+3"
          accent="#00E5A0"
        />

        <StatCard
          icon={<Wifi className="h-5 w-5" />}
          label="在线率"
          value={`${(data.onlineRate * 100).toFixed(1)}`}
          unit="%"
          trend="up"
          trendValue="+2.1%"
          accent="#3B82F6"
        >
          <div className="flex items-center gap-3">
            <OnlineRateRing rate={data.onlineRate} />
            <span className="text-xs text-slate-400">
              {Math.round(data.totalLamps * data.onlineRate)} / {data.totalLamps} 在线
            </span>
          </div>
        </StatCard>

        <StatCard
          icon={<AlertTriangle className="h-5 w-5" />}
          label="故障数"
          value={data.faultCount}
          unit="个"
          trend="down"
          trendValue="-1"
          accent="#EF4444"
        >
          {hasCriticalFaults && (
            <div className="flex items-center gap-1.5">
              <span className="animate-breathing h-2 w-2 rounded-full bg-red-500" />
              <span className="text-xs text-red-400">存在严重故障</span>
            </div>
          )}
        </StatCard>

        <StatCard
          icon={<Zap className="h-5 w-5" />}
          label="今日能耗"
          value={data.todayEnergy.toFixed(1)}
          unit="kWh"
          trend="down"
          trendValue="-5.2%"
          accent="#F59E0B"
        />
      </div>

      <div className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <EnergyChart data={data.energyTrend} />
        </div>
        <div className="min-h-[300px]">
          <AlertList faults={data.recentFaults} />
        </div>
      </div>

      <div className="mt-4">
        <AreaOverview areas={data.areaStatus} />
      </div>
    </div>
  )
}
