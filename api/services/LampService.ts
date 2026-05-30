import { LampRepo } from '../repositories/LampRepo.js'
import { TimeSeriesRepo } from '../repositories/TimeSeriesRepo.js'

export class LampService {
  private lampRepo = new LampRepo()
  private tsRepo = new TimeSeriesRepo()

  query(filters: { areaId?: string; roadId?: string; groupId?: string; status?: string; page?: number; pageSize?: number }): any[] {
    return this.lampRepo.query(filters)
  }

  count(filters: { areaId?: string; roadId?: string; groupId?: string; status?: string }): number {
    return this.lampRepo.count(filters)
  }

  getDetail(id: string): any | undefined {
    return this.lampRepo.getById(id)
  }

  getRealtimeData(id: string): any {
    const lamp = this.lampRepo.getById(id)
    if (!lamp) return undefined
    const tsData = this.tsRepo.getLatestByLampId(id)
    const latest: Record<string, any> = {}
    for (const point of tsData) {
      if (!latest[point.metric]) {
        latest[point.metric] = { value: point.value, timestamp: point.timestamp }
      }
    }
    return { ...lamp, realtime: latest }
  }

  updateStatus(id: string, data: Record<string, any>): any | undefined {
    this.lampRepo.updateStatus(id, data)
    return this.lampRepo.getById(id)
  }

  getStatusCounts(): Record<string, number> {
    return this.lampRepo.countByStatus()
  }

  getTotalCount(): number {
    return this.lampRepo.getTotalCount()
  }

  getAllBasic(): any[] {
    return this.lampRepo.getAllBasic()
  }
}
