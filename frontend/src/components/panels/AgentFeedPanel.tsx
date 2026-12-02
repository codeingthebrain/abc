import { Card } from "@/components/ui/card"
import { AgentFeed } from "@/components/AgentFeed"
import { useAgentFeed } from "@/hooks/useAgentFeed"
import { MessageSquare, Shield, Swords, Bot, Radio } from "lucide-react"
import { cn } from "@/lib/utils"

export function AgentFeedPanel({ active }: { active: boolean }) {
  const { messages, error } = useAgentFeed(active)
  const blue = messages.filter((m) => m.agent === "blue").length
  const red = messages.filter((m) => m.agent === "red").length
  const orc = messages.filter((m) => m.agent === "orchestrator").length

  return (
    <Card className="relative overflow-hidden border-violet-500/20 p-0 shadow-[0_24px_60px_-28px_rgba(124,58,237,.5)]">
      <div className="pointer-events-none absolute inset-x-0 top-0 h-32 bg-gradient-to-r from-violet-500/15 via-purple-500/10 to-fuchsia-500/12" />
      <div className="relative flex flex-wrap items-center justify-between gap-3 border-b border-border/60 bg-white/60 px-5 py-4 backdrop-blur-md dark:bg-black/20">
        <div className="flex items-center gap-3">
          <span className="relative flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-violet-500 to-purple-700 text-white shadow-[0_12px_28px_-12px_rgba(124,58,237,.9)]">
            <MessageSquare className="h-5 w-5" />
            {active && (
              <span className="absolute -right-1 -top-1 flex h-3.5 w-3.5">
                <span className="absolute h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
                <span className="relative h-3.5 w-3.5 rounded-full border-2 border-white bg-emerald-500" />
              </span>
            )}
          </span>
          <div>
            <h2 className="flex items-center gap-2 text-[15px] font-extrabold tracking-tight text-foreground">
              Agent Communications
              <span className={cn("flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-extrabold tracking-widest", active ? "bg-emerald-500/15 text-emerald-600 dark:text-emerald-300" : "bg-muted text-muted-foreground")}>
                <Radio className={cn("h-3 w-3", active && "animate-pulse")} />
                {active ? "STREAMING" : "IDLE"}
              </span>
            </h2>
            <p className="text-[12px] text-muted-foreground">Blue (defense) · Red (attack) · Orchestrator (LangGraph)</p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2 text-[11px] font-bold">
          <span className="flex items-center gap-1.5 rounded-full border border-sky-500/30 bg-sky-500/10 px-2.5 py-1 text-sky-700 dark:text-sky-300"><Shield className="h-3 w-3" />{blue}</span>
          <span className="flex items-center gap-1.5 rounded-full border border-rose-500/30 bg-rose-500/10 px-2.5 py-1 text-rose-600 dark:text-rose-300"><Swords className="h-3 w-3" />{red}</span>
          <span className="flex items-center gap-1.5 rounded-full border border-violet-500/30 bg-violet-500/10 px-2.5 py-1 text-violet-700 dark:text-violet-300"><Bot className="h-3 w-3" />{orc}</span>
          <span className="rounded-full bg-foreground px-2.5 py-1 font-mono text-background">{messages.length} msgs</span>
        </div>
      </div>
      <div className="relative p-4">
        {error && (
          <div className="mb-3 rounded-xl border border-destructive/30 bg-destructive/10 p-2.5 text-[12px] font-semibold text-destructive">
            {error}
          </div>
        )}
        <AgentFeed messages={messages} />
      </div>
    </Card>
  )
}
