import { memo, useState } from "react"
import { cn } from "@/lib/utils"
import { EmptyState } from "@/components/EmptyState"
import { SeverityBadge } from "@/components/SeverityBadge"
import { Button } from "@/components/ui/button"
import { type Attack, type AttackType, type Severity } from "@/types/attack"
import {
  ShieldAlert,
  ShieldCheck,
  ChevronDown,
  Check,
  Siren,
  Crosshair,
  Network,
  Radio,
  Waves,
  ArrowRight,
  Hash,
  CircleDot,
  type LucideIcon,
} from "lucide-react"

interface AttackTimelineProps {
  attacks: Attack[]
  onAcknowledge: (id: string) => void
}

const severityMeta: Record<
  Severity,
  { label: string; icon: LucideIcon; gradient: string; dot: string; glow: string; tile: string }
> = {
  critical: {
    label: "Critical",
    icon: Siren,
    gradient: "from-rose-500 to-red-600",
    dot: "bg-rose-500",
    glow: "hover:shadow-[0_20px_45px_-18px_rgba(244,63,94,.6)] hover:border-rose-400/60",
    tile: "from-rose-500/15 via-rose-500/5 to-transparent",
  },
  high: {
    label: "High",
    icon: ShieldAlert,
    gradient: "from-amber-500 to-orange-600",
    dot: "bg-amber-500",
    glow: "hover:shadow-[0_20px_45px_-18px_rgba(245,158,11,.6)] hover:border-amber-400/60",
    tile: "from-amber-500/15 via-amber-500/5 to-transparent",
  },
  medium: {
    label: "Medium",
    icon: CircleDot,
    gradient: "from-sky-500 to-blue-600",
    dot: "bg-sky-500",
    glow: "hover:shadow-[0_20px_45px_-18px_rgba(14,165,233,.6)] hover:border-sky-400/60",
    tile: "from-sky-500/15 via-sky-500/5 to-transparent",
  },
  low: {
    label: "Low",
    icon: ShieldCheck,
    gradient: "from-emerald-500 to-teal-600",
    dot: "bg-emerald-500",
    glow: "hover:shadow-[0_20px_45px_-18px_rgba(16,185,129,.6)] hover:border-emerald-400/60",
    tile: "from-emerald-500/15 via-emerald-500/5 to-transparent",
  },
}

const typeIcon: Record<AttackType, LucideIcon> = {
  "Port Scan": Crosshair,
  "SSH Bruteforce": ShieldAlert,
  DDoS: Waves,
  "Lateral Movement": Network,
  C2: Radio,
}

const typeAccent: Record<AttackType, string> = {
  "Port Scan": "from-cyan-500 to-teal-600",
  "SSH Bruteforce": "from-violet-500 to-purple-600",
  DDoS: "from-orange-500 to-amber-600",
  "Lateral Movement": "from-fuchsia-500 to-pink-600",
  C2: "from-rose-500 to-red-600",
}

