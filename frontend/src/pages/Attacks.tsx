import { PageHero } from "@/components/PageHero"
import { AttackTimelinePanel } from "@/components/panels/AttackTimelinePanel"
import { useAttackFeed } from "@/hooks/useAttackFeed"
import { useSystem } from "@/context/SystemContext"
import { Activity, Crosshair, ShieldAlert, Siren } from "lucide-react"
import { Card } from "@/components/ui/card"

export default function Attacks() {
  const { running } = useSystem()
  const { attacks, error, acknowledge } = useAttackFeed(running)
  const criticalCount = attacks.filter((attack) => attack.severity === "critical").length
  const attackTypes = new Set(attacks.map((attack) => attack.type)).size
  const sourceCount = new Set(attacks.map((attack) => attack.sourceIp).filter((ip) => ip !== "0.0.0.0")).size
  const summaries = [
    { label: "Events in feed", value: attacks.length, detail: "Latest detected events", icon: Activity, color: "text-blue-600 bg-blue-500/10" },
    { label: "Critical alerts", value: criticalCount, detail: "Immediate attention", icon: Siren, color: "text-rose-600 bg-rose-500/10" },
    { label: "Attack types", value: attackTypes, detail: `${sourceCount} identified sources`, icon: Crosshair, color: "text-violet-600 bg-violet-500/10" },
  ]

  return (
    <div className="page-wrap stagger">
      <PageHero
        icon={ShieldAlert}
        tone="blue"
        eyebrow="Threat detection"
        title="Attack Timeline"
        description="Review recent detections, prioritize high-impact alerts, and investigate their source and target."
      />
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {summaries.map((item) => (
          <Card key={item.label} className="flex-row items-center gap-3 border-border/70 p-4 shadow-sm">
            <span className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${item.color}`}>
              <item.icon className="h-5 w-5" />
            </span>
            <div className="min-w-0">
              <p className="text-2xl font-black tabular-nums text-foreground">{item.value}</p>
              <p className="text-xs font-bold text-foreground">{item.label}</p>
              <p className="mt-0.5 truncate text-[10px] text-muted-foreground">{item.detail}</p>
            </div>
          </Card>
        ))}
      </div>
      <AttackTimelinePanel attacks={attacks} error={error} acknowledge={acknowledge} active={running} />
    </div>
  )
}
