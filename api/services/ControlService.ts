import { LampRepo } from '../repositories/LampRepo.js'
import { ControlLogRepo } from '../repositories/ControlLogRepo.js'
import { wsManager } from '../websocket.js'

interface CommandResult {
  lampId: string
  success: boolean
  action: string
  brightness?: number
  retryCount: number
  errorMessage?: string
}

const sleep = (ms: number) => new Promise(resolve => setTimeout(resolve, ms))

export class ControlService {
  private lampRepo = new LampRepo()
  private controlLogRepo = new ControlLogRepo()

  async executeCommand(command: { lampIds: string[]; action: string; brightness?: number; operatorId: string }): Promise<any[]> {
    const results: CommandResult[] = []

    for (const lampId of command.lampIds) {
      const result = await this.executeSingleCommand(lampId, command)
      results.push(result)

      const log = this.controlLogRepo.insert({
        lampId,
        action: command.action,
        brightness: command.brightness,
        operator: command.operatorId,
        result: result.success ? 'success' : 'failed'
      })

      wsManager.broadcast({ type: 'control_result', data: { ...log, retryCount: result.retryCount, errorMessage: result.errorMessage } })

      if (result.success) {
        const updatedLamp = this.lampRepo.getById(lampId)
        if (updatedLamp) wsManager.broadcast({ type: 'lamp_status', data: updatedLamp })
      }
    }

    return results
  }

  private async executeSingleCommand(lampId: string, command: { action: string; brightness?: number; operatorId: string }): Promise<CommandResult> {
    const lamp = this.lampRepo.getById(lampId)
    if (!lamp) {
      return { lampId, success: false, action: command.action, retryCount: 0, errorMessage: '设备不存在' }
    }

    const maxRetries = lamp.isLegacy ? 3 : 1
    const retryDelayMs = 1000

    let lastError: string | undefined
    let success = false
    let retryCount = 0

    for (let attempt = 0; attempt < maxRetries; attempt++) {
      retryCount = attempt + 1
      try {
        this.applyCommand(lampId, command)

        success = await this.verifyState(lampId, command)
        if (success) {
          break
        } else {
          lastError = '设备状态未更新'
        }
      } catch (err) {
        lastError = (err as Error).message
      }

      if (attempt < maxRetries - 1) {
        await sleep(retryDelayMs)
      }
    }

    return {
      lampId,
      success,
      action: command.action,
      brightness: command.brightness,
      retryCount,
      errorMessage: lastError,
    }
  }

  private applyCommand(lampId: string, command: { action: string; brightness?: number }): void {
    const updateData: Record<string, any> = { last_heartbeat: new Date().toISOString() }

    if (command.action === 'on') {
      updateData.switch_state = 1
      updateData.brightness = command.brightness ?? 100
      updateData.status = 'online'
      updateData.fault_code = null
    } else if (command.action === 'off') {
      updateData.switch_state = 0
      updateData.brightness = 0
      updateData.current = 0
      updateData.voltage = 0
    } else if (command.action === 'dim') {
      updateData.switch_state = 1
      updateData.brightness = command.brightness ?? 50
    }

    this.lampRepo.updateStatus(lampId, updateData)
  }

  private async verifyState(lampId: string, command: { action: string; brightness?: number }): Promise<boolean> {
    await sleep(300)
    const lamp = this.lampRepo.getById(lampId)
    if (!lamp) return false

    switch (command.action) {
      case 'on':
        return lamp.switchState === true && lamp.status === 'online'
      case 'off':
        return lamp.switchState === false && lamp.brightness === 0
      case 'dim':
        return lamp.switchState === true && lamp.brightness === command.brightness
      default:
        return false
    }
  }

  getLogs(filters: { lampId?: string; startTime?: string; endTime?: string }): any[] {
    return this.controlLogRepo.getAll(filters)
  }
}
