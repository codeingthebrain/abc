import { useEffect, useState } from "react"
import {
  AlertTriangle,
  CheckCircle2,
  Download,
  ExternalLink,
  FileSearch,
  RefreshCw,
  Search,
  Server,
  ShieldAlert,
  ShieldCheck,
  LoaderCircle,
} from "lucide-react"
import { jsPDF } from "jspdf"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { getVaptReport, getVaptScanStatus, startVaptScan, type VaptReport, type VaptService } from "@/services/api"
import { useSystem } from "@/context/SystemContext"

const severityOrder = ["CRITICAL", "HIGH", "MEDIUM", "LOW"] as const
type FindingSeverity = (typeof severityOrder)[number]

function getSeverity(service: VaptService): FindingSeverity | "UNKNOWN" {
  const severity = service.vulnerability?.severity?.toUpperCase()
  return severityOrder.includes(severity as FindingSeverity) ? (severity as FindingSeverity) : "UNKNOWN"
}

function severityStyle(severity: string) {
  switch (severity) {
    case "CRITICAL":
      return {
        badge: "border-rose-200 bg-rose-600 text-white dark:border-rose-800 dark:bg-rose-700",
        accent: "bg-rose-600",
        text: "text-rose-700 dark:text-rose-300",
        tint: "bg-rose-50 dark:bg-rose-950/20",
      }
    case "HIGH":
      return {
        badge: "border-orange-200 bg-orange-500 text-white dark:border-orange-800 dark:bg-orange-700",
        accent: "bg-orange-500",
        text: "text-orange-700 dark:text-orange-300",
        tint: "bg-orange-50 dark:bg-orange-950/20",
      }
    case "MEDIUM":
      return {
        badge: "border-amber-200 bg-amber-500 text-white dark:border-amber-800 dark:bg-amber-700",
        accent: "bg-amber-500",
        text: "text-amber-700 dark:text-amber-300",
        tint: "bg-amber-50 dark:bg-amber-950/20",
      }
    case "LOW":
      return {
        badge: "border-emerald-200 bg-emerald-600 text-white dark:border-emerald-800 dark:bg-emerald-700",
        accent: "bg-emerald-600",
        text: "text-emerald-700 dark:text-emerald-300",
        tint: "bg-emerald-50 dark:bg-emerald-950/20",
      }
    default:
      return {
        badge: "border-slate-200 bg-slate-500 text-white dark:border-slate-700 dark:bg-slate-600",
        accent: "bg-slate-500",
        text: "text-muted-foreground",
        tint: "bg-muted/40",
      }
  }
}

function formatScanTime(value?: string) {
  if (!value) return "Unknown"
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? value : date.toLocaleString()
}

function errorMessage(cause: unknown, fallback: string) {
  if (cause instanceof Error) return cause.message
  if (cause && typeof cause === "object" && "message" in cause && typeof cause.message === "string") {
    return cause.message
  }
  return fallback
}

function serviceTitle(service: VaptService) {
  return service.service?.toUpperCase() || "Unknown service"
}

function serviceProduct(service: VaptService) {
  return [service.product, service.version].filter(Boolean).join(" ") || "Version not identified"
}

type ServiceRow = { host: string; service: VaptService }

function downloadTextFile(content: string, filename: string, mimeType: string) {
  const url = URL.createObjectURL(new Blob([content], { type: mimeType }))
  const link = document.createElement("a")
  link.href = url
  link.download = filename
  document.body.append(link)
  link.click()
  link.remove()
  URL.revokeObjectURL(url)
}

function csvCell(value: unknown) {
  const text = value == null ? "" : String(value)
  return `"${text.replaceAll('"', '""')}"`
}

function buildCsv(rows: ServiceRow[]) {
  const columns = [
    "host", "port", "protocol", "service", "product", "version",
    "cve", "severity", "cvss", "mitre_tactic", "mitre_tactic_id", "nvd_link",
  ]
  const records = rows.map(({ host, service }) => [
    host,
    service.port,
    service.protocol,
    service.service,
    service.product,
    service.version,
    service.vulnerability?.cve,
    service.vulnerability?.severity,
    service.vulnerability?.cvss,
    service.mitre_attack?.tactic,
    service.mitre_attack?.tactic_id,
    service.vulnerability?.nvd_link,
  ])
  return [columns, ...records].map((record) => record.map(csvCell).join(",")).join("\r\n")
}

