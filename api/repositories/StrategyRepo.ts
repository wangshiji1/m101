import { getDb } from '../database.js'
import { toCamel } from '../utils/transform.js'
import { v4 as uuidv4 } from 'uuid'

export class StrategyRepo {
  getAll(filters?: { type?: string; enabled?: boolean }): any[] {
    const db = getDb()
    let sql = 'SELECT * FROM strategies WHERE 1=1'
    const params: any[] = []
    if (filters?.type) { sql += ' AND type = ?'; params.push(filters.type) }
    if (filters?.enabled !== undefined) { sql += ' AND enabled = ?'; params.push(filters.enabled ? 1 : 0) }
    sql += ' ORDER BY priority DESC, created_at'
    return db.prepare(sql).all(...params).map(toCamel)
  }

  getById(id: string): any | undefined {
    const db = getDb()
    const row = db.prepare('SELECT * FROM strategies WHERE id = ?').get(id)
    return row ? toCamel(row) : undefined
  }

  create(data: Record<string, any>): any {
    const db = getDb()
    const id = data.id || uuidv4()
    db.prepare(
      `INSERT INTO strategies (id, name, type, enabled, priority, conditions, actions, target_group_ids)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
    ).run(
      id, data.name, data.type, data.enabled ? 1 : 0, data.priority || 0,
      JSON.stringify(data.conditions), JSON.stringify(data.actions), JSON.stringify(data.targetGroupIds || [])
    )
    return this.getById(id)
  }

  update(id: string, data: Record<string, any>): any | undefined {
    const db = getDb()
    const sets: string[] = []
    const params: any[] = []
    if (data.name !== undefined) { sets.push('name = ?'); params.push(data.name) }
    if (data.type !== undefined) { sets.push('type = ?'); params.push(data.type) }
    if (data.enabled !== undefined) { sets.push('enabled = ?'); params.push(data.enabled ? 1 : 0) }
    if (data.priority !== undefined) { sets.push('priority = ?'); params.push(data.priority) }
    if (data.conditions !== undefined) { sets.push('conditions = ?'); params.push(JSON.stringify(data.conditions)) }
    if (data.actions !== undefined) { sets.push('actions = ?'); params.push(JSON.stringify(data.actions)) }
    if (data.targetGroupIds !== undefined) { sets.push('target_group_ids = ?'); params.push(JSON.stringify(data.targetGroupIds)) }
    if (sets.length === 0) return this.getById(id)
    sets.push("updated_at = datetime('now')")
    params.push(id)
    db.prepare(`UPDATE strategies SET ${sets.join(', ')} WHERE id = ?`).run(...params)
    return this.getById(id)
  }

  delete(id: string): boolean {
    const db = getDb()
    const result = db.prepare('DELETE FROM strategies WHERE id = ?').run(id)
    return result.changes > 0
  }

  toggle(id: string, enabled: boolean): any | undefined {
    const db = getDb()
    db.prepare("UPDATE strategies SET enabled = ?, updated_at = datetime('now') WHERE id = ?").run(enabled ? 1 : 0, id)
    return this.getById(id)
  }

  updateLastTriggered(id: string): void {
    const db = getDb()
    db.prepare("UPDATE strategies SET last_triggered = datetime('now'), updated_at = datetime('now') WHERE id = ?").run(id)
  }
}
