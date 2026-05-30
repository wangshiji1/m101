import { getDb } from '../database.js'
import { toCamel } from '../utils/transform.js'
import { v4 as uuidv4 } from 'uuid'

export class FaultRepo {
  query(filters: { status?: string; level?: string; areaId?: string }): any[] {
    const db = getDb()
    let sql = `SELECT f.id, f.lamp_id, f.type, f.level, f.fault_code, f.description, f.status, f.created_at, f.resolved_at,
               l.name as lamp_name, u.username as assignee
               FROM faults f
               JOIN lamps l ON f.lamp_id = l.id
               LEFT JOIN users u ON f.assignee_id = u.id
               JOIN lamp_groups g ON l.group_id = g.id
               JOIN roads r ON g.road_id = r.id
               WHERE 1=1`
    const params: any[] = []
    if (filters.status) { sql += ' AND f.status = ?'; params.push(filters.status) }
    if (filters.level) { sql += ' AND f.level = ?'; params.push(filters.level) }
    if (filters.areaId) { sql += ' AND r.area_id = ?'; params.push(filters.areaId) }
    sql += ' ORDER BY f.created_at DESC'
    return db.prepare(sql).all(...params).map(toCamel)
  }

  getById(id: string): any | undefined {
    const db = getDb()
    const row = db.prepare(
      `SELECT f.id, f.lamp_id, f.type, f.level, f.fault_code, f.description, f.status, f.created_at, f.resolved_at,
       l.name as lamp_name, u.username as assignee
       FROM faults f
       JOIN lamps l ON f.lamp_id = l.id
       LEFT JOIN users u ON f.assignee_id = u.id
       WHERE f.id = ?`
    ).get(id)
    return row ? toCamel(row) : undefined
  }

  create(data: Record<string, any>): any {
    const db = getDb()
    const id = uuidv4()
    db.prepare(
      `INSERT INTO faults (id, lamp_id, type, level, fault_code, description, status, assignee_id)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
    ).run(id, data.lampId, data.type, data.level, data.faultCode, data.description, data.status || 'pending', data.assigneeId || null)
    return this.getById(id)
  }

  update(id: string, data: Record<string, any>): any | undefined {
    const db = getDb()
    const sets: string[] = []
    const params: any[] = []
    if (data.status !== undefined) { sets.push('status = ?'); params.push(data.status) }
    if (data.assigneeId !== undefined) { sets.push('assignee_id = ?'); params.push(data.assigneeId) }
    if (data.resolvedAt !== undefined) { sets.push('resolved_at = ?'); params.push(data.resolvedAt) }
    if (sets.length === 0) return this.getById(id)
    params.push(id)
    db.prepare(`UPDATE faults SET ${sets.join(', ')} WHERE id = ?`).run(...params)
    return this.getById(id)
  }

  getStats(): any {
    const db = getDb()
    const byStatus = db.prepare('SELECT status, COUNT(*) as count FROM faults GROUP BY status').all() as any[]
    const byLevel = db.prepare('SELECT level, COUNT(*) as count FROM faults GROUP BY level').all() as any[]
    const total = (db.prepare('SELECT COUNT(*) as c FROM faults').get() as any).c
    const result: Record<string, number> = { total }
    for (const r of byStatus) result[r.status] = r.count
    for (const r of byLevel) result[r.level] = r.count
    return result
  }

  countByStatus(): Record<string, number> {
    const db = getDb()
    const rows = db.prepare('SELECT status, COUNT(*) as count FROM faults GROUP BY status').all() as any[]
    const result: Record<string, number> = {}
    for (const row of rows) result[row.status] = row.count
    return result
  }
}
