import { PageHero } from "@/components/PageHero"
import { Card } from "@/components/ui/card"
import { ConfusionMatrix } from "@/components/ConfusionMatrix"
import { useEvaluation } from "@/hooks/useEvaluation"
import { type Metrics } from "@/types/evaluation"
import {
  Activity, AlertTriangle, BarChart3, CheckCircle2, Clock3, Crosshair,
  Database, Gauge, Layers, Percent, RefreshCw, ShieldAlert, Target, TrendingUp,
} from "lucide-react"
import {
  Bar as ChartBar,
  BarChart as RechartsBarChart,
  CartesianGrid as RechartsCartesianGrid,
  Legend as RechartsLegend,
  ResponsiveContainer as RechartsResponsiveContainer,
  Tooltip as RechartsTooltip,
  XAxis as RechartsXAxis,
  YAxis as RechartsYAxis,
} from "recharts"

const scoreMeta: { label: string; key: keyof Metrics; icon: typeof Gauge; color: string; hint: string }[] = [
  { label: "Accuracy", key: "accuracy", icon: Gauge, color: "#64748b", hint: "Correct target/attack classifications ÷ evaluated pairs" },
  { label: "Precision", key: "precision", icon: Target, color: "#2563eb", hint: "Correct detections ÷ all alerts" },
  { label: "Recall", key: "recall", icon: TrendingUp, color: "#0d9488", hint: "Detected attacks ÷ labeled attacks" },
  { label: "F1 score", key: "f1Score", icon: Percent, color: "#7c3aed", hint: "Balanced precision and recall" },
]

function percentage(value: number | undefined) {
  if (value === undefined || !Number.isFinite(value)) return undefined
  return Math.max(0, Math.min(100, value))
}

function formatReportTime(value?: string) {
  if (!value) return "Timestamp not provided"
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? value : date.toLocaleString()
}

function ScoreCard({ label, value, color, hint, icon: Icon }: {
  label: string
  value: number | undefined
  color: string
  hint: string
  icon: typeof Gauge
}) {
  const score = percentage(value)
  return (
    <Card className="relative overflow-hidden rounded-2xl border-border/70 p-4 shadow-sm">
      <span className="absolute -right-7 -top-8 h-24 w-24 rounded-full opacity-[0.08] blur-2xl" style={{ backgroundColor: color }} />
      <div className="relative flex items-start justify-between gap-3">
        <div>
          <p className="text-[10px] font-bold uppercase tracking-[0.15em] text-muted-foreground">{label}</p>
          <p className="mt-2 text-3xl font-black tracking-tight text-foreground">
            {score === undefined ? "—" : `${score.toFixed(1)}%`}
          </p>
        </div>
        <span className="grid h-9 w-9 place-items-center rounded-xl border" style={{ color, borderColor: `${color}33`, backgroundColor: `${color}12` }}>
          <Icon className="h-4 w-4" />
        </span>
      </div>
      <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-muted">
        {score !== undefined && <div className="h-full rounded-full transition-[width] duration-700" style={{ width: `${score}%`, backgroundColor: color }} />}
      </div>
      <p className="mt-2 text-[10px] text-muted-foreground">{score === undefined ? "Not reported in source data" : hint}</p>
    </Card>
  )
}

function CountCard({ label, value, hint, color, icon: Icon }: {
  label: string
  value: number
  hint: string
  color: string
  icon: typeof Target
}) {
  return (
    <Card className="flex items-center gap-3 rounded-2xl border-border/70 p-4 shadow-sm">
      <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl" style={{ color, backgroundColor: `${color}14` }}>
        <Icon className="h-[18px] w-[18px]" />
      </span>
      <div className="min-w-0">
        <p className="text-2xl font-black leading-none tabular-nums text-foreground">{value.toLocaleString()}</p>
        <p className="mt-1 text-[10px] font-bold uppercase tracking-wide text-muted-foreground">{label}</p>
        <p className="mt-1 truncate text-[9px] text-muted-foreground">{hint}</p>
      </div>
    </Card>
  )
}

