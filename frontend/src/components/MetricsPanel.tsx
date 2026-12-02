import { memo, useMemo } from "react"
import { cn } from "@/lib/utils"
import { ConfusionMatrix } from "@/components/ConfusionMatrix"
import { EmptyState } from "@/components/EmptyState"
import { AnimatedNumber } from "@/components/AnimatedNumber"
import { Tooltip, TooltipContent, TooltipTrigger, TooltipProvider } from "@/components/ui/tooltip"
import { type EvaluationResult, type Metrics, type ConfusionMatrixData } from "@/types/evaluation"
import {
  BarChart3,
  Target,
  Crosshair,
  Percent,
  Gauge,
  TrendingUp,
  TrendingDown,
  AlertTriangle,
  CheckCircle2,
  Layers,
  ShieldCheck,
  ShieldAlert,
  Siren,
} from "lucide-react"

interface MetricsPanelProps {
  evaluation: EvaluationResult | null
}

interface ScoreMeta {
  key: keyof Metrics
  label: string
  hint: string
  gradient: string
  stroke: string
  bar: string
}

const scoreMeta: ScoreMeta[] = [
  {
    key: "accuracy",
    label: "Accuracy",
    hint: "Correct classifications ÷ all classifications",
    gradient: "from-blue-400 to-blue-600",
    stroke: "#2563eb",
    bar: "from-blue-400 to-blue-500",
  },
  {
    key: "precision",
    label: "Precision",
    hint: "Of everything flagged, how much was truly malicious",
    gradient: "from-blue-500 to-blue-700",
    stroke: "#1d4ed8",
    bar: "from-blue-500 to-blue-600",
  },
  {
    key: "recall",
    label: "Recall",
    hint: "Of all real attacks, how many the IDS actually caught",
    gradient: "from-blue-600 to-blue-800",
    stroke: "#1e3a8a",
    bar: "from-blue-600 to-blue-700",
  },
  {
    key: "f1Score",
    label: "F1 Score",
    hint: "Harmonic mean of precision and recall",
    gradient: "from-blue-700 to-blue-900",
    stroke: "#1e3a8a",
    bar: "from-blue-700 to-blue-800",
  },
]

const detectorGradients = [
  "from-blue-400 to-blue-600",
  "from-blue-500 to-blue-700",
  "from-blue-600 to-blue-800",
  "from-blue-700 to-blue-900",
  "from-blue-400 to-blue-700",
  "from-blue-500 to-blue-800",
]

function pct(v: number) {
  if (!Number.isFinite(v)) return 0
  return Math.max(0, Math.min(100, v))
}

function RingGauge({ value, stroke, size = 92 }: { value: number; stroke: string; size?: number }) {
  const r = (size - 12) / 2
  const c = 2 * Math.PI * r
  const dash = c - (c * pct(value)) / 100
  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="shrink-0 -rotate-90">
      <circle cx={size / 2} cy={size / 2} r={r} fill="none" strokeWidth={8} className="gauge-track" />
      <circle
        cx={size / 2}
        cy={size / 2}
        r={r}
        fill="none"
        strokeWidth={8}
        stroke={stroke}
        strokeLinecap="round"
        strokeDasharray={c}
        strokeDashoffset={dash}
        style={{ transition: "stroke-dashoffset .9s cubic-bezier(.2,.8,.2,1)" }}
      />
    </svg>
  )
}