function buildTextReport(report: VaptReport, rows: ServiceRow[]) {
  const findings = rows.filter(({ service }) => Boolean(service.vulnerability?.cve))
  const severityCounts = severityOrder.map((severity) =>
    `${severity}: ${findings.filter(({ service }) => getSeverity(service) === severity).length}`
  )
  const serviceDetails = rows.map(({ host, service }) => {
    const vulnerability = service.vulnerability
    return [
      `${serviceTitle(service)} on ${host}:${service.port ?? "—"}/${(service.protocol ?? "tcp").toUpperCase()}`,
      `  Product: ${serviceProduct(service)}`,
      `  Finding: ${vulnerability?.cve ?? "No matched CVE"}${vulnerability?.severity ? ` (${vulnerability.severity})` : ""}`,
      `  CVSS: ${typeof vulnerability?.cvss === "number" ? vulnerability.cvss.toFixed(1) : "N/A"}`,
      `  MITRE tactic: ${service.mitre_attack?.tactic ?? "N/A"} (${service.mitre_attack?.tactic_id ?? "N/A"})`,
    ].join("\n")
  })

  return [
    "NETWORK VAPT REPORT",
    "Vulnerability Assessment and Penetration Testing Report",
    "",
    `Report: ${report.scan_name || "Saved assessment"}`,
    `Generated: ${formatScanTime(report.scan_time)}`,
    `Target: ${report.target || "Not specified"}`,
    `Hosts assessed: ${report.deployed_host_count ?? report.total_hosts ?? report.hosts?.length ?? 0}`,
    `Open ports/services: ${rows.length}`,
    `Matched vulnerabilities: ${findings.length}`,
    ...severityCounts,
    "",
    "SERVICE INVENTORY AND FINDINGS",
    "",
    ...(serviceDetails.length ? serviceDetails : ["No services were reported."]),
    "",
    "Assessment mode: scan-only; exploitation was not performed.",
  ].join("\n")
}

