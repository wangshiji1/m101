import type { Request, Response } from 'express'
import { LampService } from '../services/LampService.js'

export class LampController {
  private lampService = new LampService()

  queryLamps(req: Request, res: Response): void {
    try {
      const { areaId, roadId, groupId, status, page, pageSize } = req.query
      const filters = {
        areaId: areaId as string,
        roadId: roadId as string,
        groupId: groupId as string,
        status: status as string,
      }
      const pageNum = page ? parseInt(page as string) : undefined
      const pageSizeNum = pageSize ? parseInt(pageSize as string) : undefined

      const total = this.lampService.count(filters)
      const lamps = this.lampService.query({
        ...filters,
        page: pageNum,
        pageSize: pageSizeNum,
      })
      res.json({
        success: true,
        data: {
          items: lamps,
          total,
          page: pageNum ?? 0,
          pageSize: pageSizeNum ?? total,
          totalPages: pageSizeNum ? Math.ceil(total / pageSizeNum) : 1,
        }
      })
    } catch (err) {
      res.status(500).json({ success: false, error: (err as Error).message })
    }
  }

  getLampDetail(req: Request, res: Response): void {
    try {
      const lamp = this.lampService.getDetail(req.params.id)
      if (!lamp) { res.status(404).json({ success: false, error: 'Lamp not found' }); return }
      res.json({ success: true, data: lamp })
    } catch (err) {
      res.status(500).json({ success: false, error: (err as Error).message })
    }
  }

  getRealtimeData(req: Request, res: Response): void {
    try {
      const data = this.lampService.getRealtimeData(req.params.id)
      if (!data) { res.status(404).json({ success: false, error: 'Lamp not found' }); return }
      res.json({ success: true, data })
    } catch (err) {
      res.status(500).json({ success: false, error: (err as Error).message })
    }
  }
}
