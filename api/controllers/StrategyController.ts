import type { Request, Response } from 'express'
import { StrategyService } from '../services/StrategyService.js'

export class StrategyController {
  private strategyService = new StrategyService()

  listStrategies(req: Request, res: Response): void {
    try {
      const { type, enabled } = req.query
      const strategies = this.strategyService.list({
        type: type as string,
        enabled: enabled === 'true' ? true : enabled === 'false' ? false : undefined,
      })
      res.json({ success: true, data: strategies })
    } catch (err) {
      res.status(500).json({ success: false, error: (err as Error).message })
    }
  }

  createStrategy(req: Request, res: Response): void {
    try {
      const strategy = this.strategyService.create(req.body)
      res.status(201).json({ success: true, data: strategy })
    } catch (err) {
      res.status(500).json({ success: false, error: (err as Error).message })
    }
  }

  updateStrategy(req: Request, res: Response): void {
    try {
      const strategy = this.strategyService.update(req.params.id, req.body)
      if (!strategy) { res.status(404).json({ success: false, error: 'Strategy not found' }); return }
      res.json({ success: true, data: strategy })
    } catch (err) {
      res.status(500).json({ success: false, error: (err as Error).message })
    }
  }

  deleteStrategy(req: Request, res: Response): void {
    try {
      const deleted = this.strategyService.delete(req.params.id)
      if (!deleted) { res.status(404).json({ success: false, error: 'Strategy not found' }); return }
      res.json({ success: true })
    } catch (err) {
      res.status(500).json({ success: false, error: (err as Error).message })
    }
  }

  toggleStrategy(req: Request, res: Response): void {
    try {
      const strategy = this.strategyService.toggle(req.params.id)
      if (!strategy) { res.status(404).json({ success: false, error: 'Strategy not found' }); return }
      res.json({ success: true, data: strategy })
    } catch (err) {
      res.status(500).json({ success: false, error: (err as Error).message })
    }
  }

  getStrategyLogs(req: Request, res: Response): void {
    try {
      const logs = this.strategyService.getLogs(req.params.id)
      res.json({ success: true, data: logs })
    } catch (err) {
      res.status(500).json({ success: false, error: (err as Error).message })
    }
  }
}
