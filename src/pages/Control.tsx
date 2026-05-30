import { useState, useCallback } from "react"
import { ToggleLeft } from "lucide-react"
import DeviceSelector from "@/components/control/DeviceSelector"
import ControlPanel from "@/components/control/ControlPanel"
import DeviceGrid from "@/components/control/DeviceGrid"
import ControlLog from "@/components/control/ControlLog"
import type { Lamp } from "@/types"

export default function Control() {
  const [selectedIds, setSelectedIds] = useState<string[]>([])
  const [lamps, setLamps] = useState<Lamp[]>([])
  const [totalItems, setTotalItems] = useState(0)
  const [logKey, setLogKey] = useState(0)

  const handleLampsChange = useCallback((newLamps: Lamp[]) => {
    setLamps(newLamps)
  }, [])

  const handleTotalChange = useCallback((total: number) => {
    setTotalItems(total)
  }, [])

  const handleToggleSelect = useCallback((id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((i) => i !== id) : [...prev, id]
    )
  }, [])

  const handleCommandSent = useCallback(() => {
    setLogKey((k) => k + 1)
  }, [])

  return (
    <div className="p-6 animate-fade-in-up h-full overflow-auto">
      <div className="mb-6 flex items-center gap-3">
        <ToggleLeft className="h-6 w-6 text-primary" />
        <h1 className="font-display text-2xl font-bold text-slate-100">远程控制</h1>
      </div>

      <div className="grid grid-cols-12 gap-4">
        <div className="col-span-3">
          <DeviceSelector
            selectedIds={selectedIds}
            onSelectionChange={setSelectedIds}
            onLampsChange={handleLampsChange}
            onTotalChange={handleTotalChange}
          />
        </div>

        <div className="col-span-9 space-y-4">
          <ControlPanel
            selectedIds={selectedIds}
            lamps={lamps}
            onCommandSent={handleCommandSent}
          />

          <DeviceGrid
            lamps={lamps}
            selectedIds={selectedIds}
            onToggleSelect={handleToggleSelect}
            totalItems={totalItems}
          />

          <ControlLog key={logKey} />
        </div>
      </div>
    </div>
  )
}
