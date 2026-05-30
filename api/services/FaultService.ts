import { FaultRepo } from '../repositories/FaultRepo.js'
import { LampRepo } from '../repositories/LampRepo.js'
import { wsManager } from '../websocket.js'

export class FaultService {
  private faultRepo = new FaultRepo()
  private lampRepo = new LampRepo()

  list(filters: { status?: string; level?: string; areaId?: string }): any[] {
    return this.faultRepo.query(filters)
  }

  update(id: string, data: Record<string, any>): any | undefined {
    const updateData: Record<string, any> = { ...data }
    if (data.status === 'resolved' || data.status === 'closed') {
      updateData.resolvedAt = new Date().toISOString()
    }
    const fault = this.faultRepo.update(id, updateData)
    if (fault && (data.status === 'resolved' || data.status === 'closed')) {
      this.lampRepo.updateStatus(fault.lampId, { status: 'online', fault_code: null, last_heartbeat: new Date().toISOString() })
      const updatedLamp = this.lampRepo.getById(fault.lampId)
      if (updatedLamp) wsManager.broadcast({ type: 'lamp_status', data: updatedLamp })
    }
    return fault
  }

  getStats(): any {
    return this.faultRepo.getStats()
  }

  createFault(data: Record<string, any>): any {
    const fault = this.faultRepo.create(data)
    if (fault) {
      this.lampRepo.updateStatus(data.lampId, { status: 'fault', fault_code: data.faultCode, last_heartbeat: new Date().toISOString() })
      wsManager.broadcast({ type: 'fault_alert', data: fault })
    }
    return fault
  }
}
