import { PageHero } from "@/components/PageHero"
import { MetricsPanelWrapper } from "@/components/panels/MetricsPanelWrapper"
import { useEvaluation } from "@/hooks/useEvaluation"
import { useSystem } from "@/context/SystemContext"
import { BarChart3 } from "lucide-react"

export default function Metrics() {
  const { running } = useSystem()
  const { evaluation, error } = useEvaluation(running)

  return (
    <div className="page-wrap stagger">
      <PageHero
        icon={BarChart3}
        tone="blue"
        eyebrow="Model evaluation"
        title="Metrics & Evaluation"
        description="Detection quality for the current cycle — confusion matrix, derived detection rates and a per-detector breakdown of precision, recall and F1."
      />
      <MetricsPanelWrapper evaluation={evaluation} error={error} active={running} />
    </div>
  )
}