function downloadPdfReport(report: VaptReport, rows: ServiceRow[]) {
  const pdf = new jsPDF({ unit: "mm", format: "a4" })
  const pageWidth = pdf.internal.pageSize.getWidth()
  const pageHeight = pdf.internal.pageSize.getHeight()
  const margin = 16
  const contentWidth = pageWidth - margin * 2
  const findings = rows.filter(({ service }) => Boolean(service.vulnerability?.cve))
  const hostCount = report.deployed_host_count ?? report.total_hosts ?? report.hosts?.length ?? 0

  const drawHeader = (continuation = false) => {
    pdf.setFillColor(17, 19, 41)
    pdf.rect(0, 0, pageWidth, 34, "F")
    pdf.setTextColor(255, 255, 255)
    pdf.setFont("helvetica", "bold")
    pdf.setFontSize(18)
    pdf.text(continuation ? "VAPT Report (continued)" : "Network VAPT Report", margin, 15)
    pdf.setFont("helvetica", "normal")
    pdf.setFontSize(9)
    pdf.setTextColor(205, 211, 230)
    pdf.text("Vulnerability Assessment and Penetration Testing", margin, 23)
    pdf.text(`Generated ${formatScanTime(report.scan_time)}`, margin, 29)
  }

  drawHeader()
  let y = 43
  pdf.setTextColor(35, 40, 58)
  pdf.setFont("helvetica", "bold")
  pdf.setFontSize(11)
  pdf.text(report.scan_name || "Saved assessment", margin, y)
  y += 6
  pdf.setFont("helvetica", "normal")
  pdf.setFontSize(9)
  const metadata = pdf.splitTextToSize(`Target: ${report.target || "Not specified"}`, contentWidth)
  pdf.text(metadata, margin, y)
  y += metadata.length * 4.5 + 5

  const stats = [
    [`${hostCount}`, "Hosts assessed"],
    [`${rows.length}`, "Services"],
    [`${findings.length}`, "Vulnerabilities"],
  ]
  const gap = 4
  const statWidth = (contentWidth - gap * 2) / stats.length
  stats.forEach(([value, label], index) => {
    const x = margin + index * (statWidth + gap)
    pdf.setFillColor(242, 245, 250)
    pdf.roundedRect(x, y, statWidth, 18, 2, 2, "F")
    pdf.setTextColor(44, 58, 97)
    pdf.setFont("helvetica", "bold")
    pdf.setFontSize(12)
    pdf.text(value, x + 4, y + 8)
    pdf.setFont("helvetica", "normal")
    pdf.setFontSize(8)
    pdf.setTextColor(95, 103, 120)
    pdf.text(label, x + 4, y + 14)
  })
  y += 27

  pdf.setTextColor(35, 40, 58)
  pdf.setFont("helvetica", "bold")
  pdf.setFontSize(11)
  pdf.text("Service inventory and findings", margin, y)
  y += 7

  rows.forEach(({ host, service }) => {
    const vulnerability = service.vulnerability
    const cve = vulnerability?.cve ?? "No matched CVE"
    const details = [
      `${serviceTitle(service)} | ${host}:${service.port ?? "—"}/${(service.protocol ?? "tcp").toUpperCase()}`,
      `Finding: ${cve}${vulnerability?.severity ? ` (${vulnerability.severity})` : ""} | CVSS ${typeof vulnerability?.cvss === "number" ? vulnerability.cvss.toFixed(1) : "N/A"}`,
      `Product: ${serviceProduct(service)}`,
      `MITRE tactic: ${service.mitre_attack?.tactic ?? "N/A"} (${service.mitre_attack?.tactic_id ?? "N/A"})`,
    ]
    const wrapped = details.flatMap((line) => pdf.splitTextToSize(line, contentWidth - 10))
    const cardHeight = 8 + wrapped.length * 4.5
    if (y + cardHeight > pageHeight - 18) {
      pdf.addPage()
      drawHeader(true)
      y = 44
    }
    pdf.setFillColor(248, 249, 252)
    pdf.setDrawColor(225, 229, 238)
    pdf.roundedRect(margin, y, contentWidth, cardHeight, 2, 2, "FD")
    pdf.setTextColor(45, 50, 68)
    pdf.setFont("helvetica", "normal")
    pdf.setFontSize(8.5)
    pdf.text(wrapped, margin + 5, y + 6)
    y += cardHeight + 3
  })

  const pageCount = pdf.getNumberOfPages()
  for (let page = 1; page <= pageCount; page += 1) {
    pdf.setPage(page)
    pdf.setFont("helvetica", "normal")
    pdf.setFontSize(8)
    pdf.setTextColor(120, 126, 140)
    pdf.text("Scan-only assessment | No exploitation performed", margin, pageHeight - 8)
    pdf.text(`Page ${page} of ${pageCount}`, pageWidth - margin, pageHeight - 8, { align: "right" })
  }

  const filenameDate = (report.scan_time || new Date().toISOString()).slice(0, 10)
  pdf.save(`vapt-report-${filenameDate}.pdf`)
}

function InfoCell({ label, value, emphasis = false }: { label: string; value: string; emphasis?: boolean }) {
  return (
    <div className="min-w-0">
      <p className="text-[10px] font-medium text-muted-foreground">{label}</p>
      <p className={`mt-0.5 truncate text-xs ${emphasis ? "font-bold text-foreground" : "font-semibold text-foreground"}`} title={value}>
        {value}
      </p>
    </div>
  )
}