function AttackTimelineComponent({ attacks, onAcknowledge }: AttackTimelineProps) {
  const [expandedId, setExpandedId] = useState<string | null>(null)

  return (
    <div className="space-y-3.5">
      {attacks.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-border bg-muted/20 px-4 py-3">
          <EmptyState
            icon={ShieldCheck}
            title="No attacks detected yet"
            description="Deploy the lab and start the pipeline — Red-Team events stream here as the detectors fire."
          />
        </div>
      ) : (
        <div className="relative space-y-2.5 pb-1 pl-5 sm:pl-6">
          <span className="rail-line pointer-events-none absolute bottom-2 left-[7px] top-2 w-px sm:left-[9px]" aria-hidden />
          {attacks.map((attack, idx) => {
            const meta = severityMeta[attack.severity]
            const TypeIcon = typeIcon[attack.type]
            const expanded = expandedId === attack.id
            return (
              <div
                key={attack.id}
                className="timeline-item relative"
                style={{ animationDelay: `${Math.min(idx * 45, 400)}ms` }}
              >
                <span
                  className={cn(
                    "absolute -left-5 top-4 flex h-3.5 w-3.5 items-center justify-center rounded-full ring-4 ring-background sm:-left-6",
                    meta.dot,
                    attack.severity === "critical" && "animate-pulse"
                  )}
                  aria-hidden
                >
                  <span className="h-1.5 w-1.5 rounded-full bg-white/90" />
                </span>

                <div
                  className={cn(
                    "group overflow-hidden rounded-2xl border bg-card shadow-[0_8px_24px_-16px_rgba(0,0,0,.4)] transition-all duration-300",
                    "border-border/70 hover:-translate-y-0.5",
                    meta.glow,
                    expanded && "ring-1 ring-foreground/10"
                  )}
                >
                  <button
                    type="button"
                    onClick={() => setExpandedId(expanded ? null : attack.id)}
                    aria-expanded={expanded}
                    className="flex w-full items-center gap-3 px-3.5 py-3 text-left"
                  >
                    <span className={cn("kpi-ico h-10 w-10 shrink-0 bg-gradient-to-br", typeAccent[attack.type])}>
                      <TypeIcon className="h-4 w-4" />
                    </span>

                    <span className="min-w-0 flex-1">
                      <span className="flex flex-wrap items-center gap-2">
                        <span className="text-[13.5px] font-extrabold tracking-tight text-foreground">{attack.type}</span>
                        <SeverityBadge severity={attack.severity} />
                        {attack.acknowledged && (
                          <span className="flex items-center gap-1 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2 py-0.5 text-[10px] font-bold text-emerald-700 dark:text-emerald-300">
                            <Check className="h-2.5 w-2.5" /> ACK
                          </span>
                        )}
                      </span>

                      <span className="mt-1.5 flex flex-wrap items-center gap-x-2.5 gap-y-1 font-mono text-[11px] text-muted-foreground">
                        <span className="flex items-center gap-1">
                          <Hash className="h-3 w-3 opacity-60" />
                          {attack.id}
                        </span>
                        <span className="flex items-center gap-1 text-foreground/80">
                          {attack.sourceIp}
                          <ArrowRight className="h-3 w-3 opacity-60" />
                          {attack.targetIp}
                        </span>
                        <span className="rounded bg-muted px-1.5 py-0.5">port {attack.port}</span>
                        <span className="tabular-nums opacity-80">{attack.timestamp}</span>
                      </span>
                    </span>

                    <span className="flex shrink-0 items-center gap-1.5">
                      <ChevronDown
                        className={cn("h-4 w-4 text-muted-foreground transition-transform duration-300", expanded && "rotate-180")}
                      />
                    </span>
                  </button>

                  {expanded && (
                    <div className="border-t border-dashed border-border bg-muted/25 px-3.5 py-3">
                      <div className="grid gap-2 sm:grid-cols-3">
                        {[
                          { k: "Source", v: attack.sourceIp },
                          { k: "Target", v: attack.targetIp },
                          { k: "Port", v: String(attack.port) },
                        ].map((f) => (
                          <div key={f.k} className="rounded-xl border border-border/60 bg-card px-3 py-2">
                            <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-muted-foreground">{f.k}</p>
                            <p className="mt-0.5 font-mono text-[12px] font-bold text-foreground">{f.v}</p>
                          </div>
                        ))}
                      </div>
                      <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                        <p className="text-[11px] text-muted-foreground">
                          Flagged by the <strong className="text-foreground">{attack.type}</strong> detector · severity{" "}
                          <strong className="text-foreground">{meta.label}</strong>
                        </p>
                        {!attack.acknowledged && (
                          <Button size="sm" className="gap-1.5" onClick={() => onAcknowledge(attack.id)}>
                            <Check className="h-3.5 w-3.5" /> Acknowledge
                          </Button>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            )
          })}
        </div>
      )}

      {attacks.length > 0 && (
        <p className="text-right font-mono text-[10px] uppercase tracking-[0.14em] text-muted-foreground">
          {attacks.length} events
        </p>
      )}
    </div>
  )
}

export const AttackTimeline = memo(AttackTimelineComponent)


