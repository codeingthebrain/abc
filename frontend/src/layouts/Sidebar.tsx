import { NavLink } from "react-router-dom"
import {
  Network,
  Activity,
  BarChart3,
  ShieldCheck,
  ShieldAlert,
  ChevronRight,
  Radar,
  ListChecks,
  Search,
  GitFork,
  type LucideIcon,
} from "lucide-react"
import { Logo } from "@/components/Logo"
import { cn } from "@/lib/utils"

interface NavItem {
  icon: LucideIcon
  label: string
  desc: string
  to: string
  badge?: string
  glow: string
  tile: string
}

interface NavGroup {
  title: string
  items: NavItem[]
}

const navGroups: NavGroup[] = [
  {
    title: "Overview",
    items: [
      {
        icon: Network,
        label: "Dashboard Overview",
        desc: "Choose a security module",
        to: "/",
        tile: "from-[#2563eb] to-[#1e3a8a]",
        glow: "shadow-[0_10px_24px_-10px_rgba(37,99,235,.55)]",
      },
    ],
  },
  {
    title: "Security modules",
    items: [
      {
        icon: Search,
        label: "VAPT",
        desc: "Assessment report",
        to: "/vapt",
        tile: "from-[#7c3aed] to-[#4f46e5]",
        glow: "shadow-[0_10px_24px_-10px_rgba(124,58,237,.45)]",
      },
      {
        icon: ShieldCheck,
        label: "IDS",
        desc: "Intrusion detection",
        to: "/ids",
        tile: "from-[#0FA4AF] to-[#0b6f77]",
        glow: "shadow-[0_10px_24px_-10px_rgba(15,164,175,.55)]",
      },
      {
        icon: GitFork,
        label: "Network Map",
        desc: "Animated lab traffic",
        to: "/network-map",
        tile: "from-indigo-500 to-violet-600",
        glow: "shadow-[0_10px_24px_-10px_rgba(99,102,241,.55)]",
      },
    ],
  },
  {
    title: "Live monitor",
    items: [
      {
        icon: Activity,
        label: "Live Packets",
        desc: "Traffic stream",
        to: "/packets",
        badge: "LIVE",
        tile: "from-[#3b82f6] to-[#2563eb]",
        glow: "shadow-[0_10px_24px_-10px_rgba(59,130,246,.55)]",
      },
      {
        icon: ShieldAlert,
        label: "Attacks",
        desc: "Threat timeline",
        to: "/attacks",
        badge: "ALERTS",
        tile: "from-[#93c5fd] to-[#60a5fa]",
        glow: "shadow-[0_10px_24px_-10px_rgba(147,197,253,.55)]",
      },
      {
        icon: ListChecks,
        label: "Checkpoint Log",
        desc: "Pipeline event history",
        to: "/checkpoints",
        tile: "from-[#a5b4fc] to-[#60a5fa]",
        glow: "shadow-[0_10px_24px_-10px_rgba(165,180,252,.55)]",
      },
    ],
  },
  {
    title: "Intelligence",
    items: [
      {
        icon: BarChart3,
        label: "Evaluation",
        desc: "Metrics & results",
        to: "/evaluation",
        tile: "from-[#bfdbfe] to-[#3b82f6]",
        glow: "shadow-[0_10px_24px_-10px_rgba(59,130,246,.55)]",
      },
    ],
  },
]

