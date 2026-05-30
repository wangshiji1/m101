import { useMemo, useState, useCallback } from "react"
import type { Area, Lamp } from "@/types"

interface TopologyCanvasProps {
  areas: Area[]
  selectedLampId: string | null
  onSelectLamp: (lamp: Lamp) => void
}

const statusColors: Record<Lamp["status"], string> = {
  online: "#00E5A0",
  offline: "#64748B",
  fault: "#EF4444",
}

const statusLabels: Record<Lamp["status"], string> = {
  online: "在线",
  offline: "离线",
  fault: "故障",
}

interface NodePosition {
  x: number
  y: number
  lamp: Lamp
  groupX: number
  groupY: number
}

interface GroupPosition {
  x: number
  y: number
  name: string
  lamps: NodePosition[]
}

interface TooltipData {
  x: number
  y: number
  name: string
  status: Lamp["status"]
}

export default function TopologyCanvas({ areas, selectedLampId, onSelectLamp }: TopologyCanvasProps) {
  const [tooltip, setTooltip] = useState<TooltipData | null>(null)
  const [size, setSize] = useState({ w: 800, h: 600 })

  const measureRef = useCallback((el: HTMLDivElement | null) => {
    if (!el) return
    const ro = new ResizeObserver((entries) => {
      const { width, height } = entries[0].contentRect
      setSize({ w: Math.max(width, 400), h: Math.max(height, 300) })
    })
    ro.observe(el)
    return () => ro.disconnect()
  }, [])

  const { groups, allNodes } = useMemo(() => {
    const allGroups: GroupPosition[] = []
    const all: NodePosition[] = []
    const padX = 120
    const padY = 80
    const groupGapX = 180
    const groupGapY = 160
    const lampGap = 60
    const colsPerRow = 6

    let gIdx = 0
    for (const area of areas) {
      for (const road of area.roads) {
        for (const group of road.groups) {
          const gRow = Math.floor(gIdx / 3)
          const gCol = gIdx % 3
          const gx = padX + gCol * groupGapX
          const gy = padY + gRow * groupGapY

          const nodes: NodePosition[] = group.lamps.map((lamp, i) => {
            const row = Math.floor(i / colsPerRow)
            const col = i % colsPerRow
            const nx = gx - ((Math.min(group.lamps.length, colsPerRow) - 1) * lampGap) / 2 + col * lampGap
            const ny = gy + 50 + row * lampGap
            const pos = { x: nx, y: ny, lamp, groupX: gx, groupY: gy }
            all.push(pos)
            return pos
          })

          allGroups.push({ x: gx, y: gy, name: group.name, lamps: nodes })
          gIdx++
        }
      }
    }

    const totalRows = Math.ceil(gIdx / 3)
    const svgW = padX * 2 + 2 * groupGapX + 100
    const svgH = padY + totalRows * groupGapY + 100
    setSize((prev) => ({ w: Math.max(prev.w, svgW), h: Math.max(prev.h, svgH) }))

    return { groups: allGroups, allNodes: all }
  }, [areas])

  const handleHover = (node: NodePosition | null) => {
    if (node) {
      setTooltip({ x: node.x, y: node.y - 30, name: node.lamp.name, status: node.lamp.status })
    } else {
      setTooltip(null)
    }
  }

  const vbW = Math.max(size.w, groups.length > 0 ? 600 : 800)
  const vbH = Math.max(size.h, groups.length > 0 ? 400 : 600)

  return (
    <div ref={measureRef} className="h-full w-full overflow-auto">
      <svg
        viewBox={`0 0 ${vbW} ${vbH}`}
        className="h-full w-full"
        style={{ minWidth: vbW, minHeight: vbH }}
      >
        <defs>
          <filter id="glow-online">
            <feDropShadow dx="0" dy="0" stdDeviation="4" floodColor="#00E5A0" floodOpacity="0.6" />
          </filter>
          <filter id="glow-selected">
            <feDropShadow dx="0" dy="0" stdDeviation="6" floodColor="#00E5A0" floodOpacity="0.8" />
          </filter>
          <filter id="glow-fault">
            <feDropShadow dx="0" dy="0" stdDeviation="3" floodColor="#EF4444" floodOpacity="0.5" />
          </filter>
        </defs>

        {groups.map((group) => (
          <g key={group.name}>
            <text
              x={group.x}
              y={group.y - 10}
              textAnchor="middle"
              fill="#94A3B8"
              fontSize={13}
              fontWeight={500}
            >
              {group.name}
            </text>
            <rect
              x={group.x - 60}
              y={group.y - 25}
              width={120}
              height={2}
              rx={1}
              fill="rgba(0,229,160,0.2)"
            />

            {group.lamps.map((node) => (
              <line
                key={`line-${node.lamp.id}`}
                x1={group.x}
                y1={group.y}
                x2={node.x}
                y2={node.y}
                stroke="rgba(0,229,160,0.08)"
                strokeWidth={1}
              />
            ))}
          </g>
        ))}

        {allNodes.map((node) => {
          const isSelected = selectedLampId === node.lamp.id
          const isFault = node.lamp.status === "fault"
          const isOnline = node.lamp.status === "online"
          const color = statusColors[node.lamp.status]

          return (
            <g
              key={node.lamp.id}
              onClick={() => onSelectLamp(node.lamp)}
              onMouseEnter={() => handleHover(node)}
              onMouseLeave={() => handleHover(null)}
              className="cursor-pointer"
            >
              {isSelected && (
                <circle
                  cx={node.x}
                  cy={node.y}
                  r={16}
                  fill="none"
                  stroke="#00E5A0"
                  strokeWidth={2}
                  opacity={0.6}
                  filter="url(#glow-selected)"
                >
                  <animate attributeName="r" values="16;20;16" dur="1.5s" repeatCount="indefinite" />
                  <animate attributeName="opacity" values="0.6;0.2;0.6" dur="1.5s" repeatCount="indefinite" />
                </circle>
              )}

              {isOnline && !isSelected && (
                <circle
                  cx={node.x}
                  cy={node.y}
                  r={12}
                  fill={color}
                  opacity={0.15}
                  filter="url(#glow-online)"
                />
              )}

              <circle
                cx={node.x}
                cy={node.y}
                r={8}
                fill={color}
                className={isFault ? "animate-breathing" : ""}
                filter={isOnline ? "url(#glow-online)" : isFault ? "url(#glow-fault)" : undefined}
              />

              <text
                x={node.x}
                y={node.y + 20}
                textAnchor="middle"
                fill="#64748B"
                fontSize={9}
              >
                {node.lamp.name}
              </text>
            </g>
          )
        })}

        {tooltip && (
          <g>
            <rect
              x={tooltip.x - 50}
              y={tooltip.y - 18}
              width={100}
              height={28}
              rx={6}
              fill="rgba(15,23,42,0.95)"
              stroke="rgba(0,229,160,0.2)"
              strokeWidth={1}
            />
            <text
              x={tooltip.x}
              y={tooltip.y + 2}
              textAnchor="middle"
              fill="#E2E8F0"
              fontSize={11}
            >
              {tooltip.name} · {statusLabels[tooltip.status]}
            </text>
          </g>
        )}

        {groups.length === 0 && (
          <text x={vbW / 2} y={vbH / 2} textAnchor="middle" fill="#475569" fontSize={14}>
            暂无设备拓扑数据
          </text>
        )}
      </svg>
    </div>
  )
}
