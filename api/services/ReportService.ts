import { TimeSeriesRepo } from '../repositories/TimeSeriesRepo.js'
import { LampRepo } from '../repositories/LampRepo.js'
import { ControlLogRepo } from '../repositories/ControlLogRepo.js'
import { StrategyLogRepo } from '../repositories/StrategyLogRepo.js'
import { FaultRepo } from '../repositories/FaultRepo.js'
import { AreaRepo } from '../repositories/AreaRepo.js'
import { getDb } from '../database.js'

export class ReportService {
  private tsRepo = new TimeSeriesRepo()
  private lampRepo = new LampRepo()
  private controlLogRepo = new ControlLogRepo()
  private strategyLogRepo = new StrategyLogRepo()
  private faultRepo = new FaultRepo()
  private areaRepo = new AreaRepo()

  getEnergyReport(areaId: string | undefined, startDate: string, endDate: string, granularity: string = 'hour'): any {
    const areas = areaId ? [this.areaRepo.getById(areaId)] : this.areaRepo.getAll()
    const results: any[] = []

    for (const area of areas) {
      if (!area) continue
      const db = getDb()
      const trendRows = db.prepare(
        `SELECT strftime('%Y-%m-%dT%H:00', ts.timestamp) as time_bucket, AVG(ts.value) as avg_current
         FROM time_series ts
         JOIN lamps l ON ts.lamp_id = l.id
         JOIN lamp_groups g ON l.group_id = g.id
         JOIN roads r ON g.road_id = r.id
         WHERE ts.metric = 'current' AND r.area_id = ? AND ts.timestamp >= ? AND ts.timestamp <= ?
         GROUP BY time_bucket ORDER BY time_bucket`
      ).all(area.id, startDate, endDate) as any[]

      const totalKwh = trendRows.reduce((sum, r) => sum + (r.avg_current || 0) * 220 / 1000, 0)
      results.push({
        areaId: area.id,
        areaName: area.name,
        totalKwh: +totalKwh.toFixed(2),
        trend: trendRows.map(r => ({
          timestamp: r.time_bucket,
          value: +((r.avg_current || 0) * 220 / 1000).toFixed(4),
        }))
      })
    }

    return areaId ? results[0] : results
  }

  getOperationReport(areaId: string | undefined, startDate: string, endDate: string): any {
    const controlLogs = this.controlLogRepo.countByResult(startDate, endDate)
    const strategyLogs = this.strategyLogRepo.countByResult(startDate, endDate)
    const totalControls = Object.values(controlLogs).reduce((a, b) => a + b, 0)
    const totalStrategies = Object.values(strategyLogs).reduce((a, b) => a + b, 0)

    const db = getDb()
    const dailyControls = db.prepare(
      `SELECT strftime('%Y-%m-%d', timestamp) as date, COUNT(*) as count, result
       FROM control_logs WHERE timestamp >= ? AND timestamp <= ?
       GROUP BY date, result ORDER BY date`
    ).all(startDate, endDate) as any[]

    const dailyMap: Record<string, Record<string, number>> = {}
    for (const r of dailyControls) {
      if (!dailyMap[r.date]) dailyMap[r.date] = {}
      dailyMap[r.date][r.result] = r.count
    }

    return {
      totalControls,
      controlByResult: controlLogs,
      totalStrategies,
      strategyByResult: strategyLogs,
      dailyControlTrend: Object.entries(dailyMap).map(([date, results]) => ({
        date,
        success: results.success || 0,
        failed: results.failed || 0,
      })),
    }
  }

  getHealthReport(areaId: string | undefined): any {
    const statusCounts = this.lampRepo.countByStatus()
    const totalLamps = this.lampRepo.getTotalCount()
    const onlineRate = totalLamps > 0 ? (statusCounts.online || 0) / totalLamps : 0
    const faultStats = this.faultRepo.getStats()

    const db = getDb()
    const faultTrend = db.prepare(
      `SELECT strftime('%Y-%m-%d', created_at) as date, COUNT(*) as count
       FROM faults
       WHERE created_at >= datetime('now', '-30 days')
       GROUP BY date ORDER BY date`
    ).all() as any[]

    const mtbf = totalLamps > 0 ? (30 * 24) / (faultStats.total || 1) : 0

    return {
      totalLamps,
      onlineRate: +(onlineRate * 100).toFixed(2),
      mtbf: +mtbf.toFixed(2),
      faultRateTrend: faultTrend.map(r => ({
        timestamp: r.date,
        value: r.count,
      })),
      statusCounts,
      faultStats,
    }
  }

  getFaultReport(startDate?: string, endDate?: string): any {
    const db = getDb()
    const start = startDate || new Date(Date.now() - 30 * 86400000).toISOString()
    const end = endDate || new Date().toISOString()

    const byType = db.prepare(
      `SELECT type, COUNT(*) as count FROM faults WHERE created_at >= ? AND created_at <= ? GROUP BY type`
    ).all(start, end) as any[]

    const byLevel = db.prepare(
      `SELECT level, COUNT(*) as count FROM faults WHERE created_at >= ? AND created_at <= ? GROUP BY level`
    ).all(start, end) as any[]

    const byArea = db.prepare(
      `SELECT a.name as area_name, COUNT(*) as count FROM faults f
       JOIN lamps l ON f.lamp_id = l.id
       JOIN lamp_groups g ON l.group_id = g.id
       JOIN roads r ON g.road_id = r.id
       JOIN areas a ON r.area_id = a.id
       WHERE f.created_at >= ? AND f.created_at <= ?
       GROUP BY a.id`
    ).all(start, end) as any[]

    const dailyTrend = db.prepare(
      `SELECT strftime('%Y-%m-%d', f.created_at) as date,
              SUM(CASE WHEN f.level = 'critical' THEN 1 ELSE 0 END) as critical,
              SUM(CASE WHEN f.level = 'warning' THEN 1 ELSE 0 END) as warning,
              SUM(CASE WHEN f.level = 'info' THEN 1 ELSE 0 END) as info
       FROM faults f
       WHERE f.created_at >= ? AND f.created_at <= ?
       GROUP BY date ORDER BY date`
    ).all(start, end) as any[]

    const totalRow = db.prepare(
      `SELECT COUNT(*) as total FROM faults WHERE created_at >= ? AND created_at <= ?`
    ).get(start, end) as any

    const resolvedStats = db.prepare(
      `SELECT f.type,
              AVG((julianday(f.resolved_at) - julianday(f.created_at)) * 24) as avg_hours
       FROM faults f
       WHERE f.resolved_at IS NOT NULL AND f.created_at >= ? AND f.created_at <= ?
       GROUP BY f.type`
    ).all(start, end) as any[]

    const overallAvg = db.prepare(
      `SELECT AVG((julianday(resolved_at) - julianday(created_at)) * 24) as avg_hours
       FROM faults
       WHERE resolved_at IS NOT NULL AND created_at >= ? AND created_at <= ?`
    ).get(start, end) as any

    return {
      totalFaults: totalRow?.total || 0,
      byType: byType.map(r => ({ type: r.type, count: r.count })),
      byLevel: byLevel.map(r => ({ level: r.level, count: r.count })),
      byArea: byArea.map(r => ({ areaName: r.area_name, count: r.count })),
      dailyTrend: dailyTrend.map(r => ({
        date: r.date,
        critical: r.critical,
        warning: r.warning,
        info: r.info,
      })),
      avgResolutionHours: +(overallAvg?.avg_hours || 0).toFixed(1),
      resolutionByType: resolvedStats.map(r => ({ type: r.type, avgHours: +(r.avg_hours || 0).toFixed(1) })),
    }
  }
}
