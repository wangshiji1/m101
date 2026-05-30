import type { Request, Response } from 'express'
import { ControlService } from '../services/ControlService.js'

export class ControlController {
  private controlService = new ControlService()

  async executeCommand(req: Request, res: Response): Promise<void> {
    try {
      const { lampIds, action, brightness, operatorId } = req.body
      if (!lampIds || !Array.isArray(lampIds) || !action) {
        res.status(400).json({ success: false, error: 'lampIds and action are required' }); return
      }
      const results = await this.controlService.executeCommand({ lampIds, action, brightness, operatorId: operatorId || 'admin' })

      const failedCount = results.filter(r => !r.success).length
      const successCount = results.length - failedCount
      const legacyCount = results.filter(r => r.retryCount > 1).length

      res.json({
        success: true,
        data: results,
        summary: {
          total: results.length,
          success: successCount,
          failed: failedCount,
          legacyRetried: legacyCount,
        }
      })
    } catch (err) {
      res.status(500).json({ success: false, error: (err as Error).message })
    }
  }

  getControlLogs(req: Request, res: Response): void {
    try {
      const { lampId, startTime, endTime } = req.query
      const logs = this.controlService.getLogs({
        lampId: lampId as string,
        startTime: startTime as string,
        endTime: endTime as string,
      })
      res.json({ success: true, data: logs })
    } catch (err) {
      res.status(500).json({ success: false, error: (err as Error).message })
    }
  }
}
