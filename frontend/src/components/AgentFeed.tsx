import { memo } from "react"
import { cn } from "@/lib/utils"
import { type AgentMessage, type AgentType } from "@/types/agent"
import { MessageSquare, Shield, Swords, Bot } from "lucide-react"
import { EmptyState } from "@/components/EmptyState"

interface AgentFeedProps {
  messages: AgentMessage[]
}

const agentConfig: Record<AgentType, { label: string; short: string; icon: typeof Shield; ring: string; badge: string; bar: string; glow: string }> = {
  blue: { label: "BLUE AGENT", short: "BLU", icon: Shield, ring: "border-sky-500/25", badge: "bg-gradient-to-br from-sky-500 to-blue-600 text-white shadow-[0_8px_20px_-8px_rgba(14,165,233,.8)]", bar: "bg-gradient-to-b from-sky-400 to-blue-500", glow: "hover:border-sky-400/60 hover:shadow-[0_16px_40px_-16px_rgba(14,165,233,.5)]" },
  red: { label: "RED AGENT", short: "RED", icon: Swords, ring: "border-rose-500/25", badge: "bg-gradient-to-br from-rose-500 to-red-600 text-white shadow-[0_8px_20px_-8px_rgba(244,63,94,.8)]", bar: "bg-gradient-to-b from-rose-400 to-red-500", glow: "hover:border-rose-400/60 hover:shadow-[0_16px_40px_-16px_rgba(244,63,94,.5)]" },
  orchestrator: { label: "ORCHESTRATOR", short: "ORC", icon: Bot, ring: "border-violet-500/25", badge: "bg-gradient-to-br from-violet-500 to-purple-700 text-white shadow-[0_8px_20px_-8px_rgba(139,92,246,.8)]", bar: "bg-gradient-to-b from-violet-400 to-purple-600", glow: "hover:border-violet-400/60 hover:shadow-[0_16px_40px_-16px_rgba(139,92,246,.5)]" },
}

function AgentFeedComponent({ messages }: AgentFeedProps) {
  if (messages.length === 0) {
    return (
      <div className="rounded-2xl border border-dashed border-border/70 bg-muted/30 px-6 py-10 text-center">
        <EmptyState
          icon={MessageSquare}
          title="No agent activity yet"
          description="Start the pipeline — Blue, Red and Orchestrator messages stream here live"
        />
      </div>
    )
  }

  return (
    <div className="relative max-h-[420px] space-y-2.5 overflow-y-auto rounded-2xl border border-border/60 bg-gradient-to-b from-muted/40 to-transparent p-3">
      {messages.map((msg, i) => {
        const config = agentConfig[msg.agent]
        const Icon = config.icon
        return (
          <div
            key={msg.id}
            style={{ animationDelay: `${Math.min(i, 8) * 40}ms` }}
            className={cn(
              "animate-fade-in-up group relative flex items-start gap-3 overflow-hidden rounded-2xl border bg-card/90 px-3 py-2.5 shadow-sm backdrop-blur transition-all duration-300 hover:-translate-y-0.5",
              config.ring,
              config.glow
            )}
          >
            <span className={cn("absolute inset-y-0 left-0 w-[3px]", config.bar)} />
            <span className={cn("flex h-9 w-9 shrink-0 items-center justify-center rounded-xl transition-transform duration-300 group-hover:scale-110", config.badge)}>
              <Icon className="h-4 w-4" />
            </span>
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded-md bg-foreground px-1.5 py-0.5 font-mono text-[10px] font-black tracking-widest text-background">{config.short}</span>
                <span className="text-[11px] font-extrabold tracking-wide text-foreground">{config.label}</span>
                <span className="ml-auto font-mono text-[10px] tabular-nums text-muted-foreground">{msg.timestamp}</span>
              </div>
              <p className="mt-1 text-[12.5px] leading-relaxed text-foreground/90">{msg.text}</p>
            </div>
          </div>
        )
      })}
    </div>
  )
}

export const AgentFeed = memo(AgentFeedComponent)