function FindingCard({ host, service }: { host: string; service: VaptService }) {
  const vulnerability = service.vulnerability
  const cve = vulnerability?.cve
  if (!cve) return null

  const severity = getSeverity(service)
  const style = severityStyle(severity)
  const validCve = /^CVE-\d{4}-\d+$/i.test(cve)
  const nvdUrl = validCve
    ? vulnerability?.nvd_link ?? `https://nvd.nist.gov/vuln/detail/${encodeURIComponent(cve)}`
    : undefined
  const mitre = service.mitre_attack

  return (
    <article className="overflow-hidden rounded-xl border border-border/70 bg-card shadow-sm transition-shadow hover:shadow-md">
      <div className="flex min-w-0">
        <div className={`w-2 shrink-0 ${style.accent}`} aria-hidden="true" />
        <div className="min-w-0 flex-1 p-4 sm:p-5">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="flex min-w-0 items-start gap-3">
              <Badge className={`mt-0.5 shrink-0 rounded-md px-2.5 py-1 text-[10px] font-extrabold ${style.badge}`}>
                {severity}
              </Badge>
              <div className="min-w-0">
                {nvdUrl ? (
                  <a
                    href={nvdUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 break-all font-mono text-sm font-extrabold text-foreground hover:text-primary hover:underline"
                  >
                    {cve}
                    <ExternalLink className="h-3 w-3 shrink-0" />
                  </a>
                ) : (
                  <p className="break-all font-mono text-sm font-extrabold text-foreground">{cve}</p>
                )}
                <p className="mt-1 text-xs text-muted-foreground">
                  {serviceTitle(service)} · {serviceProduct(service)} · {host}
                </p>
              </div>
            </div>
            <div className={`rounded-lg border border-current/10 px-3 py-1.5 text-right ${style.tint}`}>
              <p className="text-[9px] font-bold uppercase tracking-wider text-muted-foreground">CVSS score</p>
              <p className={`text-sm font-black tabular-nums ${style.text}`}>
                {typeof vulnerability.cvss === "number" ? vulnerability.cvss.toFixed(1) : "N/A"}
              </p>
            </div>
          </div>

          <div className="mt-4 grid grid-cols-2 gap-x-4 gap-y-3 border-t border-border/60 pt-3 sm:grid-cols-3 lg:grid-cols-5">
            <InfoCell label="Service" value={serviceTitle(service)} />
            <InfoCell label="Port" value={`${service.port ?? "—"}/${(service.protocol ?? "tcp").toUpperCase()}`} />
            <InfoCell label="Version" value={service.version || "Not identified"} />
            <InfoCell label="Product" value={service.product || "Not identified"} />
            <InfoCell label="Affected host" value={host} emphasis />
          </div>

          <div className="mt-4 rounded-lg bg-violet-50/80 p-3 dark:bg-violet-950/20">
            <p className="text-[9px] font-extrabold uppercase tracking-[0.12em] text-violet-700 dark:text-violet-300">MITRE ATT&CK · Initial tactic</p>
            <div className="mt-1.5 grid grid-cols-2 gap-3">
              <InfoCell label="Tactic" value={mitre?.tactic ?? "N/A"} />
              <InfoCell label="Tactic ID" value={mitre?.tactic_id ?? "N/A"} />
            </div>
          </div>
        </div>
      </div>
    </article>
  )
}

export default function Vapt() {
  const { vaptScanError } = useSystem()
  const [report, setReport] = useState<VaptReport | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [scanError, setScanError] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)
  const [refreshingReport, setRefreshingReport] = useState(false)
  const [scanInProgress, setScanInProgress] = useState(false)
  const [scanMessage, setScanMessage] = useState("")

  const refreshReport = async () => {
    setRefreshingReport(true)
    try {
      const result = await getVaptReport()
      setReport(result)
      setError(null)
    } catch (cause: unknown) {
      setError(errorMessage(cause, "Unable to load the saved VAPT report."))
    } finally {
      setRefreshingReport(false)
    }
  }

  useEffect(() => {
    let active = true
    let timer: ReturnType<typeof setTimeout> | undefined
    let completedScanId: string | undefined
    let failedScanId: string | undefined
    const pollScanStatus = async () => {
      try {
        const status = await getVaptScanStatus()
        if (!active) return

        if (status.status === "running") {
          setScanInProgress(true)
          setScanError(null)
          setScanMessage(`Assessing the currently deployed IDS hosts${status.target ? ` (${status.target.split(",").length} hosts)` : ""}.`)
          timer = setTimeout(pollScanStatus, 2000)
          return
        }

        setScanInProgress(false)
        if (status.status === "completed") {
          if (status.scan_id !== completedScanId) {
            completedScanId = status.scan_id
            if (status.report) setReport(status.report)
            else {
              const latestReport = await getVaptReport()
              if (active) setReport(latestReport)
            }
            setError(null)
            setScanError(null)
            setScanMessage(`Assessment complete${status.target ? ` for ${status.target.split(",").length} deployed hosts` : ""}. Report updated.`)
          }
          timer = setTimeout(pollScanStatus, 5000)
        } else if (status.status === "failed") {
          if (status.scan_id !== failedScanId) {
            failedScanId = status.scan_id
            setScanMessage("")
            setScanError(status.details ? `${status.error ?? "VAPT assessment failed."} ${status.details}` : status.error ?? "VAPT assessment failed.")
          }
          timer = setTimeout(pollScanStatus, 5000)
        } else {
          timer = setTimeout(pollScanStatus, 4000)
        }
      } catch (cause: unknown) {
        if (!active) return
        setScanError(errorMessage(cause, "Unable to check VAPT assessment status."))
        timer = setTimeout(pollScanStatus, 5000)
      }
    }

    void pollScanStatus()
    getVaptReport()
      .then(async (result) => {
        if (active) {
          setReport(result)
          setError(null)
        }
        if (typeof result.deployed_host_count !== "number") {
          setScanInProgress(true)
          setScanMessage("The saved report is not linked to an IDS deployment. Starting a fresh scan-only assessment.")
          try {
            await startVaptScan("IDS deployment assessment")
            if (active) setScanError(null)
          } catch (cause: unknown) {
            if (active) {
              setScanInProgress(false)
              setScanError(errorMessage(cause, "Unable to refresh the legacy VAPT report."))
            }
          }
        }
      })
      .catch((cause: unknown) => {
        if (active) {
          setError(errorMessage(cause, "Unable to load the VAPT report."))
        }
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
      if (timer) clearTimeout(timer)
    }
  }, [])

  const hosts = report?.hosts ?? []
  const serviceRows = hosts.flatMap((host) =>
    (host.services ?? []).map((service) => ({ host: host.ip, service }))
  )
  const findingRows = serviceRows.filter(({ service }) => Boolean(service.vulnerability?.cve))
  const otherServiceRows = serviceRows.filter(({ service }) => !service.vulnerability?.cve)
  const severityCounts = severityOrder.map((severity) => ({
    severity,
    count: findingRows.filter(({ service }) => getSeverity(service) === severity).length,
  }))
  const criticalCount = severityCounts.find(({ severity }) => severity === "CRITICAL")?.count ?? 0
  const highCount = severityCounts.find(({ severity }) => severity === "HIGH")?.count ?? 0
  const assessedHostCount = report?.deployed_host_count ?? report?.total_hosts ?? hosts.length
  const openPortCount = hosts.reduce(
    (total, host) => total + (host.open_ports ?? host.services?.length ?? 0),
    0
  )
  const summary = [
    { label: "Total Hosts", value: assessedHostCount, detail: typeof report?.deployed_host_count === "number" ? "Deployed IDS hosts assessed" : "Hosts in saved scan scope", icon: Server, accent: "bg-indigo-500" },
    { label: "Total Open Ports", value: openPortCount, detail: "Services discovered", icon: Search, accent: "bg-emerald-500" },
    { label: "Total Vulnerabilities", value: findingRows.length, detail: "Matched service findings", icon: AlertTriangle, accent: "bg-orange-500" },
    { label: "Critical / High", value: `${criticalCount} / ${highCount}`, detail: "Priority findings", icon: ShieldAlert, accent: "bg-rose-600" },
  ]
  const exportDate = (report?.scan_time || new Date().toISOString()).slice(0, 10)

  return (
    <div className="page-wrap stagger">
      {(error || scanError || vaptScanError) && (
        <Card className="border border-destructive/30 bg-destructive/10 p-4">
          <div className="flex items-start gap-3">
            <AlertTriangle className="mt-0.5 h-4 w-4 text-destructive" />
            <div>
              <p className="text-sm font-semibold text-destructive">VAPT assessment issue</p>
              <p className="mt-1 text-xs text-destructive">{scanError ?? vaptScanError ?? error}</p>
            </div>
          </div>
        </Card>
      )}

      {(scanInProgress || scanMessage) && (
        <Card className={`flex items-center gap-3 border p-4 ${scanInProgress ? "border-blue-500/25 bg-blue-500/5" : "border-emerald-500/25 bg-emerald-500/5"}`} role="status" aria-live="polite">
          {scanInProgress
            ? <LoaderCircle className="h-4 w-4 animate-spin text-blue-600" />
            : <CheckCircle2 className="h-4 w-4 text-emerald-600" />}
          <div>
            <p className="text-xs font-bold text-foreground">{scanInProgress ? "VAPT assessment in progress" : "VAPT report updated"}</p>
            <p className="mt-0.5 text-[11px] text-muted-foreground">{scanMessage}</p>
          </div>
        </Card>
      )}

      {loading ? (
        <Card className="p-8 text-center text-sm text-muted-foreground">Loading saved assessment report…</Card>
      ) : scanInProgress ? (
        <Card className="flex flex-col items-center px-6 py-12 text-center">
          <LoaderCircle className="h-9 w-9 animate-spin text-primary" />
          <h2 className="mt-4 text-sm font-bold text-foreground">Preparing the VAPT report</h2>
          <p className="mt-1 max-w-md text-xs leading-5 text-muted-foreground">
            {scanMessage} The previous report is hidden until this deployment’s assessment finishes.
          </p>
        </Card>
      ) : report ? (
        <>
          {typeof report.deployed_host_count !== "number" && !scanInProgress && (
            <Card className="border-amber-500/30 bg-amber-500/5 p-4 text-xs leading-5 text-amber-800 dark:text-amber-200" role="status">
              This is a historical report that is not linked to the currently deployed IDS hosts. Its host count reflects the saved scan scope; deploy the IDS lab to generate a matching report.
            </Card>
          )}
          <header className="relative overflow-hidden rounded-2xl bg-[#111329] px-5 py-5 text-white shadow-lg sm:px-7">
            <div className="absolute -right-10 -top-20 h-56 w-56 rounded-full bg-indigo-500/25 blur-3xl" aria-hidden="true" />
            <div className="relative flex flex-wrap items-center justify-between gap-4">
              <div className="flex min-w-0 items-start gap-3">
                <span className="mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-indigo-500 text-white">
                  <ShieldCheck className="h-5 w-5" />
                </span>
                <div className="min-w-0">
                  <h1 className="text-xl font-extrabold tracking-tight sm:text-2xl">Network VAPT Report</h1>
                  <p className="mt-1 text-xs text-slate-300">Vulnerability Assessment and Penetration Testing Report</p>
                  <p className="mt-1 text-[10px] text-slate-400">
                    Report: {report.scan_name || "Saved assessment"} <span className="mx-1.5">·</span> Generated: {formatScanTime(report.scan_time)}
                  </p>
                  {report.target && <p className="mt-1 truncate font-mono text-[10px] text-slate-400">Target: {report.target}</p>}
                  <p className="mt-1 text-[10px] text-slate-400">Generated automatically after IDS deployment · Scan-only · No exploitation</p>
                </div>
              </div>
              <div className="flex flex-col gap-2 sm:items-end">
                <div className="flex flex-wrap gap-1.5" aria-label="Download report">
                  <Button variant="outline" size="sm" onClick={() => downloadPdfReport(report, serviceRows)} className="border-white/20 bg-white/5 text-white hover:bg-white/10 hover:text-white">
                    <Download /> PDF
                  </Button>
                  <Button variant="outline" size="sm" onClick={() => downloadTextFile(`\uFEFF${buildCsv(serviceRows)}`, `vapt-report-${exportDate}.csv`, "text/csv;charset=utf-8") } className="border-white/20 bg-white/5 text-white hover:bg-white/10 hover:text-white">
                    <Download /> CSV
                  </Button>
                  <Button variant="outline" size="sm" onClick={() => downloadTextFile(JSON.stringify(report, null, 2), `vapt-report-${exportDate}.json`, "application/json;charset=utf-8")} className="border-white/20 bg-white/5 text-white hover:bg-white/10 hover:text-white">
                    <Download /> JSON
                  </Button>
                  <Button variant="outline" size="sm" onClick={() => downloadTextFile(buildTextReport(report, serviceRows), `vapt-report-${exportDate}.txt`, "text/plain;charset=utf-8")} className="border-white/20 bg-white/5 text-white hover:bg-white/10 hover:text-white">
                    <Download /> TXT
                  </Button>
                </div>
                <Button variant="outline" size="sm" onClick={refreshReport} disabled={refreshingReport} className="border-white/20 bg-white/5 text-white hover:bg-white/10 hover:text-white">
                  <RefreshCw className={refreshingReport ? "animate-spin" : ""} />
                  Refresh report
                </Button>
              </div>
            </div>
          </header>

          <section aria-label="Vulnerability assessment summary" className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            {summary.map((item) => (
              <Card key={item.label} className="relative flex-row items-center gap-3 overflow-hidden border-border/70 p-4 shadow-sm">
                <span className={`absolute inset-y-0 left-0 w-1.5 ${item.accent}`} aria-hidden="true" />
                <span className="ml-1 flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-muted/60 text-foreground">
                  <item.icon className="h-5 w-5" />
                </span>
                <div className="min-w-0">
                  <p className="text-[10px] font-medium text-muted-foreground">{item.label}</p>
                  <p className="mt-0.5 text-2xl font-black leading-none tabular-nums text-foreground">{item.value}</p>
                  <p className="mt-1 text-[10px] text-muted-foreground">{item.detail}</p>
                </div>
              </Card>
            ))}
          </section>

          <Card className="border-border/70 px-4 py-3 shadow-sm sm:px-5">
            <div className="flex flex-wrap items-center gap-2 sm:gap-3">
              <h2 className="mr-1 text-xs font-extrabold text-foreground">Vulnerabilities by Severity</h2>
              {severityCounts.map(({ severity, count }) => {
                const style = severityStyle(severity)
                return (
                  <Badge key={severity} className={`rounded-md px-3 py-1 text-[10px] font-extrabold ${style.badge}`}>
                    {severity} <span className="ml-1 tabular-nums">{count}</span>
                  </Badge>
                )
              })}
            </div>
          </Card>

          <section aria-labelledby="detailed-vulnerability-heading">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border/70 bg-muted/30 px-4 py-3">
              <div className="flex items-center gap-2">
                <FileSearch className="h-4 w-4 text-primary" />
                <h2 id="detailed-vulnerability-heading" className="text-sm font-extrabold text-foreground">Detailed Vulnerability Report</h2>
              </div>
              <span className="text-[10px] font-semibold text-muted-foreground">
                {findingRows.length} finding{findingRows.length === 1 ? "" : "s"} across {new Set(findingRows.map(({ host }) => host)).size} host{new Set(findingRows.map(({ host }) => host)).size === 1 ? "" : "s"}
              </span>
            </div>

            {findingRows.length > 0 ? (
              <div className="space-y-3">
                {findingRows.map(({ host, service }, index) => (
                  <FindingCard
                    key={`${host}-${service.port ?? "port"}-${service.vulnerability?.cve ?? index}`}
                    host={host}
                    service={service}
                  />
                ))}
              </div>
            ) : (
              <Card className="flex flex-col items-center px-6 py-10 text-center">
                <CheckCircle2 className="h-8 w-8 text-emerald-600" />
                <h3 className="mt-3 text-sm font-bold text-foreground">No matched vulnerabilities</h3>
                <p className="mt-1 max-w-md text-xs leading-5 text-muted-foreground">
                  The saved assessment contains no service-level CVE matches. This does not guarantee that the scanned systems are free of vulnerabilities.
                </p>
              </Card>
            )}
          </section>

          {otherServiceRows.length > 0 && (
            <details className="group rounded-xl border border-border/70 bg-card shadow-sm">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-3 px-4 py-3 [&::-webkit-details-marker]:hidden">
                <span className="flex items-center gap-2 text-xs font-bold text-foreground">
                  <Search className="h-4 w-4 text-muted-foreground" />
                  Other observed services
                  <Badge variant="outline">{otherServiceRows.length}</Badge>
                </span>
                <span className="text-[10px] text-muted-foreground group-open:hidden">Show details</span>
                <span className="hidden text-[10px] text-muted-foreground group-open:inline">Hide details</span>
              </summary>
              <div className="divide-y divide-border/60 border-t border-border/60">
                {otherServiceRows.map(({ host, service }, index) => (
                  <div key={`${host}-${service.port ?? index}`} className="grid gap-1 px-4 py-3 text-xs sm:grid-cols-[1fr_1fr_1fr_auto] sm:items-center sm:gap-4">
                    <span className="font-mono font-semibold text-foreground">{host}</span>
                    <span className="text-foreground">{serviceTitle(service)} {serviceProduct(service)}</span>
                    <span className="font-mono text-muted-foreground">{service.port ?? "—"}/{(service.protocol ?? "tcp").toUpperCase()}</span>
                    <span className="text-[10px] text-muted-foreground">{service.status ?? "No CVE match in report"}</span>
                  </div>
                ))}
              </div>
            </details>
          )}
        </>
      ) : (
        <Card className="flex flex-col items-center px-6 py-12 text-center">
          <ShieldAlert className="h-8 w-8 text-muted-foreground" />
          <h2 className="mt-3 text-sm font-bold text-foreground">No saved VAPT report</h2>
          <p className="mt-1 text-xs text-muted-foreground">Run an authorized lab assessment to create a report for this dashboard.</p>
        </Card>
      )}
    </div>
  )
}
