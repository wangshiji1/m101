import type { Request, Response } from 'express'
import { WorkOrderService } from '../services/WorkOrderService.js'

export class WorkOrderController {
  private workOrderService = new WorkOrderService()

  list(req: Request, res: Response): void {
    try {
      const { status, priority } = req.query
      const data = this.workOrderService.list({
        status: status as string,
        priority: priority as string,
      })
      res.json({ success: true, data })
    } catch (err) {
      res.status(500).json({ success: false, error: (err as Error).message })
    }
  }

  create(req: Request, res: Response): void {
    try {
      const { faultId, priority, assignee } = req.body
      if (!faultId) { res.status(400).json({ success: false, error: 'faultId is required' }); return }
      const data = this.workOrderService.create({ faultId, priority, assignee })
      res.json({ success: true, data })
    } catch (err) {
      res.status(400).json({ success: false, error: (err as Error).message })
    }
  }

  batchCreate(req: Request, res: Response): void {
    try {
      const { faultIds, priority, assignee } = req.body
      if (!Array.isArray(faultIds) || faultIds.length === 0) {
        res.status(400).json({ success: false, error: 'faultIds array is required' }); return
      }
      const data = this.workOrderService.batchCreate(faultIds, priority, assignee)
      res.json({ success: true, data })
    } catch (err) {
      res.status(400).json({ success: false, error: (err as Error).message })
    }
  }

  update(req: Request, res: Response): void {
    try {
      const data = this.workOrderService.update(req.params.id, req.body)
      if (!data) { res.status(404).json({ success: false, error: 'Work order not found' }); return }
      res.json({ success: true, data })
    } catch (err) {
      res.status(500).json({ success: false, error: (err as Error).message })
    }
  }
}
