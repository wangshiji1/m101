import type { Request, Response } from 'express'
import { ReportService } from '../services/ReportService.js'

export class ReportController {
  private reportService = new ReportService()

  getEnergyReport(req: Request, res: Response): void {
    try {
      const { areaId, startDate, endDate, granularity } = req.query
      const start = (startDate as string) || new Date(Date.now() - 7 * 86400000).toISOString()
      const end = (endDate as string) || new Date().toISOString()
      const data = this.reportService.getEnergyReport(areaId as string, start, end, granularity as string)
      res.json({ success: true, data })
    } catch (err) {
      res.status(500).json({ success: false, error: (err as Error).message })
    }
  }

  getOperationReport(req: Request, res: Response): void {
    try {
      const { areaId, startDate, endDate } = req.query
      const start = (startDate as string) || new Date(Date.now() - 7 * 86400000).toISOString()
      const end = (endDate as string) || new Date().toISOString()
      const data = this.reportService.getOperationReport(areaId as string, start, end)
      res.json({ success: true, data })
    } catch (err) {
      res.status(500).json({ success: false, error: (err as Error).message })
    }
  }

  getHealthReport(req: Request, res: Response): void {
    try {
      const { areaId } = req.query
      const data = this.reportService.getHealthReport(areaId as string)
      res.json({ success: true, data })
    } catch (err) {
      res.status(500).json({ success: false, error: (err as Error).message })
    }
  }

  getFaultReport(req: Request, res: Response): void {
    try {
      const { startDate, endDate } = req.query
      const data = this.reportService.getFaultReport(startDate as string, endDate as string)
      res.json({ success: true, data })
    } catch (err) {
      res.status(500).json({ success: false, error: (err as Error).message })
    }
  }
}
