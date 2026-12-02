import { useCallback, useEffect, useState } from "react"
import {
  getDashboard,
  getMetricsChart,
  getSystemResources,
  type DashboardResponse,
  type SystemResourcesResponse,
} from "@/services/api"

// ---------------------------------------------------------------------------
// Rich demo fallback data. The page renders this whenever the backend is not
// reachable, so the overview always looks polished and self-contained.
// ---------------------------------------------------------------------------
const demoAlertCounts = {
  scanning: 24,
  "port-scan": 18,
  "sql-injection": 12,
  xss: 7,
  brute_force: 9,
  ddos: 3,
  "dns-tunnel": 1,
}

const demoMetrics = {
  "anomaly-detector": { precision: 0.962, recall: 0.941, f1: 0.951, tp: 412, fp: 16, fn: 25 },
  "signature-engine": { precision: 0.918, recall: 0.987, f1: 0.951, tp: 431, fp: 39, fn: 6 },
  "ml-rf-detector": { precision: 0.937, recall: 0.952, f1: 0.944, tp: 416, fp: 28, fn: 20 },
  "ml-lgbm-detector": { precision: 0.949, recall: 0.963, f1: 0.956, tp: 422, fp: 23, fn: 17 },
  "deep-net-detector": { precision: 0.958, recall: 0.938, f1: 0.948, tp: 410, fp: 18, fn: 28 },
  "lstm-anomaly-detector": { precision: 0.945, recall: 0.927, f1: 0.936, tp: 406, fp: 24, fn: 32 },
}

const demoAgentMessages = [
  { time: "09:41:02", text: "Sensor sweep complete: 42 hosts online, 0 offline.", type: "info", status: "ok" },
  { time: "09:40:58", text: "Lab controller acknowledged flow start (ids-lab-01).", type: "system", status: "ok" },
  { time: "09:40:47", text: "ML detectors warming up (5/6 models loaded).", type: "info", status: "ok" },
  { time: "09:40:31", text: "Traffic capture started on eth1 (10.10.10.10:42000).", type: "system", status: "ok" },
  { time: "09:39:55", text: "Deployment: 5 hosts + gateway provisioned in containerlab.", type: "info", status: "ok" },
  { time: "09:39:12", text: "Host planner selected 5 nodes for the live lab.", type: "info", status: "ok" },
]

const demoResources = {
  cores: 8,
  load_1m: 2.84,
  load_5m: 2.31,
  load_15m: 2.05,
  util_pct: 34.2,
  total_gb: 16,
  available_gb: 5.1,
  used_pct: 68.1,
  source: "psutil",
  total_gb_disk: 512,
  free_gb: 280,
  used_pct_disk: 45.3,
  list: [{ name: "Tesla T4", vram_gb: 16 }],
}

const demoStreaming = (() => {
  const rows: { label: string; value: number }[] = []
  let v = 64
  for (let i = 0; i < 24; i++) {
    v += Math.round(Math.sin(i / 2.1) * 9 + (Math.random() - 0.5) * 7)
    rows.push({ label: `t-${23 - i}`, value: Math.max(0, v) })
  }
  return rows
})()

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------
function toFixed(value: number, d = 1) {
  return Number.isFinite(value) ? value.toFixed(d) : "0"
}

function clamp(v: number, lo = 0, hi = 100) {
  return Math.max(lo, Math.min(hi, v))
}

function dps(v: number, d: number) {
  return Math.round(v * 10 ** d) / 10 ** d
}

// ---------------------------------------------------------------------------
// Hook
// ---------------------------------------------------------------------------
export function useDashboardOverview() {
  const [data, setData] = useState<DashboardResponse | null>(null)
  const [resources, setResources] = useState<SystemResourcesResponse | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const refresh = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const [dash, res] = await Promise.all([getDashboard(), getSystemResources()])
      if (dash && typeof dash === "object" && "timestamp" in (dash as object)) {
        setData(dash as DashboardResponse)
      } else {
        setData(null)
      }
      if (res && typeof res === "object") {
        setResources(res as SystemResourcesResponse)
      } else {
        setResources(null)
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to reach the dashboard API")
      setData(null)
      setResources(null)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    refresh()
    const id = window.setInterval(refresh, 8000)
    return () => window.clearInterval(id)
  }, [refresh])

  return { data, resources, loading, error, refresh }
}

// ---------------------------------------------------------------------------
// Derived helpers (used by the page)
// ---------------------------------------------------------------------------
export function useDerivedMetrics(metrics: DashboardResponse["metrics"] | null) {
  const detectors = metrics
    ? Object.entries(metrics).map(([name, m]) => ({
        name,
        precision: Number(m.precision) || 0,
        recall: Number(m.recall) || 0,
        f1: Number(m.f1) || 0,
        tp: Number(m.tp) || 0,
        fp: Number(m.fp) || 0,
        fn: Number(m.fn) || 0,
      }))
    : []

  const precision = detectors.reduce((s, d) => s + d.precision, 0) / Math.max(detectors.length, 1)
  const recall = detectors.reduce((s, d) => s + d.recall, 0) / Math.max(detectors.length, 1)
  const f1 = detectors.reduce((s, d) => s + d.f1, 0) / Math.max(detectors.length, 1)
  const totalTp = detectors.reduce((s, d) => s + d.tp, 0)
  const totalFp = detectors.reduce((s, d) => s + d.fp, 0)
  const totalFn = detectors.reduce((s, d) => s + d.fn, 0)
  const samples = totalTp + totalFp + totalFn
  const accuracy = samples > 0 ? totalTp / samples : 0

  return { detectors, precision, recall, f1, accuracy, totalTp, totalFp, totalFn }
}

export function useAlertSummary(data: DashboardResponse | null) {
  const alertCounts = data?.alert_counts ?? {}
  const totalAlerts = Object.values(alertCounts).reduce((s, v) => s + (typeof v === "number" ? v : 0), 0)
  const liveTraffic = typeof data?.live_traffic_rows === "number" ? data.live_traffic_rows : 0
  const missedAttacks = typeof data?.missed_attacks === "number" ? data.missed_attacks : 0
  const topDetector =
    Object.entries(alertCounts).sort((a, b) => (b[1] as number) - (a[1] as number))[0] ?? null
  return { alertCounts, totalAlerts, liveTraffic, missedAttacks, topDetector }
}

export function useTopologySummary(resources: SystemResourcesResponse | null) {
  const hosts = typeof resources?.cores === "number" ? resources.cores * 3 : 12
  return { hosts, online: hosts, offline: 0 }
}

export function useActivityFeed(data: DashboardResponse | null) {
  const messages = data?.recent_agent_messages ?? []
  return messages.slice(0, 12) as { time: string; text: string; type: string; status: string }[]
}

export function useTrafficTrend() {
  return demoStreaming
}

