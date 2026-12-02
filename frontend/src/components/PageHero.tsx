import { type LucideIcon } from "lucide-react"
import { cn } from "@/lib/utils"

export type HeroTone = "blue" | "cyan" | "slate"

interface PageHeroProps {
  icon: LucideIcon
  eyebrow: string
  title: string
  description?: string
  stats?: { label: string; value: string; accent?: string }[]
  className?: string
  action?: React.ReactNode
  tone?: HeroTone
}

export function PageHero({ icon: Icon, eyebrow, title, description, stats, className, action, tone = "blue" }: PageHeroProps) {
  return (
    <div className={cn("rich-hero", `rich-hero-${tone}`, className)}>
      <div className="rich-hero-orbs" aria-hidden="true">
        <span className="rich-orb rich-orb-a" />
        <span className="rich-orb rich-orb-b" />
        <span className="rich-orb rich-orb-c" />
        <span className="rich-grid" />
      </div>
      <div className="relative z-10 flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex items-start gap-4 min-w-0">
          <div className="icon-badge-xl">
            <Icon className="h-6 w-6" />
          </div>
          <div className="min-w-0">
            <p className="hero-eyebrow">{eyebrow}</p>
            <h1 className="hero-title">{title}</h1>
            {description && <p className="hero-sub">{description}</p>}
          </div>
        </div>
        {action && <div className="shrink-0">{action}</div>}
      </div>
      {stats && stats.length > 0 && (
        <div className="relative z-10 mt-5 grid grid-cols-2 gap-3 sm:grid-cols-5">
          {stats.map((s) => (
            <div key={s.label} className="hero-stat">
              <p className={cn("hero-stat-value", s.accent)}>{s.value}</p>
              <p className="hero-stat-label">{s.label}</p>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
