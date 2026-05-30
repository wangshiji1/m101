import Database from 'better-sqlite3'
import path from 'path'
import fs from 'fs'
import { v4 as uuidv4 } from 'uuid'

const DB_PATH = path.join(process.cwd(), 'data', 'smartlight.db')
let db: Database.Database

export function getDb(): Database.Database {
  if (!db) throw new Error('Database not initialized')
  return db
}

export function initDatabase(): void {
  const dir = path.dirname(DB_PATH)
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true })
  db = new Database(DB_PATH)
  db.pragma('journal_mode = WAL')
  db.pragma('foreign_keys = ON')
  createTables()
  seedData()
}

function createTables(): void {
  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      username TEXT NOT NULL UNIQUE,
      password TEXT NOT NULL,
      role TEXT NOT NULL CHECK(role IN ('admin', 'supervisor', 'operator')),
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS areas (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS roads (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      area_id TEXT NOT NULL REFERENCES areas(id),
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS lamp_groups (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      road_id TEXT NOT NULL REFERENCES roads(id),
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS lamps (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      code TEXT NOT NULL UNIQUE,
      group_id TEXT NOT NULL REFERENCES lamp_groups(id),
      status TEXT NOT NULL DEFAULT 'offline' CHECK(status IN ('online', 'offline', 'fault')),
      switch_state INTEGER NOT NULL DEFAULT 0,
      brightness INTEGER NOT NULL DEFAULT 0,
      current REAL NOT NULL DEFAULT 0,
      voltage REAL NOT NULL DEFAULT 0,
      fault_code TEXT,
      env_brightness REAL NOT NULL DEFAULT 0,
      is_legacy INTEGER NOT NULL DEFAULT 0,
      last_heartbeat TEXT,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS faults (
      id TEXT PRIMARY KEY,
      lamp_id TEXT NOT NULL REFERENCES lamps(id),
      type TEXT NOT NULL,
      level TEXT NOT NULL CHECK(level IN ('critical', 'warning', 'info')),
      fault_code TEXT NOT NULL,
      description TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'pending' CHECK(status IN ('pending', 'processing', 'resolved', 'closed')),
      assignee_id TEXT REFERENCES users(id),
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      resolved_at TEXT
    );

    CREATE TABLE IF NOT EXISTS strategies (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      type TEXT NOT NULL CHECK(type IN ('light', 'time', 'schedule')),
      enabled INTEGER NOT NULL DEFAULT 1,
      priority INTEGER NOT NULL DEFAULT 0,
      conditions TEXT NOT NULL,
      actions TEXT NOT NULL,
      target_group_ids TEXT NOT NULL,
      last_triggered TEXT,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS control_logs (
      id TEXT PRIMARY KEY,
      lamp_id TEXT NOT NULL REFERENCES lamps(id),
      action TEXT NOT NULL,
      brightness INTEGER,
      operator TEXT NOT NULL,
      result TEXT NOT NULL CHECK(result IN ('success', 'failed')),
      timestamp TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS strategy_logs (
      id TEXT PRIMARY KEY,
      strategy_id TEXT NOT NULL REFERENCES strategies(id),
      trigger_condition TEXT NOT NULL,
      result TEXT NOT NULL,
      timestamp TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS time_series (
      id TEXT PRIMARY KEY,
      lamp_id TEXT NOT NULL REFERENCES lamps(id),
      metric TEXT NOT NULL,
      value REAL NOT NULL,
      timestamp TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS work_orders (
      id TEXT PRIMARY KEY,
      fault_id TEXT NOT NULL REFERENCES faults(id),
      lamp_id TEXT NOT NULL REFERENCES lamps(id),
      priority TEXT NOT NULL DEFAULT 'normal' CHECK(priority IN ('urgent', 'normal', 'low')),
      assignee TEXT,
      status TEXT NOT NULL DEFAULT 'created' CHECK(status IN ('created', 'assigned', 'in_progress', 'completed', 'cancelled')),
      notes TEXT,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now')),
      completed_at TEXT
    );

    CREATE INDEX IF NOT EXISTS idx_lamps_group ON lamps(group_id);
    CREATE INDEX IF NOT EXISTS idx_lamps_status ON lamps(status);
    CREATE INDEX IF NOT EXISTS idx_faults_lamp ON faults(lamp_id);
    CREATE INDEX IF NOT EXISTS idx_faults_status ON faults(status);
    CREATE INDEX IF NOT EXISTS idx_control_logs_lamp ON control_logs(lamp_id);
    CREATE INDEX IF NOT EXISTS idx_control_logs_timestamp ON control_logs(timestamp);
    CREATE INDEX IF NOT EXISTS idx_strategy_logs_strategy ON strategy_logs(strategy_id);
    CREATE INDEX IF NOT EXISTS idx_time_series_lamp ON time_series(lamp_id);
    CREATE INDEX IF NOT EXISTS idx_time_series_metric ON time_series(metric);
    CREATE INDEX IF NOT EXISTS idx_time_series_timestamp ON time_series(timestamp);
    CREATE INDEX IF NOT EXISTS idx_work_orders_fault ON work_orders(fault_id);
    CREATE INDEX IF NOT EXISTS idx_work_orders_status ON work_orders(status);
  `)
}

function seedData(): void {
  const count = (db.prepare('SELECT COUNT(*) as c FROM areas').get() as any).c
  if (count > 0) return

  const transaction = db.transaction(() => {
    const insertUser = db.prepare('INSERT INTO users (id, username, password, role) VALUES (?, ?, ?, ?)')
    const adminId = uuidv4()
    const supervisorId = uuidv4()
    const operatorId = uuidv4()
    insertUser.run(adminId, 'admin', 'admin123', 'admin')
    insertUser.run(supervisorId, 'supervisor', 'super123', 'supervisor')
    insertUser.run(operatorId, 'operator', 'oper123', 'operator')

    const insertArea = db.prepare('INSERT INTO areas (id, name) VALUES (?, ?)')
    const insertRoad = db.prepare('INSERT INTO roads (id, name, area_id) VALUES (?, ?, ?)')
    const insertGroup = db.prepare('INSERT INTO lamp_groups (id, name, road_id) VALUES (?, ?, ?)')
    const insertLamp = db.prepare(
      `INSERT INTO lamps (id, name, code, group_id, status, switch_state, brightness, current, voltage, fault_code, env_brightness, is_legacy, last_heartbeat)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    )

    const areaData = [
      { name: '东区', prefix: 'E' },
      { name: '西区', prefix: 'W' },
      { name: '南区', prefix: 'S' },
    ]

    const allLampIds: string[] = []
    const allGroupIds: string[] = []
    const now = new Date().toISOString()

    for (const area of areaData) {
      const areaId = uuidv4()
      insertArea.run(areaId, area.name)

      for (let ri = 1; ri <= 2; ri++) {
        const roadId = uuidv4()
        insertRoad.run(roadId, `${area.name}${ri}路`, areaId)

        for (let gi = 0; gi < 2; gi++) {
          const groupId = uuidv4()
          const groupLetter = String.fromCharCode(65 + gi)
          insertGroup.run(groupId, `${groupLetter}组`, roadId)
          allGroupIds.push(groupId)

          const lampCount = [5, 4, 6][(ri * 2 + gi) % 3]
          for (let li = 1; li <= lampCount; li++) {
            const lampId = uuidv4()
            const code = `${area.prefix}-${String(ri).padStart(2, '0')}-${groupLetter}-${String(li).padStart(3, '0')}`
            const rand = Math.random()
            const status = rand > 0.15 ? 'online' : (rand > 0.05 ? 'offline' : 'fault')
            const switchState = status === 'online' ? 1 : 0
            const brightness = switchState ? Math.floor(Math.random() * 60 + 40) : 0
            const current = switchState ? +(Math.random() * 1.5 + 0.3).toFixed(2) : 0
            const voltage = switchState ? +(Math.random() * 20 + 210).toFixed(2) : 0
            const envBrightness = +(Math.random() * 100).toFixed(2)
            const faultCode = status === 'fault' ? 'E' + Math.floor(Math.random() * 900 + 100) : null
            const isLegacy = Math.random() < 0.15 ? 1 : 0
            insertLamp.run(lampId, `${code}号灯`, code, groupId, status, switchState, brightness, current, voltage, faultCode, envBrightness, isLegacy, now)
            allLampIds.push(lampId)
          }
        }
      }
    }

    const insertStrategy = db.prepare(
      `INSERT INTO strategies (id, name, type, enabled, priority, conditions, actions, target_group_ids) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
    )

    const lightOnStrategyId = uuidv4()
    insertStrategy.run(
      lightOnStrategyId,
      '光控策略-低光照自动开灯',
      'light', 1, 10,
      JSON.stringify({ type: 'light', brightnessThreshold: 30, operator: 'lt' }),
      JSON.stringify([{ action: 'on' }]),
      JSON.stringify(allGroupIds.slice(0, 6))
    )

    const lightOffStrategyId = uuidv4()
    insertStrategy.run(
      lightOffStrategyId,
      '光控策略-高光照自动关灯',
      'light', 1, 9,
      JSON.stringify({ type: 'light', brightnessThreshold: 80, operator: 'gt' }),
      JSON.stringify([{ action: 'off' }]),
      JSON.stringify(allGroupIds.slice(0, 6))
    )

    const timeNightId = uuidv4()
    insertStrategy.run(
      timeNightId,
      '时控策略-夜间自动调光',
      'time', 1, 8,
      JSON.stringify({ type: 'time', startTime: '18:00', endTime: '06:00', weekdays: [0, 1, 2, 3, 4, 5, 6] }),
      JSON.stringify([{ action: 'dim', brightness: 60 }]),
      JSON.stringify(allGroupIds.slice(6))
    )

    const timeLateId = uuidv4()
    insertStrategy.run(
      timeLateId,
      '时控策略-深夜节能模式',
      'time', 0, 7,
      JSON.stringify({ type: 'time', startTime: '23:00', endTime: '05:00', weekdays: [0, 1, 2, 3, 4, 5, 6] }),
      JSON.stringify([{ action: 'dim', brightness: 30 }]),
      JSON.stringify(allGroupIds)
    )

    const scheduleId = uuidv4()
    insertStrategy.run(
      scheduleId,
      '分时段节能调光',
      'schedule', 1, 12,
      JSON.stringify({
        type: 'schedule',
        weekdays: [0, 1, 2, 3, 4, 5, 6],
        segments: [
          { startTime: '18:00', endTime: '21:00', brightness: 100 },
          { startTime: '21:00', endTime: '23:00', brightness: 70 },
          { startTime: '23:00', endTime: '03:00', brightness: 40 },
          { startTime: '03:00', endTime: '06:00', brightness: 30 },
        ]
      }),
      JSON.stringify([{ action: 'dim', brightness: 70 }]),
      JSON.stringify(allGroupIds.slice(0, 6))
    )

    const insertFault = db.prepare(
      `INSERT INTO faults (id, lamp_id, type, level, fault_code, description, status, assignee_id, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
    )

    const faultLamps = db.prepare(
      `SELECT l.id, l.name, l.fault_code, l.group_id FROM lamps l WHERE l.status = 'fault' LIMIT 5`
    ).all() as any[]

    const faultTypes = ['灯具故障', '通信异常', '电源故障', '控制器异常']
    const faultDescriptions = ['灯具无法正常开关', '设备通信超时', '供电电压异常', '控制器响应失败']
    const faultLevels: ('critical' | 'warning' | 'info')[] = ['critical', 'warning', 'info']

    const faultIds: string[] = []

    for (let i = 0; i < faultLamps.length; i++) {
      const fl = faultLamps[i]
      const faultId = uuidv4()
      faultIds.push(faultId)
      insertFault.run(
        faultId, fl.id, faultTypes[i % faultTypes.length],
        faultLevels[i % faultLevels.length],
        fl.fault_code || 'E001',
        faultDescriptions[i % faultDescriptions.length],
        i === 0 ? 'resolved' : (i === 1 ? 'processing' : 'pending'),
        i === 0 ? supervisorId : (i === 1 ? operatorId : null),
        new Date(Date.now() - (i + 1) * 3600000 * 6).toISOString()
      )
    }

    const insertWorkOrder = db.prepare(
      `INSERT INTO work_orders (id, fault_id, lamp_id, priority, assignee, status, notes, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
    )
    const woPriorities: ('urgent' | 'normal' | 'low')[] = ['urgent', 'normal', 'low']
    const woAssignees = ['张师傅', '李工', '王工']
    for (let i = 0; i < faultIds.length; i++) {
      insertWorkOrder.run(
        uuidv4(), faultIds[i], faultLamps[i].id,
        woPriorities[i % woPriorities.length],
        i < 2 ? woAssignees[i] : null,
        i === 0 ? 'completed' : (i === 1 ? 'in_progress' : 'created'),
        i === 0 ? '灯具已更换修复' : null,
        new Date(Date.now() - (i + 1) * 3600000 * 5).toISOString()
      )
    }

    const onlineLamps = db.prepare(
      `SELECT id FROM lamps WHERE status = 'online'`
    ).all() as any[]

    const insertControlLog = db.prepare(
      `INSERT INTO control_logs (id, lamp_id, action, brightness, operator, result, timestamp) VALUES (?, ?, ?, ?, ?, ?, ?)`
    )

    const actions = ['on', 'off', 'dim']
    const operators = ['admin', 'supervisor', 'operator']
    for (let i = 0; i < 15; i++) {
      const lamp = onlineLamps[Math.floor(Math.random() * onlineLamps.length)]
      const action = actions[Math.floor(Math.random() * actions.length)]
      insertControlLog.run(
        uuidv4(), lamp.id, action,
        action === 'dim' ? Math.floor(Math.random() * 60 + 30) : (action === 'on' ? 100 : null),
        operators[Math.floor(Math.random() * operators.length)],
        Math.random() > 0.1 ? 'success' : 'failed',
        new Date(Date.now() - Math.floor(Math.random() * 86400000)).toISOString()
      )
    }

    const insertStrategyLog = db.prepare(
      `INSERT INTO strategy_logs (id, strategy_id, trigger_condition, result, timestamp) VALUES (?, ?, ?, ?, ?)`
    )
    const strategyIds = [lightOnStrategyId, lightOffStrategyId, timeNightId, timeLateId]
    const triggerConditions = [
      '环境亮度 25% < 阈值 30%',
      '环境亮度 85% > 阈值 80%',
      '当前时间 18:30 在 18:00-06:00 范围内',
      '当前时间 23:15 在 23:00-05:00 范围内',
    ]
    for (let i = 0; i < 8; i++) {
      const si = i % 4
      insertStrategyLog.run(
        uuidv4(), strategyIds[si],
        triggerConditions[si],
        Math.random() > 0.15 ? 'success' : 'partial_failure',
        new Date(Date.now() - Math.floor(Math.random() * 172800000)).toISOString()
      )
    }

    const insertTs = db.prepare(
      `INSERT INTO time_series (id, lamp_id, metric, value, timestamp) VALUES (?, ?, ?, ?, ?)`
    )
    const nowMs = Date.now()
    for (const lamp of onlineLamps) {
      for (let h = 0; h < 24; h++) {
        const ts = new Date(nowMs - h * 3600000).toISOString()
        insertTs.run(uuidv4(), lamp.id, 'brightness', Math.floor(Math.random() * 60 + 40), ts)
        if (h % 4 === 0) {
          insertTs.run(uuidv4(), lamp.id, 'current', +(Math.random() * 1.5 + 0.3).toFixed(2), ts)
          insertTs.run(uuidv4(), lamp.id, 'voltage', +(Math.random() * 20 + 210).toFixed(2), ts)
        }
      }
    }
  })

  transaction()
}
