import { getDb } from '../database.js'
import { toCamel } from '../utils/transform.js'

export class AreaRepo {
  getAll(): any[] {
    const db = getDb()
    return db.prepare('SELECT * FROM areas ORDER BY created_at').all().map(toCamel)
  }

  getById(id: string): any | undefined {
    const db = getDb()
    const row = db.prepare('SELECT * FROM areas WHERE id = ?').get(id)
    return row ? toCamel(row) : undefined
  }

  getRoadsByAreaId(areaId: string): any[] {
    const db = getDb()
    return db.prepare('SELECT * FROM roads WHERE area_id = ? ORDER BY created_at').all(areaId).map(toCamel)
  }

  getGroupsByRoadId(roadId: string): any[] {
    const db = getDb()
    return db.prepare('SELECT * FROM lamp_groups WHERE road_id = ? ORDER BY created_at').all(roadId).map(toCamel)
  }
}
