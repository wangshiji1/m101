import { WorkOrderRepo } from '../repositories/WorkOrderRepo.js'
import { FaultRepo } from '../repositories/FaultRepo.js'

export class WorkOrderService {
  private workOrderRepo = new WorkOrderRepo()
  private faultRepo = new FaultRepo()

  list(filters: { status?: string; priority?: string }): any[] {
    return this.workOrderRepo.query(filters)
  }

  create(data: { faultId: string; priority?: string; assignee?: string }): any {
    const fault = this.faultRepo.getById(data.faultId)
    if (!fault) throw new Error('Fault not found')

    const existing = this.workOrderRepo.findByFaultId(data.faultId)
    if (existing) throw new Error('Work order already exists for this fault')

    return this.workOrderRepo.create({
      faultId: data.faultId,
      lampId: fault.lampId,
      priority: data.priority || (fault.level === 'critical' ? 'urgent' : fault.level === 'warning' ? 'normal' : 'low'),
      assignee: data.assignee || null,
    })
  }

  batchCreate(faultIds: string[], priority?: string, assignee?: string): any[] {
    const results: any[] = []
    for (const faultId of faultIds) {
      try {
        const wo = this.create({ faultId, priority, assignee })
        results.push(wo)
      } catch {
        // skip if already exists
      }
    }
    return results
  }

  update(id: string, data: Record<string, any>): any | undefined {
    return this.workOrderRepo.update(id, data)
  }
}
