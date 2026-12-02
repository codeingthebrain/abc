import { cn } from "@/lib/utils"

interface RichCardProps {
  title?: string
  description?: string
  icon?: React.ReactNode
  accent?: "teal" | "cyan" | "green" | "blue" | "amber" | "rose" | "violet"
  glow?: boolean
  className?: string
  children: React.ReactNode
}

const accentMap: Record<NonNullable<RichCardProps["accent"]>, string> = {
  teal: "rich-card-teal",
  cyan: "rich-card-cyan",
  green: "rich-card-green",
  blue: "rich-card-blue",
  amber: "rich-card-amber",
  rose: "rich-card-rose",
  violet: "rich-card-violet",
}

export function RichCard({ title, description, icon, accent = "teal", glow = false, className, children }: RichCardProps) {
  return (
    <section className={cn("rich-card", accentMap[accent], glow && "rich-card-glow", className)}>
      {(title || description || icon) && (
        <div className="mb-4 flex items-start gap-3">
          {icon && <div className="icon-badge">{icon}</div>}
          <div className="min-w-0">
            {title && <h3 className="rich-card-title">{title}</h3>}
            {description && <p className="rich-card-sub">{description}</p>}
          </div>
        </div>
      )}
      <div className="relative z-10">{children}</div>
    </section>
  )
}