function ScoreCard({
  meta,
  value,
  delta,
  index,
}: {
  meta: ScoreMeta
  value: number | undefined
  delta: number | null
  index: number
}) {
  return (
    <Tooltip>
      <TooltipTrigger
        render={
          <div className="kpi-tile kpi-in sweep-host p-3" style={{ animationDelay: `${index * 60}ms` }} />
        }
      >
        <div className="relative flex items-center gap-3">
          <div className="relative grid place-items-center">
            <RingGauge value={value ?? 0} stroke={meta.stroke} />
            <span
              className={cn(
                "absolute grid h-8 w-8 place-items-center rounded-lg bg-gradient-to-br text-white shadow-md",
                meta.gradient
              )}
            >
              <ShieldCheck className="h-4 w-4" />
            </span>
          </div>
          <div className="min-w-0">
            <p className="text-[10px] font-extrabold uppercase tracking-[0.14em] text-muted-foreground">{meta.label}</p>
            <p className="kpi-value mt-0.5 text-2xl font-black leading-none text-foreground">
              {value === undefined ? "—" : <AnimatedNumber value={value} decimals={1} suffix="%" />}
            </p>
            {value !== undefined && delta !== null && delta !== 0 ? (
              <span
                className={cn(
                  "mt-1.5 inline-flex items-center gap-1 rounded-full px-1.5 py-0.5 text-[10px] font-bold",
                  delta > 0
                    ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
                    : "bg-rose-500/15 text-rose-700 dark:text-rose-300"
                )}
              >
                {delta > 0 ? <TrendingUp className="h-3 w-3" /> : <TrendingDown className="h-3 w-3" />}
                {delta > 0 ? "+" : ""}
                {delta}% vs last cycle
              </span>
            ) : value === undefined ? (
              <span className="mt-1.5 inline-flex items-center gap-1 rounded-full bg-muted px-1.5 py-0.5 text-[10px] font-bold text-muted-foreground">
                not reported
              </span>
            ) : (
              <span className="mt-1.5 inline-flex items-center gap-1 rounded-full bg-muted px-1.5 py-0.5 text-[10px] font-bold text-muted-foreground">
                no prior cycle
              </span>
            )}
          </div>
        </div>
        <div className="relative mt-3 h-1.5 w-full overflow-hidden rounded-full bg-muted">
          <div
            className={cn("h-full rounded-full bg-gradient-to-r transition-[width] duration-700", meta.bar)}
            style={{ width: `${pct(value ?? 0)}%` }}
          />
        </div>
      </TooltipTrigger>
      <TooltipContent className="max-w-[220px]">
        <p className="text-xs font-semibold">{meta.label}</p>
        <p className="mt-0.5 text-xs text-muted-foreground">{meta.hint}</p>
      </TooltipContent>
    </Tooltip>
  )
}

function QualityTile({
  icon: Icon,
  label,
  value,
  hint,
  gradient,
  delay,
}: {
  icon: typeof ShieldAlert
  label: string
  value: string
  hint: string
  gradient: string
  delay: number
}) {
  return (
    <div
      className="flex items-center gap-2.5 rounded-xl border border-border/70 bg-card px-3 py-2.5 lift-hover"
      style={{ animationDelay: `${delay}ms` }}
    >
      <span className={cn("kpi-ico h-8 w-8 bg-gradient-to-br", gradient)}>
        <Icon className="h-3.5 w-3.5" />
      </span>
      <div className="min-w-0">
        <p className="kpi-value text-[15px] font-black leading-none text-foreground">{value}</p>
        <p className="mt-0.5 truncate text-[10px] font-bold uppercase tracking-[0.1em] text-muted-foreground">{label}</p>
      </div>
      <span className="ml-auto hidden shrink-0 font-mono text-[9px] text-muted-foreground xl:block">{hint}</span>
    </div>
  )
}

