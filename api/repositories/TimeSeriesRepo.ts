import { getDb } from '../database.js'
import { toCamel } from '../utils/transform.js'
import { v4 as uuidv4 } from 'uuid'

export class TimeSeriesRepo {
  insert(data: { lampId: string; metric: string; value: number; timestamp?: string }): void {
    const db = getDb()
    db.prepare(
      'INSERT INTO time_series (id, lamp_id, metric, value, timestamp) VALUES (?, ?, ?, ?, ?)'
    ).run(uuidv4(), data.lampId, data.metric, data.value, data.timestamp || new Date().toISOString())
  }

  insertBatch(records: { lampId: string; metric: string; value: number; timestamp: string }[]): void {
    const db = getDb()
    const stmt = db.prepare(
      'INSERT INTO time_series (id, lamp_id, metric, value, timestamp) VALUES (?, ?, ?, ?, ?)'
    )
    const transaction = db.transaction(() => {
      for (const r of records) {
        stmt.run(uuidv4(), r.lampId, r.metric, r.value, r.timestamp)
      }
    })
    transaction()
  }

  getByLampId(lampId: string, metric?: string, startTime?: string, endTime?: string): any[] {
    const db = getDb()
    let sql = 'SELECT * FROM time_series WHERE lamp_id = ?'
    const params: any[] = [lampId]
    if (metric) { sql += ' AND metric = ?'; params.push(metric) }
    if (startTime) { sql += ' AND timestamp >= ?'; params.push(startTime) }
    if (endTime) { sql += ' AND timestamp <= ?'; params.push(endTime) }
    sql += ' ORDER BY timestamp'
    return db.prepare(sql).all(...params).map(toCamel)
  }

  getAggregated(metric: string, startTime: string, endTime: string, granularity: string = 'hour'): any[] {
    const db = getDb()
    let dateFormat: string
    switch (granularity) {
      case 'day': dateFormat = '%Y-%m-%d'; break
      case 'hour': dateFormat = '%Y-%m-%d %H:00'; break
      default: dateFormat = '%Y-%m-%d %H:00'
    }
    const rows = db.prepare(
      `SELECT strftime('${dateFormat}', timestamp) as time_bucket, AVG(value) as avg_value, SUM(value) as sum_value, COUNT(*) as count
       FROM time_series
       WHERE metric = ? AND timestamp >= ? AND timestamp <= ?
       GROUP BY time_bucket
       ORDER BY time_bucket`
    ).all(metric, startTime, endTime) as any[]
    return rows.map((r: any) => ({
      timestamp: r.time_bucket,
      value: +r.avg_value.toFixed(2),
      sum: +r.sum_value.toFixed(2),
      count: r.count,
    }))
  }

  getEnergyByArea(areaId: string, startTime: string, endTime: string): any[] {
    const db = getDb()
    return db.prepare(
      `SELECT strftime('%Y-%m-%d', ts.timestamp) as date, SUM(ts.value) as total_value, a.name as area_name
       FROM time_series ts
       JOIN lamps l ON ts.lamp_id = l.id
       JOIN lamp_groups g ON l.group_id = g.id
       JOIN roads r ON g.road_id = r.id
       JOIN areas a ON r.area_id = a.id
       WHERE ts.metric = 'current' AND a.id = ? AND ts.timestamp >= ? AND ts.timestamp <= ?
       GROUP BY date, a.id
       ORDER BY date`
    ).all(areaId, startTime, endTime).map(toCamel)
  }

  getLatestByLampId(lampId: string): any[] {
    const db = getDb()
    return db.prepare(
      `SELECT * FROM time_series WHERE lamp_id = ? AND timestamp >= datetime('now', '-1 hour') ORDER BY timestamp DESC`
    ).all(lampId).map(toCamel)
  }

  getRecentNPoints(lampId: string, metric: string, n: number): any[] {
    const db = getDb()
    return db.prepare(
      `SELECT value, timestamp FROM time_series
       WHERE lamp_id = ? AND metric = ?
       ORDER BY timestamp DESC
       LIMIT ?`
    ).all(lampId, metric, n).map(toCamel)
  }
}
