import { StrategyRepo } from '../repositories/StrategyRepo.js'
import { StrategyLogRepo } from '../repositories/StrategyLogRepo.js'
import { LampRepo } from '../repositories/LampRepo.js'
import { TimeSeriesRepo } from '../repositories/TimeSeriesRepo.js'
import { ControlService } from './ControlService.js'
import { wsManager } from '../websocket.js'

interface StrategyRuntimeState {
  satisfiedCount: number
  lastTriggeredAt: number
  brightnessHistory: Record<string, number[]>
}

export class StrategyService {
  private strategyRepo = new StrategyRepo()
  private strategyLogRepo = new StrategyLogRepo()
  private lampRepo = new LampRepo()
  private tsRepo = new TimeSeriesRepo()
  private controlService = new ControlService()
  private runtimeState: Record<string, StrategyRuntimeState> = {}

  list(filters?: { type?: string; enabled?: boolean }): any[] {
    const strategies = this.strategyRepo.getAll(filters)
    return strategies.map(s => this.enrichStrategy(s))
  }

  create(data: Record<string, any>): any {
    const strategy = this.strategyRepo.create(data)
    return this.enrichStrategy(strategy)
  }

  update(id: string, data: Record<string, any>): any | undefined {
    const strategy = this.strategyRepo.update(id, data)
    return strategy ? this.enrichStrategy(strategy) : undefined
  }

  delete(id: string): boolean {
    delete this.runtimeState[id]
    return this.strategyRepo.delete(id)
  }

  toggle(id: string): any | undefined {
    const existing = this.strategyRepo.getById(id)
    if (!existing) return undefined
    const newEnabled = !existing.enabled
    const strategy = this.strategyRepo.toggle(id, newEnabled)
    if (!newEnabled) delete this.runtimeState[id]
    return strategy ? this.enrichStrategy(strategy) : undefined
  }

  getLogs(strategyId: string): any[] {
    return this.strategyLogRepo.getByStrategyId(strategyId)
  }

  evaluate(): void {
    const strategies = this.list({ enabled: true })
    const sorted = strategies.sort((a, b) => b.priority - a.priority)
    const now = new Date()

    for (const strategy of sorted) {
      const state = this.getState(strategy.id)
      const triggered = this.checkConditions(strategy, now, state)

      if (triggered && this.canTrigger(strategy, state)) {
        this.executeStrategy(strategy, state)
      }
    }
  }

  private checkConditions(strategy: any, now: Date, state: StrategyRuntimeState): boolean {
    const conditions = strategy.conditions

    if (conditions.type === 'light') {
      const groupIds: string[] = strategy.targetGroupIds
      const filterWindow = conditions.filterWindow ?? 5
      const durationThreshold = conditions.durationThreshold ?? 3

      let anyGroupSatisfied = false

      for (const gid of groupIds) {
        const lamps = this.lampRepo.getByGroupId(gid)
        for (const lamp of lamps) {
          if (lamp.status !== 'online') continue

          const smoothedBrightness = this.getSmoothedBrightness(lamp.id, filterWindow, state)
          const satisfied = conditions.operator === 'lt'
            ? smoothedBrightness < conditions.brightnessThreshold
            : smoothedBrightness > conditions.brightnessThreshold

          if (satisfied) {
            anyGroupSatisfied = true
            break
          }
        }
        if (anyGroupSatisfied) break
      }

      if (anyGroupSatisfied) {
        state.satisfiedCount++
      } else {
        state.satisfiedCount = 0
      }

      return state.satisfiedCount >= durationThreshold
    }

    if (conditions.type === 'time') {
      const currentMinutes = now.getHours() * 60 + now.getMinutes()
      const [sh, sm] = conditions.startTime.split(':').map(Number)
      const [eh, em] = conditions.endTime.split(':').map(Number)
      const startMinutes = sh * 60 + sm
      const endMinutes = eh * 60 + em
      const inTimeRange = startMinutes < endMinutes
        ? (currentMinutes >= startMinutes && currentMinutes <= endMinutes)
        : (currentMinutes >= startMinutes || currentMinutes <= endMinutes)
      if (!inTimeRange) return false
      const weekday = now.getDay()
      return conditions.weekdays.includes(weekday)
    }

    if (conditions.type === 'schedule') {
      const weekday = now.getDay()
      if (!conditions.weekdays.includes(weekday)) return false

      const currentMinutes = now.getHours() * 60 + now.getMinutes()
      for (const seg of conditions.segments) {
        const [ssh, ssm] = seg.startTime.split(':').map(Number)
        const [eeh, eem] = seg.endTime.split(':').map(Number)
        const segStart = ssh * 60 + ssm
        const segEnd = eeh * 60 + eem
        const inRange = segStart < segEnd
          ? (currentMinutes >= segStart && currentMinutes <= segEnd)
          : (currentMinutes >= segStart || currentMinutes <= segEnd)
        if (inRange) return true
      }
      return false
    }

    return false
  }

