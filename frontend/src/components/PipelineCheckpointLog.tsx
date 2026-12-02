import type { PipelineCheckpoint } from "@/types/pipeline"
import { Check, Clock3, ListChecks, Loader2, X } from "lucide-react"
import { cn } from "@/lib/utils"

const statusMeta = {
  completed: { text: "Complete", pill: "bg-blue-500/15 text-blue-600 dark:text-blue-400 border-blue-500/30" },
  running: { text: "In Progress", pill: "bg-blue-600/15 text-blue-600 dark:text-blue-400 border-blue-600/30" },
  pending: { text: "Pending", pill: "bg-slate-500/10 text-slate-500 dark:text-slate-400 border-slate-500/20" },
  failed: { text: "Failed", pill: "bg-blue-700/15 text-blue-700 dark:text-blue-500 border-blue-700/30" },
}

export function PipelineCheckpointLog({ checkpoints }: { checkpoints: PipelineCheckpoint[] }) {
  return (
    <section className="relative overflow-hidden rounded-2xl border border-border/70 bg-card shadow-[0_24px_60px_-28px_rgba(0,0,0,.35)]">
      <div className="border-b border-border/60 bg-muted/30 px-6 py-5">
        <div className="flex items-center gap-2">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-blue-600 to-blue-800 text-white shadow">
            <ListChecks className="h-4 w-4" />
          </span>
          <h2 className="text-base font-extrabold tracking-tight text-foreground">Checkpoint Event Log</h2>
          <span className="rounded-full bg-foreground px-2 py-0.5 text-[11px] font-bold text-background">
            {checkpoints.length} events
          </span>
        </div>
      </div>

      {checkpoints.length > 0 ? (
        <div className="max-h-[min(60vh,36rem)] space-y-2 overflow-y-auto p-4 sm:p-6">
          {checkpoints.map((cp, idx) => (
            <div
              key={`${cp.time}-${cp.name}-${idx}`}
              className={cn(
                "flex items-center gap-3 rounded-xl border bg-card px-4 py-3 text-sm transition-all hover:-translate-y-px hover:shadow-md",
                cp.status === "completed" && "border-emerald-500/30",
                cp.status === "failed" && "border-rose-500/30",
                cp.status === "running" && "border-blue-500/40 bg-blue-500/[0.06]",
                cp.status === "pending" && "border-border/60"
              )}
            >
              <span
                className={cn(
                  "flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-white shadow",
                  cp.status === "completed" && "bg-blue-500",
                  cp.status === "failed" && "bg-blue-700",
                  cp.status === "running" && "animate-pulse bg-blue-600",
                  cp.status === "pending" && "bg-slate-400"
                )}
              >
                {cp.status === "completed" ? <Check className="h-3.5 w-3.5" /> : cp.status === "failed" ? <X className="h-3.5 w-3.5" /> : cp.status === "running" ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Clock3 className="h-3.5 w-3.5" />}
              </span>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                  <span className="truncate text-[12px] font-bold text-foreground">{cp.agent}</span>
                  <span className="font-mono text-[11px] text-muted-foreground">{cp.time}</span>
                </div>
                <p className="mt-0.5 break-words text-[12px] text-muted-foreground">{cp.detail}</p>
              </div>
              <span className={cn("shrink-0 rounded-full border px-2.5 py-0.5 text-[11px] font-bold", statusMeta[cp.status].pill)}>
                {statusMeta[cp.status].text}
              </span>
            </div>
          ))}
        </div>
      ) : (
        <div className="flex flex-col items-center justify-center px-6 py-16 text-center">
          <div className="mb-3 rounded-full bg-muted p-3">
            <ListChecks className="h-5 w-5 text-muted-foreground" />
          </div>
          <p className="text-sm font-medium text-foreground">No checkpoint events yet</p>
          <p className="mt-1 max-w-xs text-xs text-muted-foreground">
            Events will appear here when the IDS pipeline starts running.
          </p>
        </div>
      )}
    </section>
  )
}
