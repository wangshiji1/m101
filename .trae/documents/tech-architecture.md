## 1. 架构设计

```mermaid
graph TB
    subgraph "前端层"
        FE["React 前端<br/>Vite + Tailwind"]
    end
    subgraph "后端服务层"
        API["Express API 网关"]
        WS["WebSocket 服务"]
        STRATEGY["策略引擎"]
        COLLECTOR["数据采集服务"]
    end
    subgraph "数据层"
        SQLITE["SQLite<br/>设备/策略/用户"]
        TSDB["时序数据存储<br/>运行/能耗数据"]
    end
    subgraph "设备层"
        CTRL["照明控制器"]
        SENSOR["光感传感器"]
        TIMER["时控设备"]
    end

    FE --> API
    FE --> WS
    API --> STRATEGY
    API --> COLLECTOR
    COLLECTOR --> CTRL
    COLLECTOR --> SENSOR
    COLLECTOR --> TIMER
    STRATEGY --> CTRL
    API --> SQLITE
    API --> TSDB
    COLLECTOR --> TSDB
    WS --> FE
```

## 2. 技术说明

- **前端**：React@18 + TailwindCSS@3 + Vite + Zustand + Recharts
- **初始化工具**：vite-init
- **后端**：Express@4 + TypeScript（ESM 模式）
- **数据库**：SQLite（设备/策略/用户关系数据）+ 时序数据文件存储（JSON 文件模拟时序数据库）
- **实时通信**：WebSocket（设备状态推送、告警推送）
- **图标库**：lucide-react

## 3. 路由定义

| 路由 | 用途 |
|------|------|
| `/` | 总览仪表盘 |
| `/topology` | 设备拓扑与监控 |
| `/control` | 远程控制中心 |
| `/strategy` | 策略管理 |
| `/fault` | 故障中心 |
| `/report` | 数据报表 |

## 4. API 定义

### 4.1 设备管理

```typescript
interface Lamp {
  id: string
  name: string
  code: string
  areaId: string
  roadId: string
  groupId: string
  status: "online" | "offline" | "fault"
  switchState: boolean
  brightness: number
  current: number
  voltage: number
  faultCode: string | null
  lastHeartbeat: string
  createdAt: string
  updatedAt: string
}

interface Area {
  id: string
  name: string
  roads: Road[]
}

interface Road {
  id: string
  name: string
  areaId: string
  groups: LampGroup[]
}

interface LampGroup {
  id: string
  name: string
  roadId: string
  lamps: Lamp[]
}

// GET /api/areas - 获取分区树
// GET /api/lamps?areaId=&roadId=&groupId=&status= - 查询灯具
// GET /api/lamps/:id - 灯具详情
// GET /api/lamps/:id/realtime - 灯具实时数据
```

### 4.2 远程控制

```typescript
interface ControlCommand {
  lampIds: string[]
  action: "on" | "off" | "dim"
  brightness?: number
  operatorId: string
}

interface ControlLog {
  id: string
  lampId: string
  action: string
  brightness?: number
  operator: string
  result: "success" | "failed"
  timestamp: string
}

// POST /api/control - 下发控制指令
// GET /api/control/logs?lampId=&startTime=&endTime= - 控制日志
```

### 4.3 策略管理

```typescript
interface Strategy {
  id: string
  name: string
  type: "light" | "time"
  enabled: boolean
  priority: number
  conditions: LightCondition | TimeCondition
  actions: StrategyAction[]
  targetGroupIds: string[]
  lastTriggered: string | null
  createdAt: string
  updatedAt: string
}

interface LightCondition {
  type: "light"
  brightnessThreshold: number
  operator: "gt" | "lt"
}

interface TimeCondition {
  type: "time"
  startTime: string
  endTime: string
  weekdays: number[]
}

interface StrategyAction {
  action: "on" | "off" | "dim"
  brightness?: number
}

// GET /api/strategies?type=&enabled= - 策略列表
// POST /api/strategies - 创建策略
// PUT /api/strategies/:id - 更新策略
// DELETE /api/strategies/:id - 删除策略
// PATCH /api/strategies/:id/toggle - 启停策略
// GET /api/strategies/:id/logs - 策略执行记录
```

### 4.4 故障管理

```typescript
interface Fault {
  id: string
  lampId: string
  lampName: string
  type: string
  level: "critical" | "warning" | "info"
  faultCode: string
  description: string
  status: "pending" | "processing" | "resolved" | "closed"
  assignee: string | null
  createdAt: string
  resolvedAt: string | null
}

// GET /api/faults?status=&level=&areaId= - 故障列表
// PATCH /api/faults/:id - 更新故障状态/派单
// GET /api/faults/stats - 故障统计
```

### 4.5 数据报表

```typescript
interface TimeSeriesPoint {
  timestamp: string
  value: number
}

interface EnergyReport {
  areaId: string
  areaName: string
  totalKwh: number
  trend: TimeSeriesPoint[]
}

interface DeviceHealth {
  totalLamps: number
  onlineRate: number
  mtbf: number
  faultRateTrend: TimeSeriesPoint[]
}

// GET /api/reports/energy?areaId=&startDate=&endDate=&granularity= - 能耗报表
// GET /api/reports/operation?areaId=&startDate=&endDate= - 运行统计
// GET /api/reports/health?areaId= - 设备健康度
// GET /api/dashboard/overview - 仪表盘概览数据
```

### 4.6 WebSocket 事件

