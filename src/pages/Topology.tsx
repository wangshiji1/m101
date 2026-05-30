import { useEffect } from "react"
import { GitBranch } from "lucide-react"
import { useLampStore } from "@/stores/useLampStore"
import AreaTree from "@/components/topology/AreaTree"
import TopologyCanvas from "@/components/topology/TopologyCanvas"
import DeviceDetail from "@/components/topology/DeviceDetail"

export default function Topology() {
  const { areas, selectedLamp, fetchAreas, fetchLamps, selectLamp } = useLampStore()

  useEffect(() => {
    fetchAreas()
    fetchLamps()
  }, [fetchAreas, fetchLamps])

  return (
    <div className="flex h-full flex-col animate-fade-in-up">
      <div className="flex items-center justify-between border-b px-5 py-3" style={{ borderColor: "rgba(0,229,160,0.1)" }}>
        <div className="flex items-center gap-3">
          <GitBranch className="h-5 w-5 text-primary" />
          <h1 className="font-display text-lg font-bold text-slate-100">设备拓扑与监控</h1>
        </div>
        <div className="flex items-center gap-2 text-xs text-slate-500">
          <span className="h-2 w-2 rounded-full bg-primary" />
          在线
          <span className="ml-2 h-2 w-2 rounded-full bg-slate-500" />
          离线
          <span className="ml-2 h-2 w-2 rounded-full bg-error" />
          故障
        </div>
      </div>

      <div className="flex flex-1 overflow-hidden">
        <div
          className="w-72 shrink-0 border-r"
          style={{ borderColor: "rgba(0,229,160,0.1)" }}
        >
          <AreaTree
            areas={areas}
            selectedLampId={selectedLamp?.id ?? null}
            onSelectLamp={selectLamp}
          />
        </div>

        <div className="flex-1 overflow-hidden">
          <TopologyCanvas
            areas={areas}
            selectedLampId={selectedLamp?.id ?? null}
            onSelectLamp={selectLamp}
          />
        </div>

        {selectedLamp && (
          <div className="w-80 shrink-0">
            <DeviceDetail
              lamp={selectedLamp}
              areas={areas}
              onClose={() => selectLamp(null)}
            />
          </div>
        )}
      </div>
    </div>
  )
}
