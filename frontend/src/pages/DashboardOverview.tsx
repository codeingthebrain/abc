import { useEffect, useState } from "react"
import { Link } from "react-router-dom"
import {
  Activity,
  ArrowRight,
  Check,
  CircleDot,
  FileSearch,
  Network,
  Search,
  Server,
  Shield,
  ShieldCheck,
  ShieldEllipsis,
  Sparkles,
} from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { Card } from "@/components/ui/card"
import { getVaptReport, type VaptReport } from "@/services/api"
import { useSystem } from "@/context/SystemContext"
import "./DashboardOverview.css"

function getServiceCount(report: VaptReport) {
  return (report.hosts ?? []).reduce((total, host) => total + (host.services?.length ?? 0), 0)
}

function getFindingCount(report: VaptReport) {
  return (report.hosts ?? []).reduce(
    (total, host) => total + (host.services ?? []).filter((service) => service.vulnerability?.cve).length,
    0
  )
}

function getCriticalCount(report: VaptReport) {
  return (report.hosts ?? []).reduce(
    (total, host) =>
      total +
      (host.services ?? []).filter(
        (service) => service.vulnerability?.severity?.toUpperCase() === "CRITICAL"
      ).length,
    0
  )
}

export default function DashboardOverview() {
  const { state, networkConfig } = useSystem()
  const [vaptReport, setVaptReport] = useState<VaptReport | null>(null)

  useEffect(() => {
    let active = true
    getVaptReport()
      .then((report) => {
        if (active) setVaptReport(report)
      })
      .catch(() => {
        if (active) setVaptReport(null)
      })
    return () => {
      active = false
    }
  }, [])

  const idsRunning = state === "running"
  const idsTransitioning = state === "deploying" || state === "starting" || state === "stopping"
  const hasDeploymentLinkedReport = typeof vaptReport?.deployed_host_count === "number"
  const vaptServices = hasDeploymentLinkedReport && vaptReport ? getServiceCount(vaptReport) : null
  const vaptFindings = hasDeploymentLinkedReport && vaptReport ? getFindingCount(vaptReport) : null
  const vaptCritical = hasDeploymentLinkedReport && vaptReport ? getCriticalCount(vaptReport) : null

  return (
    <div className="page-wrap overview-page space-y-7 pb-8">
      <section className="overview-hero px-6 py-8 sm:px-9 sm:py-10 lg:px-11">
        <div className="pointer-events-none absolute inset-0 -z-10 overflow-hidden" aria-hidden="true">
          <div className="absolute -right-20 -top-40 h-[28rem] w-[28rem] rounded-full bg-blue-500/25 blur-[100px]" />
          <div className="absolute -bottom-48 left-[30%] h-[26rem] w-[26rem] rounded-full bg-cyan-400/10 blur-[100px]" />
          <div className="absolute inset-0 opacity-[0.12] [background-image:linear-gradient(rgba(255,255,255,.16)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,.16)_1px,transparent_1px)] [background-size:42px_42px] [mask-image:linear-gradient(to_bottom,black,transparent_85%)]" />
        </div>

        <div className="relative">
          <div className="mb-7 flex flex-wrap items-center justify-between gap-3">
            <div className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/[0.07] px-3 py-1.5 text-[10px] font-bold uppercase tracking-[0.18em] text-blue-100">
              <Sparkles className="h-3.5 w-3.5 text-cyan-300" />
              Unified security workspace
            </div>
            <div className="flex items-center gap-2 rounded-full border border-white/10 bg-black/10 px-3 py-1.5 text-xs text-blue-100/80">
              <span className={`h-2 w-2 rounded-full ${idsRunning ? "animate-pulse bg-emerald-400" : idsTransitioning ? "animate-pulse bg-amber-400" : "bg-slate-400"}`} />
              {idsRunning ? "IDS lab active" : idsTransitioning ? "IDS lab transitioning" : "IDS lab on standby"}
            </div>
          </div>

          <div className="max-w-3xl">
            <p className="text-sm font-semibold text-cyan-200">SECURITY OPERATIONS CENTER</p>
            <h1 className="mt-3 text-3xl font-black tracking-tight sm:text-4xl lg:text-[3.25rem] lg:leading-[1.08]">
              One workspace.
              <span className="block bg-gradient-to-r from-cyan-200 via-blue-200 to-white bg-clip-text text-transparent">
                Clearer security decisions.
              </span>
            </h1>
            <p className="mt-4 max-w-2xl text-sm leading-6 text-blue-100/75 sm:text-base">
              Monitor network threats with IDS or review exposure and CVE findings with VAPT. Choose a module to continue.
            </p>
          </div>

          <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-3 border-t border-white/10 pt-5 text-xs text-blue-100/70">
            <span className="inline-flex items-center gap-2">
              <Shield className="h-4 w-4 text-cyan-300" />
              Integrated security modules
            </span>
            <span className="inline-flex items-center gap-2">
              <Network className="h-4 w-4 text-cyan-300" />
              {networkConfig ? `${networkConfig.internalHosts} lab hosts configured` : "Project lab controls"}
            </span>
            <span className="inline-flex items-center gap-2">
              <CircleDot className="h-3.5 w-3.5 text-cyan-300" />
              {idsRunning ? "Monitoring active" : "Ready when you are"}
            </span>
          </div>
        </div>
      </section>

      <div className="flex flex-col gap-1">
        <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-primary">Your workspace</p>
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="text-2xl font-black tracking-tight text-foreground">Choose a security module</h2>
            <p className="mt-1 text-sm text-muted-foreground">Open a dedicated workspace for the task at hand.</p>
          </div>
          <span className="hidden items-center gap-2 text-xs font-medium text-muted-foreground sm:inline-flex">
            <Check className="h-4 w-4 text-emerald-500" />
            IDS and VAPT in one console
          </span>
        </div>
      </div>

      <div className="grid gap-5 xl:grid-cols-2">
        <Link
          to="/ids"
          className="group rounded-[24px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-500 focus-visible:ring-offset-4"
          aria-label="Open IDS dashboard"
        >
          <Card className="overview-module overview-module-ids h-full p-0">
            <div className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-cyan-500 via-teal-400 to-emerald-400" />
            <div className="absolute -right-12 -top-16 h-56 w-56 rounded-full bg-cyan-400/[0.09] blur-3xl transition-colors group-hover:bg-cyan-400/[0.16]" />
            <div className="relative flex h-full flex-col p-6 sm:p-8">
              <div className="flex items-start justify-between gap-4">
                <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-cyan-500 to-teal-700 text-white shadow-lg shadow-cyan-900/20">
                  <ShieldCheck className="h-7 w-7" />
                </div>
                <Badge
                  variant="outline"
                  className={idsRunning
                    ? "border-emerald-500/25 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
                    : idsTransitioning
                      ? "border-amber-500/25 bg-amber-500/10 text-amber-700 dark:text-amber-300"
                      : "border-border bg-muted/40 text-muted-foreground"}
                >
                  <span className={`mr-1.5 h-1.5 w-1.5 rounded-full ${idsRunning ? "bg-emerald-500" : idsTransitioning ? "animate-pulse bg-amber-500" : "bg-slate-400"}`} />
                  {idsRunning ? "Active" : idsTransitioning ? "In progress" : "Standby"}
                </Badge>
              </div>

              <div className="mt-8">
                <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-cyan-700 dark:text-cyan-300">Intrusion Detection System</p>
                <h3 className="mt-2 text-3xl font-black tracking-tight text-foreground">IDS</h3>
                <p className="mt-3 max-w-lg text-sm leading-6 text-muted-foreground">
                  Observe network activity, inspect detected threats, and follow your detection pipeline from one place.
                </p>
              </div>

              <div className="mt-auto pt-7">
                <div className="mb-5 grid grid-cols-2 gap-3">
                  <div className="rounded-2xl border border-border/70 bg-muted/20 p-3.5">
                    <div className="flex items-center gap-2 text-muted-foreground">
                      <Activity className="h-4 w-4 text-cyan-600 dark:text-cyan-300" />
                      <span className="text-[10px] font-semibold uppercase tracking-wide">Lab status</span>
                    </div>
                    <p className="mt-2 text-sm font-bold text-foreground">{idsRunning ? "Monitoring" : idsTransitioning ? "Transitioning" : "Ready to deploy"}</p>
                  </div>
                  <div className="rounded-2xl border border-border/70 bg-muted/20 p-3.5">
                    <div className="flex items-center gap-2 text-muted-foreground">
                      <Server className="h-4 w-4 text-cyan-600 dark:text-cyan-300" />
                      <span className="text-[10px] font-semibold uppercase tracking-wide">Lab hosts</span>
                    </div>
                    <p className="mt-2 text-sm font-bold text-foreground">
                      {networkConfig ? `${networkConfig.internalHosts} configured` : "Configure on launch"}
                    </p>
                  </div>
                </div>
                <div className="flex items-center justify-between border-t border-border/70 pt-4">
                  <span className="text-sm font-bold text-cyan-800 dark:text-cyan-300">Open IDS dashboard</span>
                  <span className="flex h-9 w-9 items-center justify-center rounded-full bg-cyan-600 text-white transition-transform duration-300 group-hover:translate-x-1">
                    <ArrowRight className="h-4 w-4" />
                  </span>
                </div>
              </div>
            </div>
          </Card>
        </Link>

        <Link
          to="/vapt"
          className="group rounded-[24px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-500 focus-visible:ring-offset-4"
          aria-label="Open VAPT dashboard"
        >
          <Card className="overview-module overview-module-vapt h-full p-0">
            <div className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-violet-500 via-indigo-500 to-blue-500" />
            <div className="absolute -right-12 -top-16 h-56 w-56 rounded-full bg-violet-400/[0.09] blur-3xl transition-colors group-hover:bg-violet-400/[0.16]" />
            <div className="relative flex h-full flex-col p-6 sm:p-8">
              <div className="flex items-start justify-between gap-4">
                <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-violet-500 to-indigo-700 text-white shadow-lg shadow-violet-900/20">
                  <FileSearch className="h-7 w-7" />
                </div>
                <Badge variant="outline" className={hasDeploymentLinkedReport
                  ? "border-blue-500/25 bg-blue-500/10 text-blue-700 dark:text-blue-300"
                  : "border-border bg-muted/40 text-muted-foreground"}
                >
                  <span className={`mr-1.5 h-1.5 w-1.5 rounded-full ${hasDeploymentLinkedReport ? "bg-blue-500" : "bg-slate-400"}`} />
                  {hasDeploymentLinkedReport ? "IDS report available" : vaptReport ? "IDS scan required" : "Assessment report"}
                </Badge>
              </div>

              <div className="mt-8">
                <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-violet-700 dark:text-violet-300">Vulnerability assessment</p>
                <h3 className="mt-2 text-3xl font-black tracking-tight text-foreground">VAPT</h3>
                <p className="mt-3 max-w-lg text-sm leading-6 text-muted-foreground">
                  Review assessed hosts, exposed services, and CVE findings from the saved vulnerability report.
                </p>
              </div>

              <div className="mt-auto pt-7">
                <div className="mb-5 grid grid-cols-3 gap-3">
                  <div className="rounded-2xl border border-border/70 bg-muted/20 p-3.5">
                    <div className="flex items-center gap-2 text-muted-foreground">
                      <Server className="h-4 w-4 text-violet-600 dark:text-violet-300" />
                      <span className="text-[10px] font-semibold uppercase tracking-wide">Hosts</span>
                    </div>
                    <p className="mt-2 text-lg font-black tabular-nums text-foreground">{hasDeploymentLinkedReport && vaptReport ? vaptReport.deployed_host_count : "—"}</p>
                  </div>
                  <div className="rounded-2xl border border-border/70 bg-muted/20 p-3.5">
                    <div className="flex items-center gap-2 text-muted-foreground">
                      <Search className="h-4 w-4 text-violet-600 dark:text-violet-300" />
                      <span className="text-[10px] font-semibold uppercase tracking-wide">Services</span>
                    </div>
                    <p className="mt-2 text-lg font-black tabular-nums text-foreground">{vaptServices ?? "—"}</p>
                  </div>
                  <div className="rounded-2xl border border-border/70 bg-muted/20 p-3.5">
                    <div className="flex items-center gap-2 text-muted-foreground">
                      <ShieldEllipsis className="h-4 w-4 text-violet-600 dark:text-violet-300" />
                      <span className="text-[10px] font-semibold uppercase tracking-wide">Findings</span>
                    </div>
                    <p className="mt-2 text-lg font-black tabular-nums text-foreground">
                      {vaptFindings ?? "—"}
                      {typeof vaptCritical === "number" && vaptCritical > 0 && (
                        <span className="ml-1.5 text-[10px] font-bold text-rose-600 dark:text-rose-300">
                          {vaptCritical} critical
                        </span>
                      )}
                    </p>
                  </div>
                </div>
                <div className="flex items-center justify-between border-t border-border/70 pt-4">
                  <span className="text-sm font-bold text-violet-800 dark:text-violet-300">Open VAPT dashboard</span>
                  <span className="flex h-9 w-9 items-center justify-center rounded-full bg-violet-600 text-white transition-transform duration-300 group-hover:translate-x-1">
                    <ArrowRight className="h-4 w-4" />
                  </span>
                </div>
              </div>
            </div>
          </Card>
        </Link>
      </div>

    </div>
  )
}