```typescript
// 服务端推送事件
type WSEvent =
  | { type: "lamp_status"; data: Partial<Lamp> & { id: string } }
  | { type: "fault_alert"; data: Fault }
  | { type: "strategy_triggered"; data: { strategyId: string; strategyName: string; lampIds: string[] } }
  | { type: "control_result"; data: ControlLog }
```

## 5. 服务端架构图

```mermaid
graph LR
    subgraph "Controller 层"
        AC["AreaController"]
        LC["LampController"]
        CC["ControlController"]
        SC["StrategyController"]
        FC["FaultController"]
        RC["ReportController"]
    end
    subgraph "Service 层"
        AS["AreaService"]
        LS["LampService"]
        CS["ControlService"]
        SS["StrategyService"]
        FS["FaultService"]
        RS["ReportService"]
        SimS["SimulatorService"]
    end
    subgraph "Repository 层"
        AR["AreaRepo"]
        LR["LampRepo"]
        SR["StrategyRepo"]
        FR["FaultRepo"]
        TR["TimeSeriesRepo"]
    end
    subgraph "数据层"
        DB["SQLite"]
        TS["时序数据文件"]
    end

    AC --> AS --> AR --> DB
    LC --> LS --> LR --> DB
    CC --> CS --> LR
    CS --> TR --> TS
    SC --> SS --> SR --> DB
    FC --> FS --> FR --> DB
    RC --> RS --> TR
    RS --> LR
    SimS --> LR
    SimS --> TR
```

## 6. 数据模型

### 6.1 数据模型定义

```mermaid
erDiagram
    Area ||--o{ Road : contains
    Road ||--o{ LampGroup : contains
    LampGroup ||--o{ Lamp : contains
    Lamp ||--o{ Fault : has
    Lamp ||--o{ ControlLog : has
    Lamp ||--o{ TimeSeriesData : has
    Strategy }o--o{ LampGroup : targets
    Strategy ||--o{ StrategyLog : triggers
    Fault }o--|| User : assigned_to

    Area {
        string id PK
        string name
        datetime createdAt
    }
    Road {
        string id PK
        string name
        string areaId FK
    }
    LampGroup {
        string id PK
        string name
        string roadId FK
    }
    Lamp {
        string id PK
        string name
        string code
        string groupId FK
        string status
        boolean switchState
        number brightness
        number current
        number voltage
        string faultCode
        number envBrightness
        datetime lastHeartbeat
    }
    Fault {
        string id PK
        string lampId FK
        string type
        string level
        string faultCode
        string description
        string status
        string assigneeId FK
        datetime createdAt
        datetime resolvedAt
    }
    Strategy {
        string id PK
        string name
        string type
        boolean enabled
        number priority
        string conditions
        string actions
        string targetGroupIds
        datetime lastTriggered
    }
    ControlLog {
        string id PK
        string lampId FK
        string action
        number brightness
        string operator
        string result
        datetime timestamp
    }
    StrategyLog {
        string id PK
        string strategyId FK
        string triggerCondition
        string result
        datetime timestamp
    }
    TimeSeriesData {
        string id PK
        string lampId FK
        string metric
        number value
        datetime timestamp
    }
    User {
        string id PK
        string username
        string role
    }
```

### 6.2 数据定义语言

```sql
CREATE TABLE users (
  id TEXT PRIMARY KEY,
  username TEXT NOT NULL UNIQUE,
  password TEXT NOT NULL,
  role TEXT NOT NULL CHECK(role IN ('admin', 'supervisor', 'operator')),
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE areas (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE roads (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  area_id TEXT NOT NULL REFERENCES areas(id),
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE lamp_groups (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  road_id TEXT NOT NULL REFERENCES roads(id),
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE lamps (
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
  last_heartbeat TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE faults (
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

CREATE TABLE strategies (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  type TEXT NOT NULL CHECK(type IN ('light', 'time')),
  enabled INTEGER NOT NULL DEFAULT 1,
  priority INTEGER NOT NULL DEFAULT 0,
  conditions TEXT NOT NULL,
  actions TEXT NOT NULL,
  target_group_ids TEXT NOT NULL,
  last_triggered TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE control_logs (
  id TEXT PRIMARY KEY,
  lamp_id TEXT NOT NULL REFERENCES lamps(id),
  action TEXT NOT NULL,
  brightness INTEGER,
  operator TEXT NOT NULL,
  result TEXT NOT NULL CHECK(result IN ('success', 'failed')),
  timestamp TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE strategy_logs (
  id TEXT PRIMARY KEY,
  strategy_id TEXT NOT NULL REFERENCES strategies(id),
  trigger_condition TEXT NOT NULL,
  result TEXT NOT NULL,
  timestamp TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE time_series (
  id TEXT PRIMARY KEY,
  lamp_id TEXT NOT NULL REFERENCES lamps(id),
  metric TEXT NOT NULL,
  value REAL NOT NULL,
  timestamp TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX idx_lamps_group ON lamps(group_id);
CREATE INDEX idx_lamps_status ON lamps(status);
CREATE INDEX idx_faults_lamp ON faults(lamp_id);
CREATE INDEX idx_faults_status ON faults(status);
CREATE INDEX idx_control_logs_lamp ON control_logs(lamp_id);
CREATE INDEX idx_control_logs_timestamp ON control_logs(timestamp);
CREATE INDEX idx_strategy_logs_strategy ON strategy_logs(strategy_id);
CREATE INDEX idx_time_series_lamp ON time_series(lamp_id);
CREATE INDEX idx_time_series_metric ON time_series(metric);
CREATE INDEX idx_time_series_timestamp ON time_series(timestamp);
```