export function Sidebar() {
  return (
    <div className="relative flex h-full flex-col overflow-hidden border-r border-blue-200/50 bg-gradient-to-b from-white via-blue-50/70 to-blue-50 text-slate-800 shadow-[8px_0_32px_-16px_rgba(37,99,235,.35)]">
      {/* light ambient glows */}
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          backgroundImage:
            "radial-gradient(circle at 20% 0%, rgba(37,99,235,.14) 0, transparent 45%), radial-gradient(circle at 90% 25%, rgba(59,130,246,.10) 0, transparent 40%), radial-gradient(circle at 50% 100%, rgba(99,102,241,.10) 0, transparent 45%)",
        }}
      />
      <div className="pipe-shimmer pointer-events-none absolute inset-0 opacity-30" />

      {/* brand */}
      <div className="relative flex items-center gap-3 border-b border-slate-200/70 px-5 pb-5 pt-6">
        <div className="relative">
          <div className="absolute -inset-1.5 rounded-2xl bg-gradient-to-br from-[#0FA4AF] via-cyan-400 to-violet-500 opacity-30 blur-md" />
          <div className="relative grid h-11 w-11 place-items-center rounded-2xl bg-gradient-to-br from-[#0FA4AF] to-[#0b6f77] text-white shadow-[0_12px_28px_-12px_rgba(15,164,175,.8)] ring-1 ring-white">
            <Logo className="h-7 w-7 shrink-0 brightness-0 invert" />
          </div>
          <span className="absolute -bottom-0.5 -right-0.5 flex h-3.5 w-3.5">
            <span className="absolute h-full w-full animate-ping rounded-full bg-blue-400 opacity-75" />
            <span className="relative h-3.5 w-3.5 rounded-full border-2 border-white bg-blue-500" />
          </span>
        </div>
        <div className="min-w-0">
          <span className="block bg-gradient-to-r from-[#0b6f77] via-[#0FA4AF] to-violet-600 bg-clip-text text-[16px] font-black leading-tight tracking-tight text-transparent">
            Adaptive IDS
          </span>
          <span className="mt-1 flex items-center gap-1.5 text-[9px] font-extrabold uppercase tracking-[0.2em] text-slate-500">
            <Radar className="h-3 w-3 animate-pulse" /> Security console
          </span>
        </div>
      </div>

      {/* nav groups */}
      <nav className="relative flex-1 space-y-5 overflow-y-auto px-3 py-2">
        {navGroups.map((group) => (
          <div key={group.title}>
            <div className="mb-1.5 flex items-center gap-2 px-2">
              <span className="text-[9px] font-extrabold uppercase tracking-[0.22em] text-slate-400">{group.title}</span>
              <span className="h-px flex-1 bg-gradient-to-r from-slate-200 to-transparent" />
            </div>
            <div className="space-y-1">
              {group.items.map((item) => (
                <NavLink key={item.to} to={item.to} end={item.to === "/"}>
                  {({ isActive }) => (
                    <span
                      className={cn(
                        "group relative flex w-full items-center gap-3 overflow-hidden rounded-xl border px-3 py-2.5 text-[13px] font-semibold transition-all duration-200",
                        isActive
                          ? "border-[#0FA4AF]/30 bg-white text-slate-900 shadow-[0_14px_34px_-16px_rgba(15,164,175,.5)]"
                          : "border-transparent text-slate-500 hover:translate-x-0.5 hover:border-slate-200 hover:bg-white/80 hover:text-slate-900 hover:shadow-sm"
                      )}
                    >
                      <span
                        className={cn(
                          "absolute left-0 top-1/2 h-8 w-1 -translate-y-1/2 rounded-r-full bg-gradient-to-b from-[#0FA4AF] to-violet-500 transition-all duration-200",
                          isActive ? "opacity-100" : "opacity-0 group-hover:opacity-50"
                        )}
                      />
                      <span
                        className={cn(
                          "grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-gradient-to-br text-white ring-1 ring-black/5 transition-transform duration-200 group-hover:scale-105",
                          item.tile,
                          isActive ? item.glow : "opacity-90"
                        )}
                      >
                        <item.icon className="h-4 w-4" />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="flex items-center gap-1.5 truncate">
                          {item.label}
                          {item.badge && (
                            <span
                              className={cn(
                                "rounded-full px-1.5 py-px text-[8px] font-black tracking-widest",
                                item.badge === "LIVE"
                                  ? "animate-pulse bg-blue-500/10 text-blue-600 ring-1 ring-blue-500/30"
                                  : item.badge === "ALERTS"
                                    ? "bg-blue-600/10 text-blue-600 ring-1 ring-blue-500/30"
                                    : "bg-blue-700/10 text-blue-700 ring-1 ring-blue-600/30"
                              )}
                            >
                              {item.badge}
                            </span>
                          )}
                        </span>
                        <span className={cn("block truncate text-[10px] font-medium", isActive ? "text-slate-500" : "text-slate-400")}>
                          {item.desc}
                        </span>
                      </span>
                      <ChevronRight
                        className={cn(
                          "h-3.5 w-3.5 shrink-0 transition-all duration-200",
                          isActive ? "translate-x-0 text-blue-600 opacity-100" : "-translate-x-1 text-slate-300 opacity-0 group-hover:translate-x-0 group-hover:opacity-70"
                        )}
                      />
                    </span>
                  )}
                </NavLink>
              ))}
            </div>
          </div>
        ))}
      </nav>
      {/* footer shield card */}
      <div className="relative p-3">
        <div className="relative overflow-hidden rounded-2xl border border-cyan-200/60 bg-white/90 p-3 shadow-[0_14px_34px_-18px_rgba(15,164,175,.5)] backdrop-blur-md">
          <div className="pointer-events-none absolute inset-x-0 top-0 h-0.5 bg-gradient-to-r from-[#0FA4AF] via-cyan-400 to-violet-500" />
          <div className="flex items-center gap-2.5">
            <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-gradient-to-br from-[#0FA4AF] to-[#0b6f77] text-white shadow-[0_10px_24px_-10px_rgba(15,164,175,.7)]">
              <ShieldCheck className="h-4 w-4" />
            </span>
            <div className="min-w-0">
              <p className="flex items-center gap-1.5 text-[11px] font-extrabold text-slate-800">
                <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-blue-500" />
                Shield active
              </p>
              <p className="truncate text-[10px] font-medium text-slate-500">Adaptive threat monitoring</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
