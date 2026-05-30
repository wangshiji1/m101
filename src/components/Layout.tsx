import { useState } from "react"
import { Outlet, NavLink, useLocation } from "react-router-dom"
import {
  LayoutDashboard,
  GitBranch,
  ToggleLeft,
  Settings,
  AlertTriangle,
  BarChart3,
  ChevronLeft,
  ChevronRight,
  Zap,
} from "lucide-react"

const navItems = [
  { to: "/", label: "仪表盘", icon: LayoutDashboard },
  { to: "/topology", label: "设备拓扑", icon: GitBranch },
  { to: "/control", label: "远程控制", icon: ToggleLeft },
  { to: "/strategy", label: "策略管理", icon: Settings },
  { to: "/fault", label: "故障中心", icon: AlertTriangle },
  { to: "/report", label: "数据报表", icon: BarChart3 },
]

export default function Layout() {
  const [collapsed, setCollapsed] = useState(false)
  const location = useLocation()

  return (
    <div className="flex h-screen w-screen overflow-hidden bg-background font-body">
      <aside
        className={`flex flex-col border-r transition-all duration-300 ${
          collapsed ? "w-16" : "w-64"
        }`}
        style={{
          backgroundColor: "rgba(15, 23, 42, 0.95)",
          borderColor: "rgba(0, 229, 160, 0.1)",
        }}
      >
        <div className="flex h-16 items-center gap-3 border-b px-4" style={{ borderColor: "rgba(0, 229, 160, 0.1)" }}>
          <Zap className="h-7 w-7 shrink-0 text-primary" />
          {!collapsed && (
            <span className="font-display text-lg font-bold tracking-wide text-primary whitespace-nowrap">
              智灯云控
            </span>
          )}
        </div>

        <nav className="flex-1 overflow-y-auto py-4">
          {navItems.map(({ to, label, icon: Icon }) => {
            const isActive =
              to === "/" ? location.pathname === "/" : location.pathname.startsWith(to)
            return (
              <NavLink
                key={to}
                to={to}
                className={`flex items-center gap-3 mx-2 px-3 py-2.5 rounded-lg transition-all duration-200 mb-1 ${
                  isActive
                    ? "bg-primary/10 text-primary"
                    : "text-slate-400 hover:bg-surfaceLight hover:text-slate-200"
                }`}
              >
                <Icon className={`h-5 w-5 shrink-0 ${isActive ? "text-primary" : ""}`} />
                {!collapsed && (
                  <span className="text-sm font-medium whitespace-nowrap">{label}</span>
                )}
              </NavLink>
            )
          })}
        </nav>

        <button
          onClick={() => setCollapsed(!collapsed)}
          className="flex h-12 items-center justify-center border-t text-slate-400 hover:text-primary transition-colors"
          style={{ borderColor: "rgba(0, 229, 160, 0.1)" }}
        >
          {collapsed ? <ChevronRight className="h-5 w-5" /> : <ChevronLeft className="h-5 w-5" />}
        </button>
      </aside>

      <main className="flex-1 overflow-auto bg-background">
        <Outlet />
      </main>
    </div>
  )
}
