import { Card } from "@/components/ui/card"
import { MetricsPanel } from "@/components/MetricsPanel"
import { type EvaluationResult } from "@/types/evaluation"
import { cn } from "@/lib/utils"
import { BarChart3, Gauge, Layers, Percent, Radio, Target, TrendingUp } from "lucide-react"

interface MetricsPanelWrapperProps {
  evaluation: EvaluationResult | null
  error?: string | null
  active?: boolean
}

export function MetricsPanelWrapper({ evaluation, error, active = false }: MetricsPanelWrapperProps) {
  const metrics = evaluation?.metrics
  const fmt = (v: number | undefined) => (v === undefined ? "—" : `${v.toFixed(1)}%`)

  const pills = [
    { label: "Accuracy", value: fmt(metrics?.accuracy), icon: Gauge, tone: "border-blue-500/30 bg-blue-500/10 text-blue-700 dark:text-blue-400" },
    { label: "Precision", value: fmt(metrics?.precision), icon: Target, tone: "border-blue-600/30 bg-blue-600/10 text-blue-800 dark:text-blue-500" },
    { label: "Recall", value: fmt(metrics?.recall), icon: TrendingUp, tone: "border-blue-700/30 bg-blue-700/10 text-blue-900 dark:text-blue-600" },
    { label: "F1", value: fmt(metrics?.f1Score), icon: Percent, tone: "border-blue-800/30 bg-blue-800/10 text-blue-900 dark:text-blue-600" },
    { label: "Detectors", value: String(evaluation?.detectors?.length ?? 0), icon: Layers, tone: "border-blue-400/30 bg-blue-400/10 text-blue-700 dark:text-blue-500" },
  ]

  return (
    <Card className="relative overflow-hidden border-blue-500/20 p-0 shadow-[0_24px_60px_-28px_rgba(37,99,235,.5)]">
      <div className="pointer-events-none absolute inset-x-0 top-0 h-32 bg-gradient-to-r from-blue-500/15 via-teal-500/10 to-cyan-500/12" />
      <div className="relative flex flex-wrap items-center justify-between gap-3 border-b border-border/60 bg-white/60 px-5 py-4 backdrop-blur-md dark:bg-black/20">
        <div className="flex items-center gap-3">
          <span className="relative flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-blue-500 to-blue-700 text-white shadow-[0_12px_28px_-12px_rgba(37,99,235,.9)]">
            <BarChart3 className="h-5 w-5" />
            {active && (
              <span className="absolute -right-1 -top-1 flex h-3.5 w-3.5">
                <span className="absolute h-full w-full animate-ping rounded-full bg-blue-400 opacity-75" />
                <span className="relative h-3.5 w-3.5 rounded-full border-2 border-white bg-blue-500" />
              </span>
            )}
          </span>
          <div>
            <h2 className="flex items-center gap-2 text-[15px] font-extrabold tracking-tight text-foreground">
              Model Metrics
              <span
                className={cn(
                  "flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-extrabold tracking-widest",
                  active ? "bg-emerald-500/15 text-emerald-600 dark:text-emerald-300" : "bg-muted text-muted-foreground"
                )}
              >
                <Radio className={cn("h-3 w-3", active && "animate-pulse")} />
                {active ? "EVALUATING" : "IDLE"}
              </span>
            </h2>
            <p className="text-[12px] text-muted-foreground">
              Confusion matrix, derived detection rates & per-detector precision / recall / F1
            </p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2 text-[11px] font-bold">
          {pills.map((p) => (
            <span key={p.label} className={cn("flex items-center gap-1.5 rounded-full border px-2.5 py-1", p.tone)}>
              <p.icon className="h-3 w-3" />
              <span className="text-muted-foreground">{p.label}</span>
              <span className="font-mono">{p.value}</span>
            </span>
          ))}
          {evaluation?.cycle !== undefined && (
            <span className="rounded-full bg-foreground px-2.5 py-1 font-mono text-background">cycle {evaluation.cycle}</span>
          )}
        </div>
      </div>
      <div className="relative p-4 sm:p-5">
        {error && (
          <div className="mb-3 rounded-xl border border-destructive/30 bg-destructive/10 p-2.5 text-[12px] font-semibold text-destructive">
            {error}
          </div>
        )}
        <MetricsPanel evaluation={evaluation} />
      </div>
    </Card>
  )
}
