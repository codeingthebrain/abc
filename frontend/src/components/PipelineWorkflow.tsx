import React from "react"
import type { PipelineNode } from "@/types/pipeline"
import { Loader2, Check, Clock3, X, Workflow, CircleDot, Hourglass, OctagonX, ServerCog, Boxes, Radar, BrainCircuit, ShieldCheck, RefreshCcw, Flag } from "lucide-react"
import { cn } from "@/lib/utils"

export interface PipelineWorkflowProps {
  pipelineNodes?: PipelineNode[]
  error?: string | null
}

export interface StageItem {
  number: number
  title: string
  subtitle: string
  icon: React.ElementType
  gradient: string
  ring: string
  tone: string
}

const statusMeta = {
  completed: { text: "Complete", icon: Check, pill: "border-emerald-500/30 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300" },
  running: { text: "In Progress", icon: Loader2, pill: "border-amber-500/35 bg-amber-500/15 text-amber-700 dark:text-amber-300" },
  pending: { text: "Pending", icon: Clock3, pill: "border-blue-500/30 bg-blue-500/10 text-blue-700 dark:text-blue-300" },
  failed: { text: "Failed", icon: X, pill: "border-rose-500/30 bg-rose-500/15 text-rose-700 dark:text-rose-300" },
}

// 7 orchestration stages according to actual IDS backend architecture
const stages: StageItem[] = [
  {
    number: 1,
    title: "Host Planning",
    subtitle: "Planning",
    icon: ServerCog,
    gradient: "from-cyan-500 to-teal-600",
    ring: "ring-cyan-500/25",
    tone: "border-cyan-300/70 bg-cyan-50/35 dark:border-cyan-400/30 dark:bg-cyan-500/[0.04]",
  },
  {
    number: 2,
    title: "Lab Deployer",
    subtitle: "Containerlab",
    icon: Boxes,
    gradient: "from-blue-500 to-indigo-600",
    ring: "ring-blue-500/25",
    tone: "border-blue-300/70 bg-blue-50/35 dark:border-blue-400/30 dark:bg-blue-500/[0.04]",
  },
  {
    number: 3,
    title: "Traffic Capture",
    subtitle: "Packet Monitor",
    icon: Radar,
    gradient: "from-violet-500 to-purple-700",
    ring: "ring-violet-500/25",
    tone: "border-violet-300/70 bg-violet-50/35 dark:border-violet-400/30 dark:bg-violet-500/[0.04]",
  },
  {
    number: 4,
    title: "Attack & ML Runner",
    subtitle: "Analysis",
    icon: BrainCircuit,
    gradient: "from-amber-400 to-orange-600",
    ring: "ring-amber-500/25",
    tone: "border-amber-300/70 bg-amber-50/35 dark:border-amber-400/30 dark:bg-amber-500/[0.04]",
  },
  {
    number: 5,
    title: "Validator",
    subtitle: "Ground Truth",
    icon: ShieldCheck,
    gradient: "from-rose-500 to-pink-700",
    ring: "ring-rose-500/25",
    tone: "border-rose-300/70 bg-rose-50/35 dark:border-rose-400/30 dark:bg-rose-500/[0.04]",
  },
  {
    number: 6,
    title: "Feedback Controller",
    subtitle: "Retrain",
    icon: RefreshCcw,
    gradient: "from-emerald-500 to-green-700",
    ring: "ring-emerald-500/25",
    tone: "border-emerald-300/70 bg-emerald-50/35 dark:border-emerald-400/30 dark:bg-emerald-500/[0.04]",
  },
  {
    number: 7,
    title: "Coordinator",
    subtitle: "Finish",
    icon: Flag,
    gradient: "from-indigo-500 to-violet-700",
    ring: "ring-indigo-500/25",
    tone: "border-indigo-300/70 bg-indigo-50/35 dark:border-indigo-400/30 dark:bg-indigo-500/[0.04]",
  },
]

