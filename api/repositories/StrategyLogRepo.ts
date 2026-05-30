import { getDb } from '../database.js'
import { toCamel } from '../utils/transform.js'
import { v4 as uuidv4 } from 'uuid'

export class StrategyLogRepo {
  insert(data: { strategyId: string; triggerCondition: string; result: string }): any {
    const db = getDb()
    const id = uuidv4()
    db.prepare(
      `INSERT INTO strategy_logs (id, strategy_id, trigger_condition, result, timestamp) VALUES (?, ?, ?, ?, ?)`
    ).run(id, data.strategyId, data.triggerCondition, data.result, new Date().toISOString())
    return toCamel(db.prepare('SELECT * FROM strategy_logs WHERE id = ?').get(id))
  }

  getByStrategyId(strategyId: string): any[] {
    const db = getDb()
    return db.prepare('SELECT * FROM strategy_logs WHERE strategy_id = ? ORDER BY timestamp DESC').all(strategyId).map(toCamel)
  }

  countByResult(startTime?: string, endTime?: string): Record<string, number> {
    const db = getDb()
    let sql = 'SELECT result, COUNT(*) as count FROM strategy_logs WHERE 1=1'
    const params: any[] = []
    if (startTime) { sql += ' AND timestamp >= ?'; params.push(startTime) }
    if (endTime) { sql += ' AND timestamp <= ?'; params.push(endTime) }
    sql += ' GROUP BY result'
    const rows = db.prepare(sql).all(...params) as any[]
    const result: Record<string, number> = {}
    for (const r of rows) result[r.result] = r.count
    return result
  }
}
