import { Card } from "@/components/ui/card"
import { AttackTimeline } from "@/components/AttackTimeline"
import { useAttackFeed } from "@/hooks/useAttackFeed"
import { ShieldAlert, Radio } from "lucide-react"
import { cn } from "@/lib/utils"
import { type Attack } from "@/types/attack"

interface AttackTimelinePanelProps {
  active: boolean
  attacks?: Attack[]
  error?: string | null
  acknowledge?: (id: string) => void
}

export function AttackTimelinePanel({ active, attacks: attacksProp, error: errorProp, acknowledge: acknowledgeProp }: AttackTimelinePanelProps) {
  const feed = useAttackFeed(attacksProp ? false : active, !attacksProp)
  const attacks = attacksProp ?? feed.attacks
  const error = errorProp ?? feed.error
  const acknowledge = acknowledgeProp ?? feed.acknowledge

  return (
    <Card className="relative min-h-[420px] overflow-hidden border-rose-500/20 p-0 shadow-[0_24px_60px_-28px_rgba(225,29,72,.5)]">
      <div className="pointer-events-none absolute inset-x-0 top-0 h-32 bg-gradient-to-r from-rose-500/15 via-red-500/10 to-orange-500/12" />
      <div className="relative flex flex-wrap items-center justify-between gap-3 border-b border-border/60 bg-white/60 px-5 py-4 backdrop-blur-md dark:bg-black/20">
        <div className="flex items-center gap-3">
          <span className="relative flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-rose-500 to-red-600 text-white shadow-[0_12px_28px_-12px_rgba(225,29,72,.9)]">
            <ShieldAlert className="h-5 w-5" />
            {active && (
              <span className="absolute -right-1 -top-1 flex h-3.5 w-3.5">
                <span className="absolute h-full w-full animate-ping rounded-full bg-rose-400 opacity-75" />
                <span className="relative h-3.5 w-3.5 rounded-full border-2 border-white bg-rose-500" />
              </span>
            )}
          </span>
          <div>
            <h2 className="flex items-center gap-2 text-[15px] font-extrabold tracking-tight text-foreground">
              Attack Timeline
              <span className={cn("flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-extrabold tracking-widest", active ? "bg-emerald-500/15 text-emerald-600 dark:text-emerald-300" : "bg-muted text-muted-foreground")}>
                <Radio className={cn("h-3 w-3", active && "animate-pulse")} />
                {active ? "LIVE" : "IDLE"}
              </span>
            </h2>
          </div>
        </div>
      </div>
      <div className="relative p-4">
        {error && (
          <div className="mb-3 rounded-xl border border-destructive/30 bg-destructive/10 p-2.5 text-[12px] font-semibold text-destructive">
            {error}
          </div>
        )}
        <AttackTimeline attacks={attacks} onAcknowledge={acknowledge} />
      </div>
    </Card>
  )
}