export function PipelineWorkflow({ pipelineNodes, error = null }: PipelineWorkflowProps) {
  const total = stages.length
  
  // Use pipelineNodes if provided (for sequential animation), otherwise fallback to 0s
  let completedCount = 0
  let failedCount = 0
  let activeCount = 0
  
  const getStageStatus = (index: number): "completed" | "running" | "pending" | "failed" => {
    if (pipelineNodes && pipelineNodes[index]) {
      return pipelineNodes[index].status
    }
    return "pending"
  }

  if (pipelineNodes) {
    completedCount = pipelineNodes.filter(n => n.status === "completed").length
    failedCount = pipelineNodes.filter(n => n.status === "failed").length
    activeCount = pipelineNodes.filter(n => n.status === "running").length
  }

  // Calculate progress percentage based strictly on completed stages
  const progressPct = total > 0 ? Math.round((completedCount / total) * 100) : 0
  const pendingCount = Math.max(0, total - completedCount - failedCount - activeCount)

  return (
    <div className="relative mt-6 w-full overflow-hidden rounded-2xl border border-border/70 bg-card shadow-[0_24px_60px_-28px_rgba(0,0,0,.35)]">
      <div className="pointer-events-none absolute inset-x-0 top-0 h-40 bg-gradient-to-r from-blue-500/15 via-blue-400/15 to-blue-300/15" />
      <div className="topo-grid pointer-events-none absolute inset-0 opacity-60" />
      {/* Header */}
      <div className="relative flex flex-wrap items-center justify-between gap-4 border-b border-border/60 bg-white/60 px-6 py-5 backdrop-blur-md dark:bg-black/20">
        <div className="flex items-center gap-4">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-[#0FA4AF] via-[#7c3aed] to-[#0b6f77] text-white shadow-[0_14px_30px_-12px_rgba(37,99,235,.7)]">
            <Workflow className="h-6 w-6" />
          </div>
          <div>
            <h2 className="text-lg font-extrabold tracking-tight text-foreground">Pipeline Workflow</h2>
            <p className="text-[13px] text-muted-foreground">Agentic IDS orchestration • 7 autonomous stages</p>
          </div>
        </div>
        <div className="flex items-center gap-2 rounded-full border border-blue-500/30 bg-blue-500/10 text-blue-600 dark:text-blue-400">
          <span className="relative flex h-2.5 w-2.5">
            <span className="absolute h-full w-full animate-ping rounded-full bg-blue-500 opacity-60" />
            <span className="relative h-2.5 w-2.5 rounded-full bg-blue-500" />
          </span>
          LIVE
        </div>
      </div>

      {/* Stats + progress */}
      <div className="relative flex flex-wrap items-center gap-2.5 px-6 py-4">
        <span className="flex items-center gap-1.5 rounded-full bg-foreground px-3.5 py-1.5 text-[12px] font-bold text-background">
          <CircleDot className="h-3.5 w-3.5" /> {total} Stages
        </span>
        <span className="flex items-center gap-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3.5 py-1.5 text-[12px] font-bold text-emerald-700 dark:text-emerald-300">
          <Check className="h-3.5 w-3.5" /> {completedCount} Complete
        </span>
        <span className="flex items-center gap-1.5 rounded-full border border-amber-500/35 bg-amber-500/10 px-3.5 py-1.5 text-[12px] font-bold text-amber-700 dark:text-amber-300">
          <Hourglass className="h-3.5 w-3.5" /> {activeCount} In Progress
        </span>
        <span className="flex items-center gap-1.5 rounded-full border border-blue-500/30 bg-blue-500/10 px-3.5 py-1.5 text-[12px] font-bold text-blue-700 dark:text-blue-300">
          <Clock3 className="h-3.5 w-3.5" /> {pendingCount} Pending
        </span>
        <span className="flex items-center gap-1.5 rounded-full border border-rose-500/30 bg-rose-500/10 px-3.5 py-1.5 text-[12px] font-bold text-rose-700 dark:text-rose-300">
          <OctagonX className="h-3.5 w-3.5" /> {failedCount} Failed
        </span>
        <div className="ml-auto flex items-center gap-3">
          <span className="bg-gradient-to-r from-blue-600 to-blue-500 bg-clip-text text-2xl font-black tabular-nums text-transparent">{progressPct}%</span>
          <div className="h-2.5 w-36 overflow-hidden rounded-full bg-muted">
            <div className="h-full rounded-full bg-gradient-to-r from-[#0FA4AF] via-emerald-500 to-teal-400 transition-all duration-700" style={{ width: `${progressPct}%` }} />
          </div>
        </div>
      </div>

      {/* Pipeline Diagram */}
      <div className="relative px-6 py-7 overflow-x-auto">
        <div className="pointer-events-none absolute left-6 right-6 top-1/2 h-[3px] -translate-y-8 rounded-full bg-muted" />
        <div
          className="pointer-events-none absolute left-6 top-1/2 h-[3px] -translate-y-8 rounded-full bg-gradient-to-r from-[#0FA4AF] via-violet-500 to-emerald-500 transition-all duration-700"
          style={{ width: `calc((100% - 3rem) * ${progressPct} / 100)` }}
        />
        <div className="relative flex items-stretch gap-3 min-w-max">
          {stages.map((stage, index) => {
            const status = getStageStatus(index)
            const Icon = stage.icon
            const SIcon = statusMeta[status].icon
            const done = status === "completed"
            const running = status === "running"
            const failed = status === "failed"
            return (
              <React.Fragment key={stage.number}>
                <div
                  className={cn(
                    "relative w-[168px] shrink-0 rounded-2xl border bg-white/90 p-4 text-center backdrop-blur transition-all duration-300 hover:-translate-y-1.5 dark:bg-white/[0.04]",
                    done && "border-emerald-500/40 shadow-[0_16px_40px_-18px_rgba(16,185,129,.6)]",
                    running && "pipe-running-glow border-amber-400/70 bg-amber-50/60 dark:bg-amber-500/10",
                    failed && "border-rose-500/50 shadow-[0_16px_40px_-18px_rgba(244,63,94,.6)]",
                    !done && !running && !failed && cn(stage.tone, "shadow-sm hover:shadow-lg")
                  )}
                >
                  {running && <span className="pipe-shimmer pointer-events-none absolute inset-0 rounded-2xl" />}
                  <span className={cn("pointer-events-none absolute inset-x-0 top-0 h-1 rounded-t-2xl bg-gradient-to-r", stage.gradient)} />
                  <span className={cn("absolute -top-3 left-1/2 flex h-7 w-7 -translate-x-1/2 items-center justify-center rounded-full text-[12px] font-black text-white shadow-lg ring-4",
                    done ? "bg-emerald-500 ring-emerald-500/20" : running ? "bg-amber-500 ring-amber-500/25" : failed ? "bg-rose-600 ring-rose-600/20" : cn("bg-gradient-to-br", stage.gradient, stage.ring))}>
                    {done ? <Check className="h-3.5 w-3.5" /> : stage.number}
                  </span>
                  <div className={cn("mx-auto mb-2.5 mt-2 flex h-[52px] w-[52px] items-center justify-center rounded-2xl bg-gradient-to-br text-white shadow-md ring-4", stage.gradient, stage.ring)}>
                    <Icon className="h-6 w-6" />
                  </div>
                  <h3 className="text-[13px] font-extrabold leading-tight tracking-tight text-foreground">{stage.title}</h3>
                  <p className="mt-0.5 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">{stage.subtitle}</p>
                  <div className={cn("mx-auto mt-3 flex w-fit items-center gap-1 rounded-full border px-2.5 py-1 text-[11px] font-bold", statusMeta[status].pill)}>
                    <SIcon className={cn("h-3 w-3", running && "animate-spin")} />
                    {statusMeta[status].text}
                  </div>
                  <span className={cn("mx-auto mt-2 block h-1 w-10 rounded-full", done ? "bg-emerald-500" : running ? "animate-pulse bg-amber-500" : failed ? "bg-rose-600" : "bg-blue-400")} />
                </div>
                {index < stages.length - 1 && (
                  <div className="flex w-8 shrink-0 flex-col items-center justify-center gap-1">
                    <span className={cn("flex h-6 w-6 items-center justify-center rounded-full border text-[13px] font-black",
                      getStageStatus(index) === "completed" ? "border-emerald-500/40 bg-emerald-500 text-white" : "border-border bg-muted text-muted-foreground")}>
                      ›
                    </span>
                    <span className="text-[9px] font-bold uppercase tracking-widest text-muted-foreground">S{index + 2}</span>
                  </div>
                )}
              </React.Fragment>
            )
          })}
        </div>
      </div>

      {/* Error Banner */}
      {error && (
        <div className="relative border-t border-blue-700/30 bg-gradient-to-r from-blue-700/15 via-blue-700/5 to-transparent px-6 py-4">
          <div className="flex items-center gap-3">
            <div className="flex h-8 w-8 items-center justify-center rounded-full bg-blue-700 font-bold text-white shadow-lg">
              <X className="h-4 w-4" />
            </div>
            <div>
              <p className="text-sm font-bold text-blue-700 dark:text-blue-400">Pipeline Error</p>
              <p className="text-xs text-blue-500">{error}</p>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

export default PipelineWorkflow
