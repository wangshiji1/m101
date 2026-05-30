import type { Request, Response } from 'express'
import { AreaService } from '../services/AreaService.js'

export class AreaController {
  private areaService = new AreaService()

  getAreaTree(req: Request, res: Response): void {
    try {
      const tree = this.areaService.getAreaTree()
      res.json({ success: true, data: tree })
    } catch (err) {
      res.status(500).json({ success: false, error: (err as Error).message })
    }
  }
}