export default function Evaluation() {
  const { evaluation, error, loading, refreshing, refresh } = useEvaluation(true)
  const matrix = evaluation?.matrix
  const detectors = evaluation?.detectors ?? []
  const tp = matrix?.truePositive ?? 0
  const fp = matrix?.falsePositive ?? 0
  const fn = matrix?.falseNegative ?? 0
  const groundTruthCount = evaluation?.totalGroundTruth ?? tp + fn
  const predictionCount = evaluation?.totalPredictions ?? tp + fp
  const highestMissDetector = [...detectors].sort((a, b) => (b.falseNegative ?? 0) - (a.falseNegative ?? 0))[0]

  const detectorChartData = detectors.map((detector) => ({
    name: detector.name,
    precision: percentage(detector.precision * 100) ?? 0,
    recall: percentage(detector.recall * 100) ?? 0,
    f1: percentage(detector.f1 * 100) ?? 0,
  }))

  return (
    <div className="page-wrap stagger space-y-5">
      <PageHero
        icon={BarChart3}
        tone="blue"
        eyebrow="IDS evaluation report"
        title="Overall Results"
        description="Live detection quality, labeled-data coverage, false alarms, missed attacks, and per-detector performance."
      />

      {error && (
        <Card className="flex items-start gap-3 rounded-2xl border border-destructive/30 bg-destructive/10 p-4">
          <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-destructive" />
          <div>
            <p className="text-sm font-bold text-destructive">{evaluation ? "Could not refresh evaluation" : "Evaluation report unavailable"}</p>
            <p className="mt-1 text-xs text-destructive/90">{error}</p>
          </div>
        </Card>
      )}

      {loading && !evaluation ? (
        <Card className="flex min-h-56 items-center justify-center gap-3 rounded-2xl text-sm text-muted-foreground">
          <RefreshCw className="h-4 w-4 animate-spin" /> Loading overall evaluation results…
        </Card>
      ) : !evaluation ? (
        <Card className="flex flex-col items-center rounded-2xl border-dashed py-12 text-center">
          <Database className="h-8 w-8 text-muted-foreground/60" />
          <h2 className="mt-3 text-sm font-bold text-foreground">No evaluation results yet</h2>
          <p className="mt-1 max-w-md text-xs leading-5 text-muted-foreground">
            Run the IDS evaluation pipeline to create a report with labeled results and detector metrics.
          </p>
        </Card>
      ) : (
        <>
          <section aria-label="Evaluation summary" className="relative isolate overflow-hidden rounded-3xl border border-slate-800 bg-[linear-gradient(115deg,#101827_0%,#172b3b_58%,#123b3b_100%)] p-5 text-white shadow-[0_20px_50px_-28px_rgba(15,23,42,.75)] sm:p-6">
            <div className="pointer-events-none absolute -right-12 -top-24 h-64 w-64 rounded-full border border-white/[0.07]" />
            <div className="pointer-events-none absolute -right-4 -top-16 h-48 w-48 rounded-full border border-white/[0.08]" />
            <div className="pointer-events-none absolute bottom-0 right-[18%] h-28 w-28 rounded-full bg-cyan-400/10 blur-3xl" />
            <div className="relative flex flex-col justify-between gap-5 lg:flex-row lg:items-center">
              <div className="max-w-xl">
                <div className="inline-flex items-center gap-1.5 rounded-full border border-emerald-300/20 bg-emerald-300/10 px-2.5 py-1 text-[9px] font-bold uppercase tracking-[0.14em] text-emerald-200">
                  <Activity className="h-3 w-3" /> Live evaluation
                  <span className="ml-1 h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-300" />
                </div>
                <h2 className="mt-3 text-xl font-black tracking-tight sm:text-2xl">Detection performance at a glance</h2>
                <p className="mt-2 text-[11px] leading-5 text-slate-300">
                  Recalculated from current prediction and ground-truth files across {detectors.length} detector{detectors.length === 1 ? "" : "s"}.
                  {highestMissDetector?.falseNegative !== undefined && highestMissDetector.falseNegative > 0
                    ? ` ${highestMissDetector.name} has the highest missed-attack count (${highestMissDetector.falseNegative}).`
                    : ""}
                </p>
              </div>
              <div className="flex flex-wrap gap-x-4 gap-y-2 text-[9px] text-slate-300">
                <span className="inline-flex items-center gap-1.5"><Clock3 className="h-3 w-3" /> Recalculated: {formatReportTime(evaluation.timestamp)}</span>
                <span className="inline-flex items-center gap-1.5"><Database className="h-3 w-3" /> Data updated: {formatReportTime(evaluation.dataUpdatedAt)}</span>
                <span className="inline-flex items-center gap-1.5"><Activity className="h-3 w-3" /> {evaluation.scope === "current_capture_destinations" ? "Current capture scope" : "Ground-truth scope"}</span>
                <span>Auto-refresh: every 8 seconds</span>
                <button
                  type="button"
                  onClick={refresh}
                  disabled={refreshing}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-white/20 px-2.5 py-1.5 font-semibold text-white transition-colors hover:bg-white/10 disabled:cursor-wait disabled:opacity-60"
                >
                  <RefreshCw className={`h-3 w-3 ${refreshing ? "animate-spin" : ""}`} />
                  Refresh now
                </button>
              </div>
            </div>
          </section>

          <section aria-label="Evaluation counts" className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            <CountCard label="Labeled attack cases" value={groundTruthCount} hint="Unique destination / attack pairs" color="#2563eb" icon={Layers} />
            <CountCard label="Correctly detected" value={tp} hint="True-positive destination / attack pairs" color="#059669" icon={CheckCircle2} />
            <CountCard label="Missed attacks" value={fn} hint="Labeled pairs with no matching prediction" color="#e11d48" icon={AlertTriangle} />
            <CountCard label="False alarms" value={fp} hint={`${predictionCount.toLocaleString()} unique predicted pairs`} color="#d97706" icon={Crosshair} />
          </section>

          <section aria-label="Overall quality scores" className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            {scoreMeta.map((meta) => (
              <ScoreCard
                key={meta.key}
                label={meta.label}
                value={evaluation.metrics?.[meta.key]}
                color={meta.color}
                hint={meta.hint}
                icon={meta.icon}
              />
            ))}
          </section>

          <section className="grid gap-4 xl:grid-cols-[1.05fr_.95fr]">
            <Card className="overflow-hidden rounded-2xl border-border/70 shadow-sm">
              <div className="flex items-center gap-3 border-b border-border/60 px-5 py-4">
                <span className="grid h-9 w-9 place-items-center rounded-xl bg-gradient-to-br from-blue-500 to-indigo-700 text-white"><Target className="h-4 w-4" /></span>
                <div>
                  <h2 className="text-sm font-extrabold text-foreground">Confusion matrix</h2>
                  <p className="text-[10px] text-muted-foreground">Actual outcomes compared with IDS predictions</p>
                </div>
              </div>
              <div className="p-5">
                <ConfusionMatrix data={matrix!} />
                {matrix?.trueNegative === undefined && (
                  <p className="mt-3 rounded-xl border border-amber-500/20 bg-amber-500/5 px-3 py-2 text-[10px] leading-4 text-muted-foreground">
                    True-negative data was not included in this report. Accuracy and benign-traffic rates are therefore shown as not reported, not estimated.
                  </p>
                )}
              </div>
            </Card>

            <Card className="overflow-hidden rounded-2xl border-border/70 shadow-sm">
              <div className="flex items-center gap-3 border-b border-border/60 px-5 py-4">
                <span className="grid h-9 w-9 place-items-center rounded-xl bg-gradient-to-br from-emerald-500 to-teal-700 text-white"><Activity className="h-4 w-4" /></span>
                <div>
                  <h2 className="text-sm font-extrabold text-foreground">How to read this report</h2>
                  <p className="text-[10px] text-muted-foreground">Metric definitions and counting basis</p>
                </div>
              </div>
              <div className="space-y-3 p-5">
                <div className="rounded-xl border border-border/60 bg-muted/20 p-3">
                  <p className="text-[11px] font-bold text-foreground">Overall scores use pooled counts</p>
                  <p className="mt-1 text-[10px] leading-4 text-muted-foreground">
                    Counts are pooled across detectors. Each case is a unique destination/attack pair, not an individual flow; ground truth is limited to destinations in the current capture when available.
                  </p>
                </div>
                <div className="grid gap-2 sm:grid-cols-2">
                  <div className="rounded-xl border border-border/60 p-3">
                    <p className="text-[9px] font-bold uppercase tracking-wide text-muted-foreground">Predicted alerts</p>
                    <p className="mt-1 text-xl font-black tabular-nums text-foreground">{predictionCount.toLocaleString()}</p>
                    <p className="text-[9px] text-muted-foreground">Unique predicted pairs across detectors</p>
                  </div>
                  <div className="rounded-xl border border-border/60 p-3">
                    <p className="text-[9px] font-bold uppercase tracking-wide text-muted-foreground">Detector coverage</p>
                    <p className="mt-1 text-xl font-black tabular-nums text-foreground">{detectors.length}</p>
                    <p className="text-[9px] text-muted-foreground">Evaluated detection engines</p>
                  </div>
                </div>
              </div>
            </Card>
          </section>

          <Card className="overflow-hidden rounded-2xl border-border/70 shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border/60 px-5 py-4">
              <div className="flex items-center gap-3">
                <span className="grid h-9 w-9 place-items-center rounded-xl bg-gradient-to-br from-violet-500 to-indigo-700 text-white"><Layers className="h-4 w-4" /></span>
                <div>
                  <h2 className="text-sm font-extrabold text-foreground">Detector results</h2>
                  <p className="text-[10px] text-muted-foreground">Comparable precision, recall and F1 on a shared 0–100% scale</p>
                </div>
              </div>
              <span className="rounded-full border border-border/70 bg-muted/40 px-2.5 py-1 text-[9px] font-bold text-muted-foreground">{detectors.length} detectors</span>
            </div>
            {detectors.length === 0 ? (
              <p className="p-6 text-center text-xs text-muted-foreground">The report contains no per-detector results.</p>
            ) : (
              <>
                <div className="h-[320px] w-full p-3 sm:p-5" role="img" aria-label="Comparison of detector precision, recall, and F1 scores">
                  <RechartsResponsiveContainer width="100%" height="100%">
                    <RechartsBarChart data={detectorChartData} margin={{ top: 8, right: 12, left: 0, bottom: 36 }}>
                      <RechartsCartesianGrid stroke="var(--color-border)" strokeDasharray="3 3" vertical={false} />
                      <RechartsXAxis dataKey="name" angle={-15} textAnchor="end" interval={0} height={48} tick={{ fill: "var(--color-muted-foreground)", fontSize: 10 }} axisLine={{ stroke: "var(--color-border)" }} tickLine={false} />
                      <RechartsYAxis domain={[0, 100]} ticks={[0, 20, 40, 60, 80, 100]} tickFormatter={(value: number) => `${value}%`} tick={{ fill: "var(--color-muted-foreground)", fontSize: 10 }} axisLine={false} tickLine={false} />
                      <RechartsTooltip formatter={(value) => `${Number(value).toFixed(1)}%`} contentStyle={{ backgroundColor: "var(--color-card)", borderColor: "var(--color-border)", borderRadius: "0.75rem", color: "var(--color-foreground)" }} />
                      <RechartsLegend />
                      <ChartBar dataKey="precision" name="Precision" fill="#2563eb" radius={[4, 4, 0, 0]} />
                      <ChartBar dataKey="recall" name="Recall" fill="#0d9488" radius={[4, 4, 0, 0]} />
                      <ChartBar dataKey="f1" name="F1 score" fill="#7c3aed" radius={[4, 4, 0, 0]} />
                    </RechartsBarChart>
                  </RechartsResponsiveContainer>
                </div>
                <div className="overflow-x-auto border-t border-border/50">
                  <table className="w-full min-w-[900px] text-left text-xs">
                    <thead className="bg-muted/30 text-[9px] uppercase tracking-wide text-muted-foreground">
                      <tr>
                        <th className="px-5 py-3 font-bold">Detector</th>
                        <th className="px-3 py-3 text-right font-bold">Ground truth</th>
                        <th className="px-3 py-3 text-right font-bold">Predictions</th>
                        <th className="px-3 py-3 text-right font-bold">TP</th>
                        <th className="px-3 py-3 text-right font-bold">FP</th>
                        <th className="px-3 py-3 text-right font-bold">FN</th>
                        <th className="px-3 py-3 text-right font-bold">TN</th>
                        <th className="px-3 py-3 text-right font-bold">Accuracy</th>
                        <th className="px-3 py-3 text-right font-bold">Precision</th>
                        <th className="px-3 py-3 text-right font-bold">Recall</th>
                        <th className="px-5 py-3 text-right font-bold">F1</th>
                      </tr>
                    </thead>
                    <tbody>
                      {detectors.map((detector) => (
                        <tr key={detector.name} className="border-t border-border/50 transition-colors hover:bg-muted/20">
                          <td className="px-5 py-3 font-semibold text-foreground">{detector.name}</td>
                          <td className="px-3 py-3 text-right font-mono">{detector.groundTruthCount ?? "—"}</td>
                          <td className="px-3 py-3 text-right font-mono">{detector.predictionCount ?? "—"}</td>
                          <td className="px-3 py-3 text-right font-mono text-emerald-700 dark:text-emerald-300">{detector.truePositive ?? "—"}</td>
                          <td className="px-3 py-3 text-right font-mono text-amber-700 dark:text-amber-300">{detector.falsePositive ?? "—"}</td>
                          <td className="px-3 py-3 text-right font-mono text-rose-700 dark:text-rose-300">{detector.falseNegative ?? "—"}</td>
                          <td className="px-3 py-3 text-right font-mono">{detector.trueNegative ?? "—"}</td>
                          <td className="px-3 py-3 text-right font-mono">{detector.accuracy === undefined ? "—" : `${(detector.accuracy * 100).toFixed(1)}%`}</td>
                          <td className="px-3 py-3 text-right font-mono">{(detector.precision * 100).toFixed(1)}%</td>
                          <td className="px-3 py-3 text-right font-mono">{(detector.recall * 100).toFixed(1)}%</td>
                          <td className="px-5 py-3 text-right font-mono font-bold">{(detector.f1 * 100).toFixed(1)}%</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </>
            )}
          </Card>
        </>
      )}
    </div>
  )
}