function MetricsPanelComponent({ evaluation }: MetricsPanelProps) {
  const matrix: ConfusionMatrixData = useMemo(
    () =>
      evaluation?.matrix || {
        truePositive: 0,
        falseNegative: 0,
        falsePositive: 0,
        trueNegative: 0,
      },
    [evaluation]
  )

  const metrics: Metrics = useMemo(() => {
    if (!evaluation) return { accuracy: 0, precision: 0, recall: 0, f1Score: 0 }
    return (
      evaluation.metrics || {
        accuracy: evaluation.accuracy === undefined ? undefined : evaluation.accuracy * 100,
        precision: evaluation.precision * 100,
        recall: evaluation.recall * 100,
        f1Score: evaluation.f1 * 100,
      }
    )
  }, [evaluation])

  const previousMetrics = evaluation?.previousMetrics
  const detectors = evaluation?.detectors ?? []

  // Warning logic (unchanged): flag if recall dropped meaningfully vs previous cycle, or recall is just low
  const recallDelta = previousMetrics ? metrics.recall - previousMetrics.recall : 0
  const hasHighFalseNegatives = metrics.recall < 50
  const recallDropped = previousMetrics !== null && previousMetrics !== undefined && recallDelta < -2

  const { truePositive: tp, falseNegative: fn, falsePositive: fp, trueNegative: tn } = matrix
  const positives = tp + fn
  const negatives = fp + (tn ?? 0)
  const detectionRate = positives > 0 ? (tp / positives) * 100 : 0
  const missRate = positives > 0 ? (fn / positives) * 100 : 0
  const falseAlarmRate = tn !== undefined && negatives > 0 ? (fp / negatives) * 100 : undefined
  const passThrough = tn !== undefined && negatives > 0 ? (tn / negatives) * 100 : undefined

  if (!evaluation) {
    return (
      <EmptyState
        icon={BarChart3}
        title="No evaluation data yet"
        description="Run validation to see accuracy, precision, recall and F1 score"
      />
    )
  }



  return (
    <TooltipProvider>
      <div className="space-y-4">
        {/* Section 1 — score gauges */}
        <div>
          <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
            <h3 className="flex items-center gap-2 text-[13px] font-extrabold tracking-tight text-foreground">
              <span className="kpi-ico h-7 w-7 bg-gradient-to-br from-[#0FA4AF] to-[#7c3aed]">
                <Gauge className="h-3.5 w-3.5" />
              </span>
              Detection quality scores
            </h3>
            <span className="rounded-full border border-border/70 bg-muted/50 px-2.5 py-1 font-mono text-[10px] font-bold text-muted-foreground">
              {evaluation.cycle !== undefined ? `cycle ${evaluation.cycle}` : "current cycle"}
              {evaluation.timestamp ? ` · ${evaluation.timestamp}` : ""}
            </span>
          </div>
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            {scoreMeta.map((meta, i) => {
              const value = metrics[meta.key]
              const prev = previousMetrics?.[meta.key]
              const delta = prev !== undefined && value !== undefined ? Number((value - prev).toFixed(1)) : null
              return <ScoreCard key={meta.key} meta={meta} value={value} delta={delta} index={i} />
            })}
          </div>
        </div>

        {/* Section 2 — derived traffic outcomes */}
        <div className="grid gap-2.5 sm:grid-cols-2 xl:grid-cols-4">
          <QualityTile
            icon={Target}
            label="Attack detection rate"
            value={`${detectionRate.toFixed(1)}%`}
            hint={`${tp}/${positives} malicious`}
            gradient="from-emerald-500 to-teal-600"
            delay={0}
          />
          <QualityTile
            icon={Siren}
            label="Missed attacks"
            value={`${missRate.toFixed(1)}%`}
            hint={`${fn} false negatives`}
            gradient="from-rose-500 to-red-600"
            delay={60}
          />
          <QualityTile
            icon={Crosshair}
            label="False alarms"
            value={falseAlarmRate === undefined ? "—" : `${falseAlarmRate.toFixed(1)}%`}
            hint={`${fp} false positives`}
            gradient="from-amber-500 to-orange-600"
            delay={120}
          />
          <QualityTile
            icon={Percent}
            label="Benign pass-through"
            value={passThrough === undefined ? "—" : `${passThrough.toFixed(1)}%`}
            hint={tn === undefined ? "true negatives not reported" : `${tn}/${negatives} benign`}
            gradient="from-sky-500 to-blue-600"
            delay={180}
          />
        </div>

        {/* Section 3 — health verdict */}
        {hasHighFalseNegatives || recallDropped ? (
          <div className="relative flex items-start gap-3 overflow-hidden rounded-2xl border border-destructive/40 bg-gradient-to-r from-destructive/15 via-destructive/10 to-transparent px-4 py-3.5 shadow-[0_18px_40px_-24px_rgba(244,63,94,.65)]">
            <span className="risk-hatch pointer-events-none absolute inset-y-0 left-0 w-1.5 text-destructive" />
            <span className="kpi-ico h-9 w-9 shrink-0 bg-gradient-to-br from-rose-500 to-red-600">
              <AlertTriangle className="h-4 w-4 animate-pulse" />
            </span>
            <div className="min-w-0">
              <p className="text-[13px] font-extrabold tracking-tight text-destructive">HIGH FALSE NEGATIVES DETECTED</p>
              <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                {hasHighFalseNegatives &&
                  `The model is missing ${fn} attacks, classifying them as benign traffic. Recall is ${metrics.recall.toFixed(1)}%.`}
                {!hasHighFalseNegatives &&
                  recallDropped &&
                  `Recall has decreased by ${Math.abs(recallDelta).toFixed(1)}% compared with the previous evaluation.`}
              </p>
            </div>
          </div>
        ) : (
          <div className="relative flex items-center gap-3 overflow-hidden rounded-2xl border border-emerald-500/40 bg-gradient-to-r from-emerald-500/15 via-emerald-500/10 to-transparent px-4 py-3.5 shadow-[0_18px_40px_-24px_rgba(16,185,129,.65)]">
            <span className="kpi-ico h-9 w-9 shrink-0 bg-gradient-to-br from-emerald-500 to-teal-600">
              <CheckCircle2 className="h-4 w-4" />
            </span>
            <div>
              <p className="text-[13px] font-extrabold tracking-tight text-emerald-700 dark:text-emerald-300">
                MODEL PERFORMANCE NORMAL
              </p>
              <p className="mt-0.5 text-xs text-muted-foreground">
                Recall {metrics.recall.toFixed(1)}% · precision {metrics.precision.toFixed(1)}% · no regression vs previous cycle.
              </p>
            </div>
          </div>
        )}

        {/* Section 4 — per-detector breakdown */}
        <div className="rounded-2xl border border-border/70 bg-muted/20 p-3.5">
          <h3 className="mb-2.5 flex items-center gap-2 text-[13px] font-extrabold tracking-tight text-foreground">
            <span className="kpi-ico h-7 w-7 bg-gradient-to-br from-[#0FA4AF] to-[#7c3aed]">
              <Layers className="h-3.5 w-3.5" />
            </span>
            Per-detector breakdown
            <span className="ml-1 rounded-full bg-foreground px-2 py-0.5 font-mono text-[10px] font-bold text-background">
              {detectors.length}
            </span>
          </h3>
          {detectors.length === 0 ? (
            <p className="rounded-xl border border-dashed border-border bg-card px-3 py-3 text-[12px] text-muted-foreground">
              No per-detector scores in this cycle — only aggregate metrics were reported.
            </p>
          ) : (
            <div className="space-y-2">
              {detectors.map((d, i) => (
                <div
                  key={d.name}
                  className="kpi-in rounded-xl border border-border/60 bg-card px-3 py-2.5 lift-hover"
                  style={{ animationDelay: `${i * 50}ms` }}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="flex items-center gap-2">
                      <span className={cn("kpi-ico h-6 w-6 bg-gradient-to-br", detectorGradients[i % detectorGradients.length])}>
                        <ShieldAlert className="h-3 w-3" />
                      </span>
                      <span className="text-[12.5px] font-bold text-foreground">{d.name}</span>
                    </span>
                    <span className="flex items-center gap-2 font-mono text-[11px] font-bold">
                      <span className="rounded bg-violet-500/12 px-1.5 py-0.5 text-violet-700 dark:text-violet-300">
                        P {(d.precision * 100).toFixed(1)}%
                      </span>
                      <span className="rounded bg-emerald-500/12 px-1.5 py-0.5 text-emerald-700 dark:text-emerald-300">
                        R {(d.recall * 100).toFixed(1)}%
                      </span>
                      <span className="rounded bg-amber-500/12 px-1.5 py-0.5 text-amber-700 dark:text-amber-300">
                        F1 {(d.f1 * 100).toFixed(1)}%
                      </span>
                    </span>
                  </div>
                  <div className="mt-2 grid gap-1.5 sm:grid-cols-3">
                    <div className="flex items-center gap-2">
                      <span className="w-3 font-mono text-[9px] font-bold text-muted-foreground">P</span>
                      <div className="h-1.5 w-full overflow-hidden rounded-full bg-muted">
                        <div
                          className="h-full rounded-full bg-gradient-to-r from-violet-400 to-purple-500 transition-[width] duration-700"
                          style={{ width: `${pct(d.precision * 100)}%` }}
                        />
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="w-3 font-mono text-[9px] font-bold text-muted-foreground">R</span>
                      <div className="h-1.5 w-full overflow-hidden rounded-full bg-muted">
                        <div
                          className="h-full rounded-full bg-gradient-to-r from-emerald-400 to-teal-500 transition-[width] duration-700"
                          style={{ width: `${pct(d.recall * 100)}%` }}
                        />
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="w-3 font-mono text-[9px] font-bold text-muted-foreground">F</span>
                      <div className="h-1.5 w-full overflow-hidden rounded-full bg-muted">
                        <div
                          className="h-full rounded-full bg-gradient-to-r from-amber-400 to-orange-500 transition-[width] duration-700"
                          style={{ width: `${pct(d.f1 * 100)}%` }}
                        />
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Section 5 — confusion matrix */}
        <div className="rounded-2xl border border-border/70 bg-card p-3.5">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <h3 className="flex items-center gap-2 text-[13px] font-extrabold tracking-tight text-foreground">
              <span className="kpi-ico h-7 w-7 bg-gradient-to-br from-[#0FA4AF] to-[#7c3aed]">
                <BarChart3 className="h-3.5 w-3.5" />
              </span>
              Confusion matrix
            </h3>
            <span className="flex flex-wrap items-center gap-1.5 font-mono text-[10px] font-bold">
              <span className="rounded bg-emerald-500/12 px-1.5 py-0.5 text-emerald-700 dark:text-emerald-300">TP {tp}</span>
              <span className="rounded bg-rose-500/12 px-1.5 py-0.5 text-rose-700 dark:text-rose-300">FN {fn}</span>
              <span className="rounded bg-amber-500/12 px-1.5 py-0.5 text-amber-700 dark:text-amber-300">FP {fp}</span>
              <span className="rounded bg-sky-500/12 px-1.5 py-0.5 text-sky-700 dark:text-sky-300">TN {tn ?? "—"}</span>
            </span>
          </div>
          <ConfusionMatrix data={matrix} />
        </div>
      </div>
    </TooltipProvider>
  )
}

export const MetricsPanel = memo(MetricsPanelComponent)
