import { LampRepo } from '../repositories/LampRepo.js'
import { TimeSeriesRepo } from '../repositories/TimeSeriesRepo.js'
import { FaultRepo } from '../repositories/FaultRepo.js'
import { wsManager } from '../websocket.js'

export class SimulatorService {
  private lampRepo = new LampRepo()
  private tsRepo = new TimeSeriesRepo()
  private faultRepo = new FaultRepo()
  private intervalId: ReturnType<typeof setInterval> | null = null

  start(): void {
    if (this.intervalId) return
    this.intervalId = setInterval(() => this.simulate(), 5000)
  }

  stop(): void {
    if (this.intervalId) {
      clearInterval(this.intervalId)
      this.intervalId = null
    }
  }

  private simulate(): void {
    try {
      const lamps = this.lampRepo.getAllBasic()
      const updatedLamps: any[] = []
      const tsRecords: { lampId: string; metric: string; value: number; timestamp: string }[] = []
      const now = new Date().toISOString()

      for (const lamp of lamps) {
        if (lamp.status === 'fault') continue

        const updateData: Record<string, any> = { last_heartbeat: now }
        const envDelta = (Math.random() - 0.5) * 10
        updateData.env_brightness = Math.max(0, Math.min(100, +(lamp.envBrightness + envDelta).toFixed(2)))

        if (lamp.switchState) {
          const brightDelta = (Math.random() - 0.5) * 8
          updateData.brightness = Math.max(0, Math.min(100, Math.round(lamp.brightness + brightDelta)))
          const currentDelta = (Math.random() - 0.5) * 0.2
          updateData.current = Math.max(0.1, +(lamp.current + currentDelta).toFixed(2))
          const voltageDelta = (Math.random() - 0.5) * 3
          updateData.voltage = Math.max(200, Math.min(240, +(lamp.voltage + voltageDelta).toFixed(2)))

          tsRecords.push(
            { lampId: lamp.id, metric: 'brightness', value: updateData.brightness, timestamp: now },
            { lampId: lamp.id, metric: 'current', value: updateData.current, timestamp: now },
            { lampId: lamp.id, metric: 'voltage', value: updateData.voltage, timestamp: now },
          )
        }

        tsRecords.push(
          { lampId: lamp.id, metric: 'env_brightness', value: updateData.env_brightness, timestamp: now }
        )

        if (Math.random() < 0.005 && lamp.status === 'online') {
          updateData.status = 'fault'
          const faultCode = 'E' + Math.floor(Math.random() * 900 + 100)
          updateData.fault_code = faultCode
          updateData.switch_state = 0
          updateData.brightness = 0

          this.faultRepo.create({
            lampId: lamp.id,
            type: '灯具故障',
            level: Math.random() > 0.5 ? 'warning' : 'critical',
            faultCode,
            description: '模拟故障: 设备异常告警',
            status: 'pending',
          })
        }

        this.lampRepo.updateStatus(lamp.id, updateData)
        const updatedLamp = this.lampRepo.getById(lamp.id)
        if (updatedLamp) updatedLamps.push(updatedLamp)
      }

      if (tsRecords.length > 0) {
        this.tsRepo.insertBatch(tsRecords)
      }

      for (const lamp of updatedLamps) {
        wsManager.broadcast({ type: 'lamp_status', data: lamp })
      }
    } catch (err) {
      console.error('Simulator error:', err)
    }
  }
}
