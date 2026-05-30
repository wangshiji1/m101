import { getDb } from '../database.js'
import { toCamel } from '../utils/transform.js'
import { v4 as uuidv4 } from 'uuid'

export class ControlLogRepo {
  insert(data: { lampId: string; action: string; brightness?: number; operator: string; result: string }): any {
    const db = getDb()
    const id = uuidv4()
    db.prepare(
      `INSERT INTO control_logs (id, lamp_id, action, brightness, operator, result, timestamp) VALUES (?, ?, ?, ?, ?, ?, ?)`
    ).run(id, data.lampId, data.action, data.brightness ?? null, data.operator, data.result, new Date().toISOString())
    return toCamel(db.prepare('SELECT * FROM control_logs WHERE id = ?').get(id))
  }

  getAll(filters?: { lampId?: string; startTime?: string; endTime?: string }): any[] {
    const db = getDb()
    let sql = 'SELECT * FROM control_logs WHERE 1=1'
    const params: any[] = []
    if (filters?.lampId) { sql += ' AND lamp_id = ?'; params.push(filters.lampId) }
    if (filters?.startTime) { sql += ' AND timestamp >= ?'; params.push(filters.startTime) }
    if (filters?.endTime) { sql += ' AND timestamp <= ?'; params.push(filters.endTime) }
    sql += ' ORDER BY timestamp DESC'
    return db.prepare(sql).all(...params).map(toCamel)
  }

  getByLampId(lampId: string): any[] {
    const db = getDb()
    return db.prepare('SELECT * FROM control_logs WHERE lamp_id = ? ORDER BY timestamp DESC').all(lampId).map(toCamel)
  }

  countByResult(startTime?: string, endTime?: string): Record<string, number> {
    const db = getDb()
    let sql = 'SELECT result, COUNT(*) as count FROM control_logs WHERE 1=1'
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
