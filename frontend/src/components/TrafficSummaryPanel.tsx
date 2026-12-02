import { useCallback, useEffect, useState } from "react"
import { Activity, Crosshair, FileText, ShieldAlert } from "lucide-react"
import { Card } from "@/components/ui/card"
import { getTrafficSummary, type TrafficSummaryResponse } from "@/services/api"

const metrics = [
  { key: "total_rows", label: "Flows in capture file", icon: Activity },
  { key: "predicted_scan_flows", label: "Predicted scan flows", icon: Crosshair },
  { key: "alerts_generated", label: "Alerts generated", icon: ShieldAlert },
  { key: "prediction_rows", label: "Prediction rows", icon: FileText },
] as const

export function TrafficSummaryPanel() {
  const [summary, setSummary] = useState<TrafficSummaryResponse | null>(null)
  const [error, setError] = useState<string | null>(null)

  const refresh = useCallback(async () => {
    try {
      setSummary(await getTrafficSummary())
      setError(null)
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to load traffic summary")
    }
  }, [])

  const formatDate = (value: string | null | undefined) => {
    if (!value) return null
    const date = new Date(value)
    return Number.isNaN(date.getTime()) ? value : date.toLocaleString()
  }

  useEffect(() => {
    const initialLoad = setTimeout(() => void refresh(), 0)
    const interval = setInterval(() => void refresh(), 5000)
    return () => {
      clearTimeout(initialLoad)
      clearInterval(interval)
    }
  }, [refresh])

  return (
    <section aria-label="Traffic and detection totals">
      <div className="mb-3 flex items-center justify-between gap-3">
        <div>
          <h2 className="text-sm font-extrabold tracking-tight text-foreground">Traffic &amp; Detection Summary</h2>
          <p className="mt-0.5 text-xs text-muted-foreground">
            Capture file updated {formatDate(summary?.capture_last_modified) ?? "—"}
          </p>
        </div>
        <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">Refreshes every 5s</span>
      </div>
      {error && (
        <p role="alert" className="mb-3 rounded-xl border border-destructive/30 bg-destructive/10 px-3 py-2 text-xs font-medium text-destructive">
          {error}
        </p>
      )}
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {metrics.map(({ key, label, icon: Icon }) => {
          const value = summary?.[key]
          return (
            <Card key={key} className="border-cyan-500/15 p-4 shadow-[0_12px_30px_-20px_rgba(15,164,175,.5)]">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-xs font-semibold text-muted-foreground">{label}</p>
                  <p className="mt-2 font-mono text-2xl font-black tabular-nums text-foreground">
                    {!summary ? "Loading…" : value == null ? "Not run" : value.toLocaleString()}
                  </p>
                </div>
                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-cyan-500/10 text-cyan-700 dark:text-cyan-300">
                  <Icon className="h-4 w-4" />
                </span>
              </div>
            </Card>
          )
        })}
      </div>
      {summary && (
        <p className="mt-3 text-xs text-muted-foreground">
          {summary.detection_results_available
            ? `Port-scan results generated ${formatDate(summary.detection_updated_at) ?? "at an unknown time"}.`
            : "Detector totals will appear after the port-scan analysis completes."}
        </p>
      )}
    </section>
  )
}
