import { useLocation } from "react-router-dom"
import { useSystem } from "@/context/SystemContext"
import { ThemeToggle } from "@/components/ThemeToggle"
import { ShieldCheck, Activity, BarChart3, ListChecks, Network, Search, GitFork } from "lucide-react"

const pageTitles: Record<string, { title: string; icon: React.ElementType }> = {
  "/": { title: "Dashboard Overview", icon: Network },
  "/ids": { title: "IDS", icon: ShieldCheck },
  "/vapt": { title: "VAPT", icon: Search },
  "/network-map": { title: "Network Map", icon: GitFork },
  "/packets": { title: "Live Packet Monitor", icon: Activity },
  "/attacks": { title: "Attack Timeline", icon: ShieldCheck },
  "/checkpoints": { title: "Checkpoint Event Log", icon: ListChecks },
  "/evaluation": { title: "Performance & Results", icon: BarChart3 },
}
export function Header() {
  const { pathname } = useLocation()
  const { state } = useSystem()
  const page = pageTitles[pathname] ?? pageTitles["/"]
  const title = page.title
  const Icon = page.icon
  const status = {
    idle: { label: "Standby", tone: "border-border bg-muted/60 text-muted-foreground" },
    starting: { label: "Starting", tone: "border-blue-500/25 bg-blue-500/10 text-blue-700 dark:text-blue-400" },
    running: { label: "System active", tone: "border-blue-600/25 bg-blue-600/10 text-blue-800 dark:text-blue-500" },
    stopping: { label: "Stopping", tone: "border-blue-500/25 bg-blue-500/10 text-blue-700 dark:text-blue-400" },
    deploying: { label: "Deploying", tone: "border-blue-500/25 bg-blue-500/10 text-blue-700 dark:text-blue-400" },
    error: { label: "System error", tone: "border-rose-500/25 bg-rose-500/10 text-rose-700 dark:text-rose-300" },
  }[state]

  return (
    <div className="flex w-full items-center justify-between gap-4">
      <div className="min-w-0">
        <div className="flex items-center gap-2 mb-1">
          <div className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-[#2563eb] to-[#1e3a8a] text-white shadow-[0_8px_20px_-10px_rgba(37,99,235,.8)]">
            <Icon className="h-3 w-3" />
          </div>
          <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-muted-foreground sm:block">
            Security operations <span className="mx-1.5 h-3 w-px bg-border"></span> Control plane
          </p>
        </div>
        <h1 className="truncate text-base font-extrabold tracking-tight text-foreground md:text-lg">
          {title}
        </h1>
      </div>

      <div className="flex shrink-0 items-center gap-2">
        <div className={`flex items-center gap-2 rounded-xl border px-3 py-2 text-xs font-medium ${status.tone}`}>
          <span className={`h-2 w-2 rounded-full ${state === "running" ? "animate-pulse bg-blue-500" : state === "error" ? "bg-rose-500" : state === "starting" || state === "stopping" || state === "deploying" ? "animate-pulse bg-amber-500" : "bg-muted-foreground/50"}`} />
          <span className="hidden sm:inline">Runtime</span>
          <span>{status.label}</span>
        </div>
        <ThemeToggle />
      </div>
    </div>
  )
}
