import type { Request, Response } from 'express'
import { FaultService } from '../services/FaultService.js'

export class FaultController {
  private faultService = new FaultService()

  listFaults(req: Request, res: Response): void {
    try {
      const { status, level, areaId } = req.query
      const faults = this.faultService.list({
        status: status as string,
        level: level as string,
        areaId: areaId as string,
      })
      res.json({ success: true, data: faults })
    } catch (err) {
      res.status(500).json({ success: false, error: (err as Error).message })
    }
  }

  updateFault(req: Request, res: Response): void {
    try {
      const fault = this.faultService.update(req.params.id, req.body)
      if (!fault) { res.status(404).json({ success: false, error: 'Fault not found' }); return }
      res.json({ success: true, data: fault })
    } catch (err) {
      res.status(500).json({ success: false, error: (err as Error).message })
    }
  }

  getFaultStats(req: Request, res: Response): void {
    try {
      const stats = this.faultService.getStats()
      res.json({ success: true, data: stats })
    } catch (err) {
      res.status(500).json({ success: false, error: (err as Error).message })
    }
  }
}
