import { getDb } from '../database.js'
import { toCamel } from '../utils/transform.js'

export class LampRepo {
  getAllWithArea(): any[] {
    const db = getDb()
    return db.prepare(
      `SELECT l.*, r.area_id, r.id as road_id FROM lamps l
       JOIN lamp_groups g ON l.group_id = g.id
       JOIN roads r ON g.road_id = r.id
       ORDER BY l.code`
    ).all().map(toCamel)
  }

  query(filters: { areaId?: string; roadId?: string; groupId?: string; status?: string; page?: number; pageSize?: number }): any[] {
    const db = getDb()
    let sql = `SELECT l.*, r.area_id, r.id as road_id FROM lamps l JOIN lamp_groups g ON l.group_id = g.id JOIN roads r ON g.road_id = r.id WHERE 1=1`
    const params: any[] = []
    if (filters.areaId) { sql += ` AND r.area_id = ?`; params.push(filters.areaId) }
    if (filters.roadId) { sql += ` AND r.id = ?`; params.push(filters.roadId) }
    if (filters.groupId) { sql += ` AND l.group_id = ?`; params.push(filters.groupId) }
    if (filters.status) { sql += ` AND l.status = ?`; params.push(filters.status) }
    sql += ` ORDER BY l.code`
    if (filters.page !== undefined && filters.pageSize !== undefined) {
      const offset = filters.page * filters.pageSize
      sql += ` LIMIT ? OFFSET ?`
      params.push(filters.pageSize, offset)
    }
    return db.prepare(sql).all(...params).map(toCamel)
  }

  count(filters: { areaId?: string; roadId?: string; groupId?: string; status?: string }): number {
    const db = getDb()
    let sql = `SELECT COUNT(*) as c FROM lamps l JOIN lamp_groups g ON l.group_id = g.id JOIN roads r ON g.road_id = r.id WHERE 1=1`
    const params: any[] = []
    if (filters.areaId) { sql += ` AND r.area_id = ?`; params.push(filters.areaId) }
    if (filters.roadId) { sql += ` AND r.id = ?`; params.push(filters.roadId) }
    if (filters.groupId) { sql += ` AND l.group_id = ?`; params.push(filters.groupId) }
    if (filters.status) { sql += ` AND l.status = ?`; params.push(filters.status) }
    return (db.prepare(sql).get(...params) as any).c
  }

  getById(id: string): any | undefined {
    const db = getDb()
    const row = db.prepare(
      `SELECT l.*, r.area_id, r.id as road_id FROM lamps l
       JOIN lamp_groups g ON l.group_id = g.id
       JOIN roads r ON g.road_id = r.id
       WHERE l.id = ?`
    ).get(id)
    return row ? toCamel(row) : undefined
  }

  getByGroupId(groupId: string): any[] {
    const db = getDb()
    return db.prepare(
      `SELECT l.*, r.area_id, r.id as road_id FROM lamps l
       JOIN lamp_groups g ON l.group_id = g.id
       JOIN roads r ON g.road_id = r.id
       WHERE l.group_id = ? ORDER BY l.code`
    ).all(groupId).map(toCamel)
  }

  updateStatus(id: string, data: Record<string, any>): void {
    const db = getDb()
    const sets: string[] = []
    const params: any[] = []
    const allowed = ['status', 'switch_state', 'brightness', 'current', 'voltage', 'fault_code', 'env_brightness', 'last_heartbeat']
    for (const [k, v] of Object.entries(data)) {
      if (allowed.includes(k)) {
        sets.push(`${k} = ?`)
        params.push(v)
      }
    }
    if (sets.length === 0) return
    sets.push("updated_at = datetime('now')")
    params.push(id)
    db.prepare(`UPDATE lamps SET ${sets.join(', ')} WHERE id = ?`).run(...params)
  }

  updateMany(ids: string[], data: Record<string, any>): void {
    const db = getDb()
    const stmt = db.prepare(
      `UPDATE lamps SET switch_state = ?, brightness = ?, status = ?, updated_at = datetime('now') WHERE id = ?`
    )
    const transaction = db.transaction(() => {
      for (const id of ids) {
        stmt.run(data.switchState ?? data.switch_state, data.brightness, data.status, id)
      }
    })
    transaction()
  }

  countByStatus(): Record<string, number> {
    const db = getDb()
    const rows = db.prepare('SELECT status, COUNT(*) as count FROM lamps GROUP BY status').all() as any[]
    const result: Record<string, number> = {}
    for (const row of rows) {
      result[row.status] = row.count
    }
    return result
  }

  getTotalCount(): number {
    const db = getDb()
    return (db.prepare('SELECT COUNT(*) as c FROM lamps').get() as any).c
  }

  getAllBasic(): any[] {
    const db = getDb()
    return db.prepare('SELECT * FROM lamps').all().map(toCamel)
  }
}
