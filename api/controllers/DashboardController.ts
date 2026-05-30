import type { Request, Response } from 'express'
import { LampService } from '../services/LampService.js'
import { FaultService } from '../services/FaultService.js'
import { ReportService } from '../services/ReportService.js'
import { AreaService } from '../services/AreaService.js'
import { TimeSeriesRepo } from '../repositories/TimeSeriesRepo.js'
import { AreaRepo } from '../repositories/AreaRepo.js'
import { LampRepo } from '../repositories/LampRepo.js'

export class DashboardController {
  private lampService = new LampService()
  private faultService = new FaultService()
  private reportService = new ReportService()
  private areaService = new AreaService()
  private tsRepo = new TimeSeriesRepo()
  private areaRepo = new AreaRepo()
  private lampRepo = new LampRepo()

  getOverview(req: Request, res: Response): void {
    try {
      const statusCounts = this.lampService.getStatusCounts()
      const totalLamps = this.lampService.getTotalCount()
      const faultStats = this.faultService.getStats()
      const areas = this.areaService.getAreaTree()

      const onlineRate = totalLamps > 0 ? (statusCounts.online || 0) / totalLamps : 0

      const recentFaults = this.faultService.list({}).slice(0, 8)

      const now = new Date()
      const dayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate()).toISOString()
      const energyTrend = this.tsRepo.getAggregated('current', dayStart, now.toISOString(), 'hour')
      const todayEnergy = energyTrend.reduce((sum: number, p: any) => sum + (p.value || 0) * 220 / 1000, 0)

      const areaStatus = areas.map((area: any) => {
        let online = 0, offline = 0, fault = 0
        for (const road of area.roads || []) {
          for (const group of road.groups || []) {
            for (const lamp of group.lamps || []) {
              if (lamp.status === 'online') online++
              else if (lamp.status === 'offline') offline++
              else if (lamp.status === 'fault') fault++
            }
          }
        }
        return { areaId: area.id, areaName: area.name, online, offline, fault }
      })

      res.json({
        success: true,
        data: {
          totalLamps,
          onlineRate,
          faultCount: faultStats.total || 0,
          todayEnergy: +todayEnergy.toFixed(1),
          recentFaults,
          energyTrend: energyTrend.map((p: any) => ({ timestamp: p.timestamp, value: +(p.value * 220 / 1000).toFixed(4) })),
          areaStatus,
        }
      })
    } catch (err) {
      res.status(500).json({ success: false, error: (err as Error).message })
    }
  }
}
