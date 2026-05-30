import { getDb } from '../database.js'
import { toCamel } from '../utils/transform.js'
import { v4 as uuidv4 } from 'uuid'

export class WorkOrderRepo {
  query(filters: { status?: string; priority?: string }): any[] {
    const db = getDb()
    let sql = `SELECT wo.id, wo.fault_id, wo.lamp_id, wo.priority, wo.assignee, wo.status, wo.notes,
               wo.created_at, wo.updated_at, wo.completed_at,
               l.name as lamp_name, f.fault_code, f.description as fault_description
               FROM work_orders wo
               JOIN lamps l ON wo.lamp_id = l.id
               JOIN faults f ON wo.fault_id = f.id
               WHERE 1=1`
    const params: any[] = []
    if (filters.status) { sql += ' AND wo.status = ?'; params.push(filters.status) }
    if (filters.priority) { sql += ' AND wo.priority = ?'; params.push(filters.priority) }
    sql += ' ORDER BY wo.created_at DESC'
    return db.prepare(sql).all(...params).map(toCamel)
  }

  getById(id: string): any | undefined {
    const db = getDb()
    const row = db.prepare(
      `SELECT wo.id, wo.fault_id, wo.lamp_id, wo.priority, wo.assignee, wo.status, wo.notes,
       wo.created_at, wo.updated_at, wo.completed_at,
       l.name as lamp_name, f.fault_code, f.description as fault_description
       FROM work_orders wo
       JOIN lamps l ON wo.lamp_id = l.id
       JOIN faults f ON wo.fault_id = f.id
       WHERE wo.id = ?`
    ).get(id)
    return row ? toCamel(row) : undefined
  }

  create(data: Record<string, any>): any {
    const db = getDb()
    const id = uuidv4()
    db.prepare(
      `INSERT INTO work_orders (id, fault_id, lamp_id, priority, assignee, status, notes)
       VALUES (?, ?, ?, ?, ?, ?, ?)`
    ).run(id, data.faultId, data.lampId, data.priority || 'normal', data.assignee || null, 'created', data.notes || null)
    return this.getById(id)
  }

  update(id: string, data: Record<string, any>): any | undefined {
    const db = getDb()
    const sets: string[] = []
    const params: any[] = []
    if (data.status !== undefined) { sets.push('status = ?'); params.push(data.status) }
    if (data.assignee !== undefined) { sets.push('assignee = ?'); params.push(data.assignee) }
    if (data.priority !== undefined) { sets.push('priority = ?'); params.push(data.priority) }
    if (data.notes !== undefined) { sets.push('notes = ?'); params.push(data.notes) }
    if (data.status === 'completed') { sets.push('completed_at = ?'); params.push(new Date().toISOString()) }
    if (sets.length === 0) return this.getById(id)
    sets.push("updated_at = datetime('now')")
    params.push(id)
    db.prepare(`UPDATE work_orders SET ${sets.join(', ')} WHERE id = ?`).run(...params)
    return this.getById(id)
  }

  findByFaultId(faultId: string): any | undefined {
    const db = getDb()
    const row = db.prepare(
      `SELECT wo.id FROM work_orders wo WHERE wo.fault_id = ?`
    ).get(faultId)
    return row ? toCamel(row) : undefined
  }
}
