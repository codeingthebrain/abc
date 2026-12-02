import { Card } from "@/components/ui/card"
import { Network, Database, BrainCircuit, ShieldAlert, CheckCircle2, RotateCcw, Server, Workflow } from "lucide-react"
import { cn } from "@/lib/utils"

const steps = [
  { icon: Server, num: "01", title: "Host Planning", description: "Agent determines optimal topology and host count.", gradient: "from-violet-500 to-purple-600", glow: "shadow-[0_14px_30px_-12px_rgba(139,92,246,.7)]" },
  { icon: Network, num: "02", title: "Lab Deployer", description: "Containerlab provisions routers, switches, hosts.", gradient: "from-sky-500 to-blue-600", glow: "shadow-[0_14px_30px_-12px_rgba(14,165,233,.7)]" },
  { icon: Database, num: "03", title: "Traffic Capture", description: "Live sniffer exports PCAP traffic to CSV.", gradient: "from-emerald-500 to-teal-600", glow: "shadow-[0_14px_30px_-12px_rgba(16,185,129,.7)]" },
  { icon: BrainCircuit, num: "04", title: "Attack & ML", description: "Red-Team attacks while 6 ML detectors analyze.", gradient: "from-amber-500 to-orange-600", glow: "shadow-[0_14px_30px_-12px_rgba(245,158,11,.7)]" },
  { icon: ShieldAlert, num: "05", title: "Validator", description: "Compares predictions vs ground truth precision.", gradient: "from-indigo-500 to-violet-600", glow: "shadow-[0_14px_30px_-12px_rgba(99,102,241,.7)]" },
  { icon: CheckCircle2, num: "06", title: "Coordinator", description: "Aggregates metrics and generates final report.", gradient: "from-teal-500 to-cyan-600", glow: "shadow-[0_14px_30px_-12px_rgba(15,164,175,.7)]" },
]

export function OrchestrationReference() {
  return (
    <Card className="relative overflow-hidden border-border/70 p-0 shadow-[0_24px_60px_-28px_rgba(0,0,0,.35)]">
      <div className="pointer-events-none absolute inset-x-0 top-0 h-36 bg-gradient-to-r from-violet-500/15 via-[#0FA4AF]/15 to-emerald-500/15" />
      <div className="topo-grid pointer-events-none absolute inset-0 opacity-50" />
      <div className="relative flex flex-wrap items-center justify-between gap-3 border-b border-border/60 bg-white/60 px-5 py-4 backdrop-blur-md dark:bg-black/20">
        <div className="flex items-center gap-3">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-[#0FA4AF] via-[#7c3aed] to-[#0b6f77] text-white shadow-lg">
            <Workflow className="h-5 w-5" />
          </span>
          <div>
            <h2 className="text-[15px] font-extrabold tracking-tight text-foreground">Agentic Orchestration Architecture</h2>
            <p className="text-[12px] text-muted-foreground">LangGraph pipeline reference — autonomous stages streaming live below</p>
          </div>
        </div>
        <span className="rounded-full border border-border/70 bg-card px-3 py-1.5 font-mono text-[11px] font-bold text-muted-foreground">6 stages + feedback loop</span>
      </div>
      <div className="relative p-5">
        <div className="relative grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
          {steps.map((step) => (
            <div key={step.num} className="group relative rounded-2xl border border-border/70 bg-card/90 p-3.5 text-center shadow-sm backdrop-blur transition-all duration-300 hover:-translate-y-1.5 hover:shadow-xl">
              <span className={cn("mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br text-white transition-transform duration-300 group-hover:scale-110 group-hover:rotate-3", step.gradient, step.glow)}>
                <step.icon className="h-5 w-5" strokeWidth={2} />
              </span>
              <p className="mt-2.5 font-mono text-[10px] font-black tracking-[0.18em] text-muted-foreground">STAGE {step.num}</p>
              <h3 className="mt-0.5 text-[13px] font-extrabold tracking-tight text-foreground">{step.title}</h3>
              <p className="mt-1 min-h-10 text-[11px] leading-relaxed text-muted-foreground">{step.description}</p>
              <span className={cn("mx-auto mt-2 block h-1 w-10 rounded-full bg-gradient-to-r", step.gradient)} />
            </div>
          ))}
        </div>
        <div className="mt-4 flex flex-wrap items-center gap-3 rounded-2xl border border-pink-500/25 bg-gradient-to-r from-pink-500/10 via-fuchsia-500/[0.07] to-transparent px-4 py-3">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-pink-500 to-rose-600 text-white shadow-lg">
            <RotateCcw className="h-4 w-4" />
          </span>
          <div className="min-w-0 flex-1">
            <p className="text-[12px] font-extrabold tracking-tight text-foreground">Dynamic Feedback Loop <span className="font-mono text-muted-foreground">Stage 5 → Stage 4</span></p>
            <p className="text-[12px] text-muted-foreground">Validator misses trigger the <strong className="text-foreground">Feedback Controller</strong> — retrain, re-tune, re-route.</p>
          </div>
          <span className="rounded-full border border-pink-500/30 bg-pink-500/10 px-3 py-1 text-[11px] font-bold text-pink-600 dark:text-pink-300">self-healing</span>
        </div>
      </div>
    </Card>
  )
}