  private getSmoothedBrightness(lampId: string, windowSize: number, state: StrategyRuntimeState): number {
    if (!state.brightnessHistory[lampId]) {
      state.brightnessHistory[lampId] = []
    }

    const history = state.brightnessHistory[lampId]
    const tsData = this.tsRepo.getRecentNPoints(lampId, 'env_brightness', 1)
    const currentValue = tsData.length > 0 ? tsData[0].value : 0

    history.unshift(currentValue)
    if (history.length > windowSize) history.pop()

    const sum = history.reduce((acc, v) => acc + v, 0)
    return sum / Math.max(1, history.length)
  }

  private canTrigger(strategy: any, state: StrategyRuntimeState): boolean {
    const cooldown = strategy.conditions?.cooldown ?? 60
    const nowMs = Date.now()
    const elapsed = (nowMs - state.lastTriggeredAt) / 1000
    return elapsed >= cooldown
  }

  private executeStrategy(strategy: any, state: StrategyRuntimeState): void {
    const conditions = strategy.conditions
    const groupIds: string[] = strategy.targetGroupIds
    const lampIds: string[] = []

    for (const gid of groupIds) {
      const lamps = this.lampRepo.getByGroupId(gid)
      for (const lamp of lamps) {
        if (lamp.status === 'online' || lamp.status === 'offline') {
          lampIds.push(lamp.id)
        }
      }
    }

    if (lampIds.length === 0) return

    if (conditions.type === 'schedule') {
      const now = new Date()
      const currentMinutes = now.getHours() * 60 + now.getMinutes()
      let targetBrightness = conditions.segments[0]?.brightness ?? 60

      for (const seg of conditions.segments) {
        const [ssh, ssm] = seg.startTime.split(':').map(Number)
        const [eeh, eem] = seg.endTime.split(':').map(Number)
        const segStart = ssh * 60 + ssm
        const segEnd = eeh * 60 + eem
        const inRange = segStart < segEnd
          ? (currentMinutes >= segStart && currentMinutes <= segEnd)
          : (currentMinutes >= segStart || currentMinutes <= segEnd)
        if (inRange) {
          targetBrightness = seg.brightness
          break
        }
      }

      this.controlService.executeCommand({
        lampIds,
        action: 'dim',
        brightness: targetBrightness,
        operatorId: 'system',
      })

      this.strategyRepo.updateLastTriggered(strategy.id)
      state.lastTriggeredAt = Date.now()

      const segDesc = conditions.segments
        .map((s: any) => `${s.startTime}-${s.endTime}:${s.brightness}%`)
        .join(', ')

      this.strategyLogRepo.insert({
        strategyId: strategy.id,
        triggerCondition: `分时段调光 ${segDesc}`,
        result: 'success',
      })

      wsManager.broadcast({
        type: 'strategy_triggered',
        data: { strategyId: strategy.id, strategyName: strategy.name, lampIds }
      })
      return
    }

    const actions = strategy.actions
    const firstAction = actions[0]
    if (!firstAction) return

    this.controlService.executeCommand({
      lampIds,
      action: firstAction.action,
      brightness: firstAction.brightness,
      operatorId: 'system',
    })

    this.strategyRepo.updateLastTriggered(strategy.id)
    state.lastTriggeredAt = Date.now()

    const conditionStr = strategy.conditions.type === 'light'
      ? `环境亮度阈值 ${strategy.conditions.brightnessThreshold}% (${strategy.conditions.operator === 'lt' ? '低于' : '高于'}) [滤波:${strategy.conditions.filterWindow ?? 5}点,持续:${strategy.conditions.durationThreshold ?? 3}次]`
      : `时间范围 ${strategy.conditions.startTime}-${strategy.conditions.endTime}`

    this.strategyLogRepo.insert({
      strategyId: strategy.id,
      triggerCondition: conditionStr,
      result: 'success',
    })

    wsManager.broadcast({
      type: 'strategy_triggered',
      data: { strategyId: strategy.id, strategyName: strategy.name, lampIds }
    })
  }

  private getState(strategyId: string): StrategyRuntimeState {
    if (!this.runtimeState[strategyId]) {
      this.runtimeState[strategyId] = {
        satisfiedCount: 0,
        lastTriggeredAt: 0,
        brightnessHistory: {},
      }
    }
    return this.runtimeState[strategyId]
  }

  private enrichStrategy(strategy: any): any {
    if (!strategy) return strategy
    return {
      ...strategy,
      conditions: typeof strategy.conditions === 'string' ? JSON.parse(strategy.conditions) : strategy.conditions,
      actions: typeof strategy.actions === 'string' ? JSON.parse(strategy.actions) : strategy.actions,
      targetGroupIds: typeof strategy.targetGroupIds === 'string' ? JSON.parse(strategy.targetGroupIds) : strategy.targetGroupIds,
      enabled: !!strategy.enabled,
    }
  }
}
