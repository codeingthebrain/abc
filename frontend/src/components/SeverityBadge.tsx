import { cn } from "@/lib/utils"

type Severity = "critical" | "high" | "medium" | "low"

interface SeverityBadgeProps {
  severity: Severity
  className?: string
}

const severityConfig: Record<Severity, { label: string; classes: string }> = {
  critical: {
    label: "Critical",
    classes: "severity-critical bg-rose-500 text-black border-0",
  },
  high: {
    label: "High",
    classes: "severity-high bg-amber-500 text-black border-0",
  },
  medium: {
    label: "Medium",
    classes: "severity-medium bg-sky-500 text-black border-0",
  },
  low: {
    label: "Low",
    classes: "severity-low bg-emerald-500 text-black border-0",
  },
}

export function SeverityBadge({ severity, className }: SeverityBadgeProps) {
  const config = severityConfig[severity]
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium font-mono uppercase tracking-wide",
        config.classes,
        className
      )}
    >
      {config.label}
    </span>
  )
}
